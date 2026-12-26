import { randomUUID } from 'node:crypto'
import { eq, getTableColumns, getTableName, sql } from 'drizzle-orm'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import type { Database } from '../../db/connect.ts'
import {
  batches,
  cultures,
  emailChoices,
  ingredients,
  kitchens,
  messageChecks,
  messages,
  notes,
  repeats,
  steps,
  users,
} from '../../db/schema.ts'
import { makeTestDatabase, refusal } from './database.ts'

let db: Database
let remove: () => Promise<void>
let kitchenId: string
let userId: string
let batchId: string

beforeAll(async () => {
  ;({ db, remove } = await makeTestDatabase())
})
afterAll(() => remove())

beforeEach(async () => {
  const [kitchen] = await db.insert(kitchens).values({ name: 'Test kitchen' }).returning()
  const [user] = await db.insert(users).values({ name: 'Tester', email: `${randomUUID()}@example.com` }).returning()
  kitchenId = kitchen!.id
  userId = user!.id
  batchId = await addBatch()
})

async function addBatch(values: Partial<typeof batches.$inferInsert> = {}) {
  const [batch] = await db
    .insert(batches)
    .values({ kitchenId, submissionId: randomUUID(), style: 'Miso', name: 'Test miso', ...values })
    .returning()
  return batch!.id
}

async function addStep() {
  const [step] = await db.insert(steps).values({ batchId, position: 1, name: 'Stir' }).returning()
  return step!.id
}

const addIngredient = (values: Partial<typeof ingredients.$inferInsert>) =>
  db
    .insert(ingredients)
    .values({ batchId, position: 1, name: 'Salt', certainty: 'exact', ...values })
    .returning()

const addNote = (values: Partial<typeof notes.$inferInsert>) =>
  db.insert(notes).values({ batchId, submissionId: randomUUID(), ...values }).returning()

describe('batches', () => {
  test('B1: a batch needs only a style and a name', async () => {
    const [batch] = await db.select().from(batches).where(eq(batches.id, batchId))
    expect(batch).toMatchObject({ status: 'planned', startAt: null, haveBy: null })
  })

  test('B4: a rating is from 1 to 5, or empty', async () => {
    expect(await refusal(addBatch({ rating: 0 }))).toBe('batches_rating_is_1_to_5')
    expect(await refusal(addBatch({ rating: 6 }))).toBe('batches_rating_is_1_to_5')
    await addBatch({ rating: 5 })
  })

  test('B6: a batch that went into another one cannot be deleted', async () => {
    const koji = await addBatch({ style: 'Koji' })
    await addIngredient({ certainty: 'unknown', sourceBatchId: koji })
    expect(await refusal(db.delete(batches).where(eq(batches.id, koji)))).toBe(
      'ingredients_source_batch_id_batches_id_fk',
    )
  })

  test('a batch can be deleted along with everything in it', async () => {
    await addStep()
    await addNote({ text: 'Smells good' })
    const [water] = await addIngredient({ name: 'Water', amount: 1000, unit: 'ml' })
    await addIngredient({ percentage: 10, percentOf: 'ingredient', percentOfIngredientId: water!.id })
    await db.delete(batches).where(eq(batches.id, batchId))
    expect(await db.$count(ingredients, eq(ingredients.batchId, batchId))).toBe(0)
    expect(await db.$count(notes, eq(notes.batchId, batchId))).toBe(0)
  })

  test('a batch that is going has a start, and only an ended one has an end', async () => {
    expect(await refusal(addBatch({ status: 'going' }))).toBe('batches_going_has_a_start')
    expect(await refusal(addBatch({ endedAt: new Date() }))).toBe('batches_only_ended_ones_have_an_end')
  })
})

