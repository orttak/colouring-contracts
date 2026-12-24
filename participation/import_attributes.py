#!/usr/bin/env python3
"""Turn the attribute workbook (.xlsx) into site/participate/attributes.json.

The workbook is read only and stays outside the repository. Text is copied as
written; nothing is renamed or reinterpreted. When an attribute's content differs
from the previous attributes.json, its "rev" goes up by one, so that votes stay
attached to the wording people actually voted on.

    python3 participation/import_attributes.py path/to/workbook.xlsx
"""
import argparse
import json
import re
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
REL = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"
OUT = Path(__file__).resolve().parent.parent / "site" / "participate" / "attributes.json"

COLUMNS = {
    "ID": "id",
    "Category": "category",
    "Attribute name": "name",
    "Proposed field name": "field",
    "Definition (draft)": "definition",
    "Tier": "tier",
    "Data type": "type",
    "Unit": "unit",
    "Allowed values": "allowed_values",
    "Reference standard (candidate)": "reference",
    "Decision status": "decision_status",
    "Attribute role": "role",
    "Notes / Open issues": "notes",
    "Code list status": "code_list_status",
}


def sheets(path):
    """Yield (sheet name, rows); a row maps a column letter to its text."""
    with zipfile.ZipFile(path) as z:
        def text(node):
            return "".join(t.text or "" for t in node.iter(NS + "t"))

        shared = []
        if "xl/sharedStrings.xml" in z.namelist():
            shared = [text(s) for s in ET.fromstring(z.read("xl/sharedStrings.xml"))]
        targets = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
        for sheet in ET.fromstring(z.read("xl/workbook.xml")).iter(NS + "sheet"):
            target = targets[sheet.get(REL)]
            part = target.lstrip("/") if target.startswith("/") else "xl/" + target
            rows = []
            for row in ET.fromstring(z.read(part)).iter(NS + "row"):
                cells = {}
                for c in row.iter(NS + "c"):
                    v = c.find(NS + "v")
                    if c.get("t") == "s" and v is not None:
                        value = shared[int(v.text)]
                    elif c.get("t") == "inlineStr":
                        value = text(c)
                    else:
                        value = v.text if v is not None else ""
                    cells[re.sub(r"\d", "", c.get("r"))] = (value or "").strip()
                rows.append(cells)
            yield sheet.get("name"), rows


def read_attributes(path):
    for _, rows in sheets(path):
        header = {name: col for col, name in rows[0].items()} if rows else {}
        if set(COLUMNS) <= set(header):
            break
    else:
        raise SystemExit("No sheet has all expected columns: " + ", ".join(COLUMNS))
    out = []
    for row in rows[1:]:
        a = {key: row.get(header[name], "") for name, key in COLUMNS.items()}
        if not a["id"]:
            continue
        values = [v.strip() for v in a["allowed_values"].split("\n") if v.strip()]
        a["allowed_values"] = [] if values == ["Not yet specified"] else values
        out.append(a)
    ids = [a["id"] for a in out]
    if len(ids) != len(set(ids)):
        raise SystemExit("Duplicate attribute IDs in the workbook")
    return out


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("workbook")
    p.add_argument("--list-version", default="0.1")
    p.add_argument("--omit-reference", action="append", default=[], metavar="NAME",
                   help="leave this reference standard out of the public file")
    args = p.parse_args()

    old = {}
    if OUT.exists():
        old = {a["id"]: a for a in json.loads(OUT.read_text("utf-8"))["attributes"]}
    attributes, changed, omitted = read_attributes(args.workbook), [], []
    for a in attributes:
        if a["reference"] in args.omit_reference:
            a["reference"] = ""
            omitted.append(a["id"])
        before = old.get(a["id"])
        a["rev"] = before["rev"] if before else 1
        if before and before != a:
            a["rev"] += 1
            changed.append(a["id"])
    OUT.write_text(json.dumps({"list_version": args.list_version, "attributes": attributes},
                              ensure_ascii=False, indent=1) + "\n", "utf-8")
    print(f"{len(attributes)} attributes written to {OUT}")
    print("New revision:", ", ".join(changed) or "none")
    print("Reference omitted:", ", ".join(omitted) or "none")
    gone = sorted(set(old) - {a["id"] for a in attributes})
    if gone:
        print("No longer in the workbook:", ", ".join(gone))


if __name__ == "__main__":
    main()
