import 'dotenv/config'
import { Hocuspocus } from '@hocuspocus/server'
import { SQLite } from '../extensions/sqlite.js'
import { exportAllDocs } from '../extensions/exports.js'
import { getDatabaseConnection } from '../utils/database.js'

const DB_PATH = process.env.DB_PATH ?? './data/hocuspocus.db'

/**
 * Standalone entry for `npm run export`. src/extensions/exports.ts only
 * exports the library function (the running server calls it from its
 * EXPORT_INTERVAL timer); this script makes the one-shot export real.
 */
const main = async (): Promise<void> => {
  const exportDir = process.env.EXPORT_DIR ?? './exports'

  // Bare instance: no listen, the SQLite extension opens the connection
  // in onConfigure — dispatched by the constructor as an un-awaited
  // promise chain, so wait one macrotask for it to settle.
  const hocuspocus = new Hocuspocus({
    extensions: [new SQLite({ database: DB_PATH })],
  })
  await new Promise((resolve) => setImmediate(resolve))

  await exportAllDocs(hocuspocus, exportDir)
  getDatabaseConnection(hocuspocus).close()
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('export failed:', error)
    process.exit(1)
  })