describe('ingredients', () => {
  test('I1: an unknown amount has no number, and a known one has to have one', async () => {
    const rule = 'ingredients_unknown_has_no_number'
    expect(await refusal(addIngredient({ certainty: 'unknown', amount: 5, unit: 'g' }))).toBe(rule)
    expect(await refusal(addIngredient({ certainty: 'exact' }))).toBe(rule)
    await addIngredient({ certainty: 'unknown' })
  })

  test('I1: zero is not an amount', async () => {
    const rule = 'ingredients_more_than_zero'
    expect(await refusal(addIngredient({ amount: 0, unit: 'g' }))).toBe(rule)
    expect(await refusal(addIngredient({ percentage: 0, percentOf: 'everything_else' }))).toBe(rule)
  })

  test('I2: an ingredient is an amount or a percentage, not both', async () => {
    const both = { amount: 5, unit: 'g', percentage: 2, percentOf: 'everything_else' } as const
    expect(await refusal(addIngredient(both))).toBe('ingredients_unknown_has_no_number')
  })

  test('I2: only one ingredient can be a percentage of everything else', async () => {
    await addIngredient({ percentage: 13, percentOf: 'everything_else' })
    expect(await refusal(addIngredient({ percentage: 2, percentOf: 'everything_else' }))).toBe(
      'ingredients_one_percent_of_everything_else',
    )
  })

  test('M1: a percentage says what it is of', async () => {
    expect(await refusal(addIngredient({ percentage: 2 }))).toBe('ingredients_percentage_says_of_what')
    expect(await refusal(addIngredient({ percentage: 2, percentOf: 'ingredient' }))).toBe(
      'ingredients_percent_of_names_one',
    )
  })

  test('I2: a percentage cannot be of an ingredient in another batch', async () => {
    const [water] = await addIngredient({ batchId: await addBatch(), amount: 1000, unit: 'ml' })
    const salt = { percentage: 2, percentOf: 'ingredient', percentOfIngredientId: water!.id } as const
    expect(await refusal(addIngredient(salt))).toBe('ingredients_percent_of_same_batch')
  })

  test('I5: a batch cannot go into itself', async () => {
    expect(await refusal(addIngredient({ certainty: 'unknown', sourceBatchId: batchId }))).toBe(
      'ingredients_not_made_from_itself',
    )
  })
})

describe('steps and repeating jobs', () => {
  test('S1: a wait has a number and a unit, or neither', async () => {
    const add = (values: Partial<typeof steps.$inferInsert>) =>
      db.insert(steps).values({ batchId, position: 1, name: 'Stir', ...values })
    expect(await refusal(add({ waitAmount: 3 }))).toBe('steps_wait_is_whole')
    expect(await refusal(add({ waitAmount: 0, waitUnit: 'days' }))).toBe('steps_wait_is_more_than_zero')
    await add({})
  })

  test('J2: a repeating job belongs to one step or one culture', async () => {
    const job = { name: 'Feed it', every: 12, unit: 'hours' } as const
    expect(await refusal(db.insert(repeats).values(job))).toBe('repeats_one_parent')
    const [bug] = await db
      .insert(cultures)
      .values({ kitchenId, submissionId: randomUUID(), name: 'Ginger bug', kind: 'living' })
      .returning()
    await db.insert(repeats).values({ ...job, cultureId: bug!.id })
  })

  test('J3: a job repeats in one of four ways', async () => {
    const stepId = await addStep()
    const add = (values: Omit<typeof repeats.$inferInsert, 'name'>) =>
      db.insert(repeats).values({ stepId, name: 'Stir', ...values })
    await add({ every: 12, unit: 'hours' })
    await add({ every: 1, unit: 'days', time: '08:00' })
    await add({ every: 1, unit: 'weeks', day: 7, time: '10:00' })
    await add({ every: 1, unit: 'months', day: 31, time: '10:00' })

    const rule = 'repeats_one_of_four_ways'
    expect(await refusal(add({ every: 0, unit: 'hours' }))).toBe(rule)
    expect(await refusal(add({ every: 1, unit: 'days' }))).toBe(rule)
    expect(await refusal(add({ every: 1, unit: 'weeks', time: '10:00' }))).toBe(rule)
    expect(await refusal(add({ every: 1, unit: 'weeks', day: 8, time: '10:00' }))).toBe(rule)
    expect(await refusal(add({ every: 1, unit: 'months', day: 32, time: '10:00' }))).toBe(rule)
  })
})

