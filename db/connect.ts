import { drizzle } from 'drizzle-orm/node-postgres'

export function connect(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL isn't set. Add it to .env.local.")
  return drizzle(url)
}

export type Database = ReturnType<typeof connect>
