import { asc, eq } from 'drizzle-orm'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { requireKitchenRole } from '../../app/server/require-kitchen-role.ts'
import type { Database } from '../../db/connect.ts'
import { batches, emailChoices, ingredients, kitchenMembers, kitchens, notes, steps } from '../../db/schema.ts'
import { seed } from '../../db/seed.ts'
import { makeTestDatabase } from './database.ts'

let db: Database
let remove: () => Promise<void>

beforeAll(async () => {
  ;({ db, remove } = await makeTestDatabase())
  await seed(db)
})
afterAll(() => remove())

async function batchCalled(name: string) {
  const [batch] = await db.select().from(batches).where(eq(batches.name, name))
  return batch!
}

test('adds three finished batches and one that has not started', async () => {
  const rows = await db.select({ name: batches.name, status: batches.status }).from(batches)
  expect(rows.sort((a, b) => a.name.localeCompare(b.name))).toEqual([
    { name: 'Amazake, November 2026', status: 'finished' },
    { name: 'Example ginger beer', status: 'planned' },
    { name: 'Ginger beer, December 2026', status: 'finished' },
    { name: 'Rice koji, November 2026', status: 'finished' },
  ])
})

test('I1: the ginger beer keeps rough amounts rough and unknown ones unknown', async () => {
  const batch = await batchCalled('Ginger beer, December 2026')
  const rows = await db.select().from(ingredients).where(eq(ingredients.batchId, batch.id)).orderBy(asc(ingredients.position))
  expect(rows).toMatchObject([
    { name: 'Water', certainty: 'rough', amount: 4000, unit: 'ml' },
    { name: 'Sugar', certainty: 'rough', percentage: 10, percentOfIngredientId: rows[0]!.id },
    { name: 'Yeast', certainty: 'unknown', amount: null, percentage: null },
    { name: 'Ginger bug', certainty: 'unknown', amount: null, percentage: null },
  ])
})

test('N4: unknown times and places stay empty', async () => {
  const koji = await batchCalled('Rice koji, November 2026')
  expect(koji).toMatchObject({ startAt: null, endedAt: null })
  const [note] = await db.select().from(notes).where(eq(notes.batchId, koji.id))
  expect(note).toMatchObject({ value: 32, place: null, happenedAt: null })
})

test('the amazake does not claim which koji went in', async () => {
  const amazake = await batchCalled('Amazake, November 2026')
  const [koji] = await db.select().from(ingredients).where(eq(ingredients.batchId, amazake.id))
  expect(koji).toMatchObject({ name: 'Koji', certainty: 'unknown', sourceBatchId: null })
})

test('the example ginger beer has waits of 5, 3 and 1 days and no stored start', async () => {
  const example = await batchCalled('Example ginger beer')
  expect(example.haveBy?.toISOString()).toBe('2027-01-30T18:00:00.000Z')
  expect(example.startAt).toBeNull()
  const rows = await db.select().from(steps).where(eq(steps.batchId, example.id)).orderBy(asc(steps.position))
  expect(rows.map((step) => [step.name, step.waitAmount, step.waitUnit])).toEqual([
    ['Mix everything', 5, 'days'],
    ['Bottle it', 3, 'days'],
    ['Put it in the fridge', 1, 'days'],
    ['Drink it', null, null],
  ])
})

test('E1: no email is on', async () => {
  expect(await db.$count(emailChoices)).toBe(0)
})

test('requireKitchenRole returns the owner of the example kitchen', async () => {
  const [member] = await db.select().from(kitchenMembers)
  const access = await requireKitchenRole(member!.kitchenId, ['owner'])
  expect(access).toEqual({ userId: member!.userId, role: member!.role })
})

test('running it twice adds nothing', async () => {
  await expect(seed(db)).rejects.toThrow('already has a kitchen')
  expect(await db.$count(kitchens)).toBe(1)
  expect(await db.$count(batches)).toBe(4)
})
