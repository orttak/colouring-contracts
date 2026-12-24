#!/usr/bin/env python3
"""Local participation server: static site + small JSON API + SQLite. No dependencies.

    python3 participation/server.py                    start on http://localhost:8765
    python3 participation/server.py export out.json    or out.csv
    python3 participation/server.py hide 12            hide entry 12 (unhide 12 to undo)
    python3 participation/server.py forget-names       delete all names and organisations for good

For local testing only: it listens on this computer, and it always accepts the test code.
"""
import argparse
import csv
import hashlib
import json
import secrets
import sqlite3
from contextlib import closing
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parent / "site"
ATTRIBUTES = SITE / "participate" / "attributes.json"
COUNTRIES = {code: name for code, _, name in
             json.loads((SITE / "participate" / "countries.json").read_text("utf-8"))["countries"]}
DEFAULT_DB = HERE / "local.sqlite"
TEST_CODE = "LOCAL-TEST"
VOTES = ("agree", "needs_revision", "disagree")
COMMENT_TYPES = ("comment", "alternative_definition", "term")
MAX_BODY = 20_000


class Bad(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()


def code_hash(code):
    return sha(code.strip().upper())


def connect(path):
    db = sqlite3.connect(path, timeout=10)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA foreign_keys = ON")
    return db


def prepare(path):
    listing = json.loads(ATTRIBUTES.read_text("utf-8"))
    with closing(connect(path)) as db, db:
        db.executescript((HERE / "schema.sql").read_text("utf-8"))
        for a in listing["attributes"]:
            data = json.dumps(a, ensure_ascii=False, sort_keys=True)
            row = db.execute("SELECT data FROM attribute_versions WHERE attribute_id=? AND rev=?",
                             (a["id"], a["rev"])).fetchone()
            if row is None:
                db.execute("INSERT INTO attribute_versions VALUES (?,?,?)", (a["id"], a["rev"], data))
            elif json.loads(row["data"]) != a:
                raise SystemExit(f"{a['id']} changed but is still rev {a['rev']}. "
                                 "Use import_attributes.py, which raises the revision.")
        db.execute("INSERT OR IGNORE INTO codes (code_hash, data) VALUES (?,?)",
                   (code_hash(TEST_CODE), json.dumps({"label": "Local test"})))
    return {a["id"]: a for a in listing["attributes"]}


def field(body, name, limit, required=True):
    value = body.get(name, "")
    if not isinstance(value, str):
        raise Bad(f"{name} must be text")
    value = value.strip()
    if required and not value:
        raise Bad(f"Please fill in: {name.replace('_', ' ')}")
    if len(value) > limit:
        raise Bad(f"{name.replace('_', ' ')} is too long (max {limit} characters)")
    return value


def countries(body):
    codes = body.get("countries")
    if not isinstance(codes, list) or not codes:
        raise Bad("Please choose at least one country")
    if not all(isinstance(c, str) and c in COUNTRIES for c in codes):
        raise Bad("Please choose countries from the list")
    return list(dict.fromkeys(codes))


def country_names(person, separator=", "):
    if "countries" in person:
        return separator.join(COUNTRIES.get(c, c) for c in person["countries"])
    return person.get("country", "")          # joined before the country list existed


def latest_votes(db):
    return db.execute("""SELECT e.* FROM entries e JOIN (
        SELECT MAX(id) id FROM entries WHERE kind='vote'
        GROUP BY participant_id, attribute_id, rev) last ON last.id = e.id WHERE e.hidden = 0""")


def state(db, attributes, me):
    votes, mine = {}, {}
    for v in latest_votes(db):
        a = attributes.get(v["attribute_id"])
        value = json.loads(v["data"])["value"]
        if a is None or a["rev"] != v["rev"] or value is None:
            continue
        votes.setdefault(a["id"], dict.fromkeys(VOTES, 0))[value] += 1
        if me and v["participant_id"] == me["id"]:
            mine[a["id"]] = value
    # Only vote counts are public. Comments and proposals go back to their author and nobody else.
    comments, proposals = {}, []
    for e in db.execute("""SELECT * FROM entries WHERE kind != 'vote' AND hidden = 0 AND participant_id = ?
                           ORDER BY id""", (me["id"] if me else None,)):
        item = {"id": e["id"], "rev": e["rev"], "created_at": e["created_at"], **json.loads(e["data"])}
        if e["kind"] == "comment":
            comments.setdefault(e["attribute_id"], []).append(item)
        else:
            proposals.append(item)
    if me:
        me = json.loads(me["data"])
        me["country"] = country_names(me)
    return {"votes": votes, "mine": mine, "comments": comments, "proposals": proposals,
            "me": me, "test_code": TEST_CODE}


def join(db, body):
    code = code_hash(field(body, "code", 80))
    person = {"name": field(body, "name", 80), "countries": countries(body),
              "organisation": field(body, "organisation", 120, required=False)}
    if not db.execute("SELECT 1 FROM codes WHERE code_hash=? AND active=1", (code,)).fetchone():
        raise Bad("This code is not valid", 403)
    token = secrets.token_urlsafe(32)
    db.execute("INSERT INTO participants (token_hash, code_hash, data) VALUES (?,?,?)",
               (sha(token), code, json.dumps(person, ensure_ascii=False)))
    return {"token": token}


def set_countries(db, attributes, me, body):
    if me is None:
        raise Bad("Enter the community code first", 401)
    person = json.loads(me["data"])
    person.pop("country", None)
    person["countries"] = countries(body)
    db.execute("UPDATE participants SET data=? WHERE id=?", (json.dumps(person, ensure_ascii=False), me["id"]))
    me = db.execute("SELECT * FROM participants WHERE id=?", (me["id"],)).fetchone()
    return state(db, attributes, me)


def add_entry(db, attributes, me, body):
    if me is None:
        raise Bad("Enter the community code first", 401)
    kind, attribute_id, rev = body.get("kind"), None, None
    if kind == "proposal":
        data = {"name": field(body, "name", 120), "definition": field(body, "definition", 2000),
                "source": field(body, "source", 300), "purpose": field(body, "purpose", 1000, required=False),
                "category": field(body, "category", 80)}
        if data["category"] not in {a["category"] for a in attributes.values()}:
            raise Bad("Unknown category")
    elif kind in ("vote", "comment"):
        a = attributes.get(body.get("attribute_id")) if isinstance(body.get("attribute_id"), str) else None
        if a is None:
            raise Bad("Unknown attribute")
        if a["decision_status"] == "Deferred":
            raise Bad("This attribute is deferred and not open for review")
        if body.get("rev") != a["rev"]:
            raise Bad("This attribute has changed. Please reload the page.", 409)
        attribute_id, rev = a["id"], a["rev"]
        if kind == "vote":
            if body.get("value") is not None and body["value"] not in VOTES:
                raise Bad("Unknown vote")
            data = {"value": body.get("value")}          # null takes the vote back
        else:
            if body.get("type") not in COMMENT_TYPES:
                raise Bad("Unknown comment type")
            data = {"type": body["type"], "text": field(body, "text", 3000)}
    else:
        raise Bad("Unknown kind")
    db.execute("INSERT INTO entries (kind, participant_id, attribute_id, rev, data) VALUES (?,?,?,?,?)",
               (kind, me["id"], attribute_id, rev, json.dumps(data, ensure_ascii=False)))
    return state(db, attributes, me)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, db_path, attributes, **kw):
        self.db_path, self.attributes = db_path, attributes
        super().__init__(*args, directory=str(SITE), **kw)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, status, payload):
        raw = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def api(self, action):
        try:
            with closing(connect(self.db_path)) as db, db:
                token = self.headers.get("Authorization", "").replace("Bearer ", "", 1)
                me = db.execute("SELECT * FROM participants WHERE token_hash=?", (sha(token),)).fetchone()
                result = action(db, me)
            self.reply(200, result)
        except Bad as e:
            self.reply(e.status, {"error": str(e)})

    def body(self):
        try:
            size = int(self.headers.get("Content-Length", 0))
            if size > MAX_BODY:
                raise Bad("Too much text", 413)
            data = json.loads(self.rfile.read(size))
        except ValueError:
            raise Bad("Invalid request")
        if not isinstance(data, dict):
            raise Bad("Invalid request")
        return data

    def do_GET(self):
        if self.path == "/api/state":
            self.api(lambda db, me: state(db, self.attributes, me))
        else:
            super().do_GET()

    def do_POST(self):
        if self.path == "/api/join":
            self.api(lambda db, me: join(db, self.body()))
        elif self.path == "/api/countries":
            self.api(lambda db, me: set_countries(db, self.attributes, me, self.body()))
        elif self.path == "/api/entries":
            self.api(lambda db, me: add_entry(db, self.attributes, me, self.body()))
        else:
            self.reply(404, {"error": "Not found"})


