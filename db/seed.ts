import { randomUUID } from 'node:crypto'
import { connect, type Database } from './connect.ts'
import { exampleUserId } from './example-user.ts'
import { batches, ingredients, kitchenMembers, kitchens, notes, steps, users } from './schema.ts'

const submissionId = randomUUID

// The first three come from real notes. Anything the notes don't say is left empty, never guessed.
export async function seed(db: Database) {
  await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(kitchens).limit(1)
    if (existing) throw new Error('This database already has a kitchen in it. Nothing was added.')

    const [kitchen] = await tx.insert(kitchens).values({ name: 'Example kitchen' }).returning()
    const kitchenId = kitchen!.id
    await tx.insert(users).values({ id: exampleUserId, name: 'Example user', email: 'you@example.com' })
    await tx.insert(kitchenMembers).values({ kitchenId, userId: exampleUserId, role: 'owner' })

    const [gingerBeer, koji, amazake, example] = await tx
      .insert(batches)
      .values([
        { kitchenId, submissionId: submissionId(), style: 'Ginger beer', name: 'Ginger beer, December 2026', status: 'finished' },
        { kitchenId, submissionId: submissionId(), style: 'Koji', name: 'Rice koji, November 2026', status: 'finished' },
        { kitchenId, submissionId: submissionId(), style: 'Amazake', name: 'Amazake, November 2026', status: 'finished' },
        {
          kitchenId,
          submissionId: submissionId(),
          style: 'Ginger beer',
          name: 'Example ginger beer',
          haveBy: new Date('2027-01-30T18:00:00Z'),
        },
      ])
      .returning()

    const [water] = await tx
      .insert(ingredients)
      .values({ batchId: gingerBeer!.id, position: 1, name: 'Water', certainty: 'rough', amount: 4000, unit: 'ml' })
      .returning()

    await tx.insert(ingredients).values([
      {
        batchId: gingerBeer!.id,
        position: 2,
        name: 'Sugar',
        certainty: 'rough',
        percentage: 10,
        percentOf: 'ingredient',
        percentOfIngredientId: water!.id,
      },
      { batchId: gingerBeer!.id, position: 3, name: 'Yeast', certainty: 'unknown' },
      { batchId: gingerBeer!.id, position: 4, name: 'Ginger bug', certainty: 'unknown' },
      { batchId: koji!.id, position: 1, name: 'Rice', certainty: 'unknown' },
      { batchId: amazake!.id, position: 1, name: 'Koji', certainty: 'unknown' },
    ])

    await tx.insert(notes).values([
      { batchId: gingerBeer!.id, submissionId: submissionId(), text: 'In a 5-litre plastic bottle.' },
      { batchId: gingerBeer!.id, submissionId: submissionId(), metric: 'temperature', value: 17, certainty: 'rough', place: 'room' },
      {
        batchId: gingerBeer!.id,
        submissionId: submissionId(),
        text: 'Very hard after a day and a half. Hard again within five minutes of letting gas out.',
      },
      { batchId: gingerBeer!.id, submissionId: submissionId(), text: 'Tasted yeasty and not very sweet around day 9.' },
      { batchId: koji!.id, submissionId: submissionId(), text: 'At 24 hours.', metric: 'temperature', value: 32, certainty: 'exact' },
      { batchId: amazake!.id, submissionId: submissionId(), metric: 'temperature', value: 49, certainty: 'exact', place: 'air' },
      { batchId: amazake!.id, submissionId: submissionId(), text: 'Came out very yeasty and sour.' },
    ])

    await tx.insert(steps).values([
      { batchId: example!.id, position: 1, name: 'Mix everything', waitAmount: 5, waitUnit: 'days' },
      { batchId: example!.id, position: 2, name: 'Bottle it', waitAmount: 3, waitUnit: 'days' },
      { batchId: example!.id, position: 3, name: 'Put it in the fridge', waitAmount: 1, waitUnit: 'days' },
      { batchId: example!.id, position: 4, name: 'Drink it' },
    ])
  })
}

if (import.meta.main) {
  const db = connect()
  try {
    await seed(db)
    console.log('Added the example kitchen and its four batches.')
  } catch (error) {
    // Drizzle puts the reason Postgres gave in the cause.
    const reason = error instanceof Error && error.cause instanceof Error ? error.cause : error
    console.error(reason instanceof Error ? reason.message : reason)
    process.exitCode = 1
  } finally {
    await db.$client.end()
  }
}
