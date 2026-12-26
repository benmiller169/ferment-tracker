import { randomUUID } from 'node:crypto'
import { connect } from '../../db/connect.ts'
import { applyMigrations } from '../../db/migrate.ts'

const server = process.env.TEST_DATABASE_URL ?? 'postgres://soyboys:soyboys@127.0.0.1:5432/soyboys'

// Each test file gets its own database, so tests never touch your batches or each other.
export async function makeTestDatabase() {
  const name = `test_${randomUUID().replaceAll('-', '')}`
  const admin = connect(server)
  await admin.execute(`create database ${name}`)

  const url = new URL(server)
  url.pathname = name
  const db = connect(url.href)
  await applyMigrations(db)

  return {
    db,
    async remove() {
      await db.$client.end()
      await admin.execute(`drop database ${name} with (force)`)
      await admin.$client.end()
    },
  }
}

export async function refusal(query: PromiseLike<unknown>) {
  try {
    await query
  } catch (error) {
    const cause = error instanceof Error ? error.cause : undefined
    if (cause instanceof Error && 'constraint' in cause) return cause.constraint
    throw error
  }
  return 'nothing refused it'
}