def export(path, out):
    with closing(connect(path)) as db:
        rows = [dict(r) for r in db.execute("""
            SELECT e.id, e.kind, e.attribute_id, e.rev, e.hidden, e.created_at, e.participant_id,
                   p.data AS participant, c.data AS code, e.data, v.data AS attribute
            FROM entries e JOIN participants p ON p.id = e.participant_id
            JOIN codes c ON c.code_hash = p.code_hash
            LEFT JOIN attribute_versions v ON v.attribute_id = e.attribute_id AND v.rev = e.rev
            ORDER BY e.id""")]
        current = {v["id"] for v in latest_votes(db)}
    for r in rows:
        for k in ("participant", "code", "data", "attribute"):
            r[k] = json.loads(r[k]) if r[k] else None
        r["current"] = r["id"] in current if r["kind"] == "vote" else not r["hidden"]
    if out.suffix == ".json":
        out.write_text(json.dumps(rows, ensure_ascii=False, indent=1) + "\n", "utf-8")
    elif out.suffix == ".csv":
        def safe(v):   # a leading = + - @ would run as a formula in Excel
            return "'" + v if isinstance(v, str) and v[:1] in "=+-@\t\r" and v else v
        flat = [{"id": r["id"], "kind": r["kind"], "current": r["current"], "hidden": r["hidden"],
                 "created_at": r["created_at"], "attribute_id": r["attribute_id"], "rev": r["rev"],
                 "attribute_name": (r["attribute"] or {}).get("name"),
                 "tier": (r["attribute"] or {}).get("tier"),
                 "participant_id": r["participant_id"], "participant": r["participant"]["name"],
                 "country": country_names(r["participant"], "; "),
                 "country_codes": "; ".join(r["participant"].get("countries", [])), "organisation": r["participant"]["organisation"],
                 "group": r["code"].get("label"),
                 **{"data_" + k: v for k, v in r["data"].items()}} for r in rows]
        columns = list(dict.fromkeys(k for r in flat for k in r))
        with out.open("w", newline="", encoding="utf-8-sig") as f:
            w = csv.DictWriter(f, columns)
            w.writeheader()
            w.writerows({k: safe(v) for k, v in r.items()} for r in flat)
    else:
        raise SystemExit("Use a file name ending in .json or .csv")
    print(f"{len(rows)} entries written to {out}")


