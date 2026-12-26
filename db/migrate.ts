import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { fileURLToPath } from 'node:url'
import { connect, type Database } from './connect.ts'

const migrationsFolder = fileURLToPath(new URL('./migrations', import.meta.url))

export async function applyMigrations(db: Database) {
  await migrate(db, { migrationsFolder })
}

if (import.meta.main) {
  const db = connect()
  try {
    await applyMigrations(db)
    console.log('The database is up to date.')
  } finally {
    await db.$client.end()
  }
}
