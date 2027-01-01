# HocusPocus + REST APIs & EXPORT

That is a YJS HocusPocus server with rest API and export.

It adds periodic exports to JSON files and a few custom REST API endpoints :
 - /api/list to list document names, accepts a prefix to filter doc
 - /api/del to remove document

API needs secret parameter.

Example :

    curl http://localhost:6011/api/list\?secret\=random-string\&prefix\=\gl


## configuration

`mkdir data exports`

then

`cp .env.dist .env` and update values

 - PORT : listening port, ex : 6011
 - SECRET : long token for authentification (websocket and REST APIs)
 - EXPORT_DIR : export dir
 - EXPORT_INTERVAL : export interval in seconds, 86400 for every day

## Scripts

Both scripts open `./data/hocuspocus.db` directly by default, without starting
the server. `npm run export` also accepts `DB_PATH` to override that path for
dry runs. Stop the running server first: a debounced save from a live
document could overwrite what the script just wrote.

 - `npm run export` — one-shot JSON export of all non-empty documents to
   `EXPORT_DIR` (default `./exports`)
 - `npm run cleanup-legacy` — one-shot syncpad legacy cleanup: empties the
   Quill-era `texts` Y Array of every `sp:*` document whose migration to
   `contents` is complete. Pads not yet migrated are listed and skipped.

### Syncpad legacy cleanup runbook

1. Every device runs the Tiptap client and every legacy pad has been
   opened once (migrated). No Quill-era client must remain: with an empty
   `texts` it falls back to its default content.
2. Stop the server, then run `npm run export` and/or copy
   `data/hocuspocus.db`.
3. Run `npm run cleanup-legacy` (from the repository root). Open any pad
   it lists as not migrated with the new client, then re-run.
4. Restart the server.