describe('notes', () => {
  test('L3: a measurement has a kind, a number, and is exact or rough', async () => {
    expect(await refusal(addNote({ value: 17 }))).toBe('notes_measurement_is_whole')
    expect(await refusal(addNote({ metric: 'ph', value: 4, certainty: 'unknown' }))).toBe(
      'notes_measurement_is_exact_or_rough',
    )
    await addNote({ text: 'No measurement' })
  })

  test('L4: only a temperature says where it was taken', async () => {
    const note = { value: 17, certainty: 'rough', place: 'room' } as const
    expect(await refusal(addNote({ ...note, metric: 'weight' }))).toBe('notes_place_is_for_temperatures')
    await addNote({ ...note, metric: 'temperature' })
  })

  test('L5, D5: the same note sent twice at once is saved once', async () => {
    const submissionId = randomUUID()
    const save = () => addNote({ submissionId, text: 'Rock hard' }).onConflictDoNothing()
    const saved = await Promise.all([save(), save()])
    expect(saved.flat()).toHaveLength(1)
  })

  test('D4: a batch with 500,000 notes finds the newest ones with the index', async () => {
    await db.execute(sql`
      insert into notes (batch_id, submission_id, text, happened_at)
      select ${batchId}, gen_random_uuid(), 'Fake', now() - n * interval '1 minute'
      from generate_series(1, 500000) n`)
    await db.execute(sql`analyze notes`)
    const plan = await db.execute(sql`
      explain (analyze, format json)
      select * from notes where batch_id = ${batchId} order by happened_at desc nulls last limit 20`)
    const [{ Plan, 'Execution Time': milliseconds }] = plan.rows[0]!['QUERY PLAN'] as [
      { Plan: object; 'Execution Time': number },
    ]
    expect(JSON.stringify(Plan)).toContain('notes_batch_and_time')
    expect(JSON.stringify(Plan)).not.toContain('Seq Scan')
    expect(milliseconds).toBeLessThan(1000)
  }, 60_000)
})

describe('emails', () => {
  test('E1: turning an email on twice leaves one choice, for one thing', async () => {
    const stepId = await addStep()
    await db.insert(emailChoices).values({ userId, stepId })
    expect(await refusal(db.insert(emailChoices).values({ userId, stepId }))).toBe('email_choices_one_per_thing')
    expect(await refusal(db.insert(emailChoices).values({ userId, stepId, batchId }))).toBe('email_choices_one_thing')
  })

  test('E4, D7: two copies of the app cannot both claim a message', async () => {
    const message = { userId, stepId: await addStep(), dueAt: new Date(), channel: 'email' } as const
    const claim = () => db.insert(messages).values(message).onConflictDoNothing().returning()
    const claimed = await Promise.all([claim(), claim()])
    expect(claimed.flat()).toHaveLength(1)

    const moved = { ...message, dueAt: new Date(message.dueAt.getTime() + 60_000) }
    expect(await db.insert(messages).values(moved).returning()).toHaveLength(1)
  })

  test('D8: email is the only channel', async () => {
    const channels = await db.execute(sql`select unnest(enum_range(null::channel))::text as name`)
    expect(channels.rows).toEqual([{ name: 'email' }])
  })

  test('the last check is a single row', async () => {
    await db.insert(messageChecks).values({ lastRanAt: new Date() })
    expect(await refusal(db.insert(messageChecks).values({ id: 2, lastRanAt: new Date() }))).toBe(
      'message_checks_only_one_row',
    )
  })
})

describe('data', () => {
  test('D1: batches and cultures have a kitchen, and rows below them do not', () => {
    for (const table of [batches, cultures]) expect(getTableColumns(table).kitchenId.notNull).toBe(true)
    for (const table of [ingredients, steps, repeats, notes]) {
      expect(Object.keys(getTableColumns(table)), getTableName(table)).not.toContain('kitchenId')
    }
  })

  test('D2: a summer time in London comes back as the same moment in UTC', async () => {
    const id = await addBatch({ haveBy: new Date('2027-07-28T08:10:00+01:00') })
    const [batch] = await db.select().from(batches).where(eq(batches.id, id))
    expect(batch!.haveBy?.toISOString()).toBe('2027-07-28T07:10:00.000Z')

    const naive = await db.execute(sql`
      select table_name, column_name from information_schema.columns
      where table_schema = 'public' and data_type = 'timestamp without time zone'`)
    expect(naive.rows).toEqual([])
  })

  test('D2: a kitchen starts on London time', async () => {
    const [kitchen] = await db.select().from(kitchens).where(eq(kitchens.id, kitchenId))
    expect(kitchen!.timeZone).toBe('Europe/London')
  })
})