def forget_names(path):
    with closing(connect(path)) as db:
        db.execute("PRAGMA secure_delete = ON")          # overwrite the old text in the file too
        with db:
            rows = db.execute("SELECT id, data FROM participants").fetchall()
            for r in rows:
                person = {**json.loads(r["data"]), "name": "", "organisation": ""}
                db.execute("UPDATE participants SET data=? WHERE id=?", (json.dumps(person, ensure_ascii=False), r["id"]))
        db.execute("VACUUM")
    print(f"Names and organisations of {len(rows)} participants deleted. Votes, comments and countries are kept.")


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--db", type=Path, default=DEFAULT_DB)
    p.add_argument("--port", type=int, default=8765)
    sub = p.add_subparsers(dest="command")
    sub.add_parser("export").add_argument("out", type=Path)
    sub.add_parser("forget-names").add_argument("--yes", action="store_true", help="really delete; cannot be undone")
    for name in ("hide", "unhide"):
        sub.add_parser(name).add_argument("entry", type=int)
    args = p.parse_args()

    attributes = prepare(args.db)
    if args.command == "export":
        export(args.db, args.out)
    elif args.command == "forget-names":
        if not args.yes:
            raise SystemExit("This cannot be undone. Export first if you need the names, then add --yes.")
        forget_names(args.db)
    elif args.command:
        with closing(connect(args.db)) as db, db:
            n = db.execute("UPDATE entries SET hidden=? WHERE id=?", (args.command == "hide", args.entry)).rowcount
        print("Done" if n else "No such entry")
    else:
        handler = partial(Handler, db_path=args.db, attributes=attributes)
        print(f"http://localhost:{args.port}/participate/  (database: {args.db})", flush=True)
        ThreadingHTTPServer(("127.0.0.1", args.port), handler).serve_forever()


if __name__ == "__main__":
    main()
