import type { DatabaseConfiguration } from '@hocuspocus/extension-database'
import { Database } from '@hocuspocus/extension-database'
import { DatabaseSync } from 'node:sqlite'

/**
 * Drop-in replacement for @hocuspocus/extension-sqlite, using the
 * built-in node:sqlite module instead of better-sqlite3.
 *
 * The schema and queries are identical to the official extension, so
 * existing database files are fully compatible.
 */
export const schema = `CREATE TABLE IF NOT EXISTS "documents" (
  "name" varchar(255) NOT NULL,
  "data" blob NOT NULL,
  UNIQUE(name)
)`

export const selectQuery = `
  SELECT data FROM "documents" WHERE name = $name ORDER BY rowid DESC
`

export const upsertQuery = `
  INSERT INTO "documents" ("name", "data") VALUES ($name, $data)
    ON CONFLICT(name) DO UPDATE SET data = $data
`

const SQLITE_INMEMORY = ':memory:'

export interface SQLiteConfiguration extends DatabaseConfiguration {
  /**
   * Valid values are filenames and ":memory:" for an in-memory database.
   */
  database: string
  /**
   * The database schema to create.
   */
  schema: string
}

export class SQLite extends Database {
  db?: DatabaseSync

  configuration: SQLiteConfiguration = {
    database: SQLITE_INMEMORY,
    schema,
    fetch: async ({ documentName }) => {
      const row = this.db?.prepare(selectQuery).get({ name: documentName }) as
        | { data: Uint8Array }
        | undefined

      return row?.data ?? null
    },
    store: async ({ documentName, state }) => {
      this.db?.prepare(upsertQuery).run({
        name: documentName,
        data: state,
      })
    },
  }

  constructor(configuration?: Partial<SQLiteConfiguration>) {
    super({})

    this.configuration = {
      ...this.configuration,
      ...configuration,
    }
  }

  async onConfigure() {
    this.db = new DatabaseSync(this.configuration.database)
    this.db.exec(this.configuration.schema)
  }

  async onListen() {
    if (this.configuration.database === SQLITE_INMEMORY) {
      console.warn(
        '  The SQLite extension is configured as an in-memory database. All changes will be lost on restart!'
      )
      console.log()
    }
  }
}
