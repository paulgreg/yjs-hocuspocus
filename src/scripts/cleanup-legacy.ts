import { Hocuspocus } from '@hocuspocus/server'
import * as Y from 'yjs'
import { SQLite, upsertQuery } from '../extensions/sqlite.js'
import {
  getDatabaseConnection,
  getDocumentNames,
  loadDocumentFromDb,
} from '../utils/database.js'

const DB_PATH = './data/hocuspocus.db'
const PAD_PREFIX = 'sp:'

/**
 * One-shot legacy cleanup for syncpad (Quill → Tiptap migration).
 *
 * Empties the legacy `texts` Y Array (the frozen Quill deltas kept during
 * the transition) of every syncpad document whose migration
 * to `contents` is complete, writing the compacted state directly to
 * SQLite. Run it with the server stopped: a running server's in-memory
 * copy of an open document would upsert its pre-cleanup state right back
 * over the cleaned row (the deletion is never broadcast to it).
 */
const main = async (): Promise<void> => {
  // A bare Hocuspocus instance never listens, and every helper from
  // utils/database.ts works on it. The constructor dispatches `onConfigure`
  // as an un-awaited promise chain, so the SQLite extension opens its
  // connection a few microtasks later: wait one macrotask to let that
  // chain settle before touching the database.
  const hocuspocus = new Hocuspocus({
    extensions: [new SQLite({ database: DB_PATH })],
  })
  await new Promise((resolve) => setImmediate(resolve))
  const db = getDatabaseConnection(hocuspocus)

  const docNames = await getDocumentNames(hocuspocus, PAD_PREFIX)
  console.log(`🧹 ${docNames.length} syncpad document(s) found in database`)

  let cleaned = 0
  let alreadyClean = 0
  const notMigrated: string[] = []

  for (const docName of docNames) {
    const yDoc = await loadDocumentFromDb(hocuspocus, docName)
    const yTexts = yDoc.getArray<Y.Text>('texts')
    if (yTexts.length === 0) {
      alreadyClean++
      continue
    }

    // Mirror of the client guard (syncpad src/migrateLegacyTexts.ts):
    // migrated ⇔ contents populated, or the user deleted every page after
    // migrating (titles + contents both empty, frozen texts remain).
    const migrated =
      yDoc.getArray('contents').length > 0 ||
      yDoc.getArray('titles').length === 0
    if (!migrated) {
      notMigrated.push(docName)
      console.warn(`⚠️  ${docName}: legacy texts present but not migrated, skipping`)
      continue
    }

    const count = yTexts.length
    yDoc.transact(() => {
      yTexts.delete(0, count)
    })
    db.prepare(upsertQuery).run({
      name: docName,
      data: Y.encodeStateAsUpdate(yDoc),
    })
    cleaned++
    console.log(`🧹 ${docName}: removed ${count} legacy text(s)`)
  }

  console.log(
    `🧹 cleanup done: ${cleaned} cleaned, ${alreadyClean} already clean, ${notMigrated.length} not migrated`
  )
  if (notMigrated.length > 0) {
    console.log('Open these pads once with the new client to migrate, then re-run:')
    notMigrated.forEach((docName) => console.log(`  - ${docName}`))
  }

  db.close()
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('cleanup failed:', error)
    process.exit(1)
  })
