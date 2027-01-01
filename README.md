# HocusPocus + REST APIs & EXPORT

That is a YJS HocusPocus server with rest API and export.

It adds periodic exports to JSON files and a few custom REST API endpoints :
 - /api/list to list document names, accepts a prefix to filter doc
 - /api/del to remove document

API needs secret parameter.

Example :

    curl http://localhost:6011/api/list\?secret\=random-string\&prefix\=\gl


## configuration

`mkdir data export`

then

`cp .env.dist .env` and update values

 - PORT : listening port, ex : 6011
 - SECRET : long token for authentification (websocket and REST APIs)
 - EXPORT_DIR : export dir
 - EXPORT_INTERVAL : export interval in seconds, 86400 for every day

## Scripts

`npm run export` opens `./data/hocuspocus.db` directly by default, without starting the server. It also accepts `DB_PATH` to override that path for dry runs. Stop the running server first: a debounced save from a live document could overwrite what the script just wrote.

 - `npm run export` — one-shot JSON export of all non-empty documents to `EXPORT_DIR` (default `./export`)
