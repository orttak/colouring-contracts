# Participation (local test version)

A page where invited people review the attribute list: vote, comment, suggest terms and propose missing attributes. It runs on this computer only; nothing is published or shared yet. It needs Python 3 and nothing else.

```bash
python3 participation/server.py
```

Then open <http://localhost:8765/participate/>. The page shows the local test code.

| Task | Command |
| --- | --- |
| Export everything | `python3 participation/server.py export out.csv` (or `out.json`) |
| Hide or restore an entry | `python3 participation/server.py hide 12` / `unhide 12` (ids are in the export) |
| Delete all names and organisations after the review | `python3 participation/server.py forget-names --yes` (cannot be undone) |
| Load a new attribute workbook | `python3 participation/import_attributes.py path/to/workbook.xlsx`, then restart the server |

## How it is stored

`participation/local.sqlite` (git-ignored). [schema.sql](schema.sql) keeps fixed columns only for what must be checked; all content is JSON in `data`, so new fields need no migration.

- **Votes belong to a wording.** Each attribute has a `rev`. If its content changes in a new workbook, the importer raises `rev`: voting starts again and the old votes stay in the export with the old wording.
- **Nothing is overwritten.** A changed vote is a new entry; the latest one counts (`current` in the export).
- **Only vote counts are public.** The server sends comments and proposals back to their author only. Organisers read everything, with names, in the export. After the review, `forget-names` deletes names and organisations and keeps votes, comments and countries. It does not reach earlier exports, or names that people wrote inside a comment.
- **Countries come from the UN list** (M49, [countries.json](../site/participate/countries.json)), and one person can choose several. One change: England, Scotland, Wales and Northern Ireland are listed separately instead of the United Kingdom; joining them is left to the data pipeline. The database keeps ISO alpha-3 codes (ISO 3166-2 for these four, such as `GB-ENG`); the export has names and codes. People who joined before this list keep the text they typed until they use "Change countries".
- **Logging out is final for that session.** The browser holds the only key (a token in local storage). Logging out deletes it there; the entries stay in the database, and joining again creates a new participant who can vote again.
- Attributes with the status Deferred are shown but not open for voting.

## Before going online

GitHub Pages cannot run this server. There the page is read-only and says that voting is not open yet. Going online needs a hosted database (for example Supabase, with `data` as `jsonb`) with real community codes, rate limiting and a privacy note.
