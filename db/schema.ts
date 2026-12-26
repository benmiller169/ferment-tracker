import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  check,
  date,
  foreignKey,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  time,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

const id = () => uuid().primaryKey().defaultRandom()
const moment = (name: string) => timestamp(name, { withTimezone: true })

export const role = pgEnum('role', ['owner', 'editor', 'viewer'])
export const cultureKind = pgEnum('culture_kind', ['living', 'packet'])
export const batchStatus = pgEnum('batch_status', ['planned', 'going', 'finished', 'thrown_away'])
export const certainty = pgEnum('certainty', ['exact', 'rough', 'unknown'])
export const amountUnit = pgEnum('amount_unit', ['g', 'ml'])
export const percentOf = pgEnum('percent_of', ['ingredient', 'everything_else'])
export const timeUnit = pgEnum('time_unit', ['hours', 'days', 'weeks', 'months'])
export const metric = pgEnum('metric', ['temperature', 'ph', 'weight'])
export const place = pgEnum('place', ['ferment', 'air', 'room'])
export const channel = pgEnum('channel', ['email'])
export const messageStatus = pgEnum('message_status', ['sending', 'sent', 'refused', 'failed'])

export const users = pgTable('users', {
  id: id(),
  name: text().notNull(),
  email: text().notNull().unique(),
})

export const kitchens = pgTable('kitchens', {
  id: id(),
  name: text().notNull(),
  timeZone: text('time_zone').notNull().default('Europe/London'),
})

export const kitchenMembers = pgTable(
  'kitchen_members',
  {
    kitchenId: uuid('kitchen_id')
      .notNull()
      .references(() => kitchens.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: role().notNull(),
  },
  (t) => [primaryKey({ columns: [t.kitchenId, t.userId] })],
)

export const cultures = pgTable(
  'cultures',
  {
    id: id(),
    kitchenId: uuid('kitchen_id')
      .notNull()
      .references(() => kitchens.id),
    submissionId: uuid('submission_id').notNull(),
    name: text().notNull(),
    kind: cultureKind().notNull(),
    bestBefore: date('best_before'),
  },
  (t) => [
    unique('cultures_one_per_submission').on(t.kitchenId, t.submissionId),
    check('cultures_best_before_is_for_packets', sql`${t.bestBefore} is null or ${t.kind} = 'packet'`),
  ],
)

export const batches = pgTable(
  'batches',
  {
    id: id(),
    kitchenId: uuid('kitchen_id')
      .notNull()
      .references(() => kitchens.id),
    submissionId: uuid('submission_id').notNull(),
    style: text().notNull(),
    name: text().notNull(),
    status: batchStatus().notNull().default('planned'),
    startAt: moment('start_at'),
    haveBy: moment('have_by'),
    endedAt: moment('ended_at'),
    // Only a date somebody chose. The one worked out from the steps is never stored.
    expectedDoneAt: moment('expected_done_at'),
    rating: smallint(),
    changeNextTime: text('change_next_time'),
    madeAgainFrom: uuid('made_again_from').references((): AnyPgColumn => batches.id, {
      onDelete: 'set null',
    }),
    recipeUrl: text('recipe_url'),
    recipeText: text('recipe_text'),
  },
  (t) => [
    unique('batches_one_per_submission').on(t.kitchenId, t.submissionId),
    check('batches_going_has_a_start', sql`${t.status} <> 'going' or ${t.startAt} is not null`),
    check('batches_only_ended_ones_have_an_end', sql`${t.endedAt} is null or ${t.status} in ('finished', 'thrown_away')`),
    check('batches_rating_is_1_to_5', sql`${t.rating} between 1 and 5`),
    check('batches_one_recipe', sql`num_nonnulls(${t.recipeUrl}, ${t.recipeText}) <= 1`),
  ],
)

export const ingredients = pgTable(
  'ingredients',
  {
    id: id(),
    batchId: uuid('batch_id')
      .notNull()
      .references(() => batches.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    name: text().notNull(),
    certainty: certainty().notNull(),
    amount: numeric({ mode: 'number' }),
    unit: amountUnit(),
    percentage: numeric({ mode: 'number' }),
    percentOf: percentOf('percent_of'),
    percentOfIngredientId: uuid('percent_of_ingredient_id'),
    recipeSays: text('recipe_says'),
    cultureId: uuid('culture_id').references(() => cultures.id, { onDelete: 'restrict' }),
    sourceBatchId: uuid('source_batch_id').references(() => batches.id, { onDelete: 'restrict' }),
  },
  (t) => [
    index('ingredients_batch').on(t.batchId, t.position),
    index('ingredients_culture').on(t.cultureId),
    index('ingredients_source_batch').on(t.sourceBatchId),
    unique('ingredients_batch_and_id').on(t.batchId, t.id),
    // Using both columns keeps a percentage inside its own batch.
    foreignKey({
      name: 'ingredients_percent_of_same_batch',
      columns: [t.batchId, t.percentOfIngredientId],
      foreignColumns: [t.batchId, t.id],
    }),
    uniqueIndex('ingredients_one_percent_of_everything_else')
      .on(t.batchId)
      .where(sql`${t.percentOf} = 'everything_else'`),
    check(
      'ingredients_unknown_has_no_number',
      sql`num_nonnulls(${t.amount}, ${t.percentage}) = case when ${t.certainty} = 'unknown' then 0 else 1 end`,
    ),
    check('ingredients_more_than_zero', sql`coalesce(${t.amount}, ${t.percentage}) > 0`),
    check('ingredients_amount_has_a_unit', sql`(${t.amount} is null) = (${t.unit} is null)`),
    check('ingredients_percentage_says_of_what', sql`(${t.percentage} is null) = (${t.percentOf} is null)`),
    check(
      'ingredients_percent_of_names_one',
      sql`(${t.percentOf} is not distinct from 'ingredient') = (${t.percentOfIngredientId} is not null)`,
    ),
    check('ingredients_not_percent_of_itself', sql`${t.percentOfIngredientId} <> ${t.id}`),
    check('ingredients_not_made_from_itself', sql`${t.sourceBatchId} <> ${t.batchId}`),
    check('ingredients_one_source', sql`num_nonnulls(${t.cultureId}, ${t.sourceBatchId}) <= 1`),
  ],
)

export const steps = pgTable(
  'steps',
  {
    id: id(),
    batchId: uuid('batch_id')
      .notNull()
      .references(() => batches.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    name: text().notNull(),
    // How long you meant to wait. What really happened is the gap between two done_at times.
    waitAmount: integer('wait_amount'),
    waitUnit: timeUnit('wait_unit'),
    doneAt: moment('done_at'),
    recipeSays: text('recipe_says'),
  },
  (t) => [
    index('steps_batch').on(t.batchId, t.position),
    check('steps_wait_is_whole', sql`(${t.waitAmount} is null) = (${t.waitUnit} is null)`),
    check('steps_wait_is_more_than_zero', sql`${t.waitAmount} > 0`),
  ],
)

export const repeats = pgTable(
  'repeats',
  {
    id: id(),
    stepId: uuid('step_id').references(() => steps.id, { onDelete: 'cascade' }),
    cultureId: uuid('culture_id').references(() => cultures.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    every: integer().notNull(),
    unit: timeUnit().notNull(),
    // Weeks: 1 is Monday and 7 is Sunday. Months: the date, from 1 to 31.
    day: smallint(),
    // Clock time in the kitchen's time zone, so it stays put when the clocks change.
    time: time(),
    nextDueAt: moment('next_due_at'),
  },
  (t) => [
    index('repeats_step').on(t.stepId),
    index('repeats_culture').on(t.cultureId),
    check('repeats_one_parent', sql`num_nonnulls(${t.stepId}, ${t.cultureId}) = 1`),
    check(
      'repeats_one_of_four_ways',
      sql`case ${t.unit}
        when 'hours' then ${t.every} > 0 and ${t.day} is null and ${t.time} is null
        when 'days' then ${t.every} = 1 and ${t.day} is null and ${t.time} is not null
        when 'weeks' then ${t.every} = 1 and ${t.day} is not null and ${t.day} between 1 and 7 and ${t.time} is not null
        when 'months' then ${t.every} = 1 and ${t.day} is not null and ${t.day} between 1 and 31 and ${t.time} is not null
      end`,
    ),
  ],
)

export const repeatDone = pgTable(
  'repeat_done',
  {
    id: id(),
    repeatId: uuid('repeat_id')
      .notNull()
      .references(() => repeats.id, { onDelete: 'cascade' }),
    doneAt: moment('done_at').notNull(),
    doneBy: uuid('done_by').references(() => users.id, { onDelete: 'set null' }),
  },
  (t) => [index('repeat_done_repeat_and_time').on(t.repeatId, t.doneAt)],
)

export const notes = pgTable(
  'notes',
  {
    id: id(),
    batchId: uuid('batch_id')
      .notNull()
      .references(() => batches.id, { onDelete: 'cascade' }),
    submissionId: uuid('submission_id').notNull(),
    text: text(),
    // Empty means "not recorded", which only imported notes may have.
    happenedAt: moment('happened_at'),
    metric: metric(),
    // Temperatures are always in Celsius.
    value: numeric({ mode: 'number' }),
    certainty: certainty(),
    place: place(),
  },
  (t) => [
    // Newest first, undated last. Postgres ignores the index if a query sorts empty times differently.
    index('notes_batch_and_time').on(t.batchId, t.happenedAt.desc().nullsLast()),
    unique('notes_one_per_submission').on(t.batchId, t.submissionId),
    check('notes_measurement_is_whole', sql`num_nonnulls(${t.metric}, ${t.value}, ${t.certainty}) in (0, 3)`),
    check('notes_measurement_is_exact_or_rough', sql`${t.certainty} <> 'unknown'`),
    check(
      'notes_place_is_for_temperatures',
      sql`${t.place} is null or ${t.metric} is not distinct from 'temperature'`,
    ),
  ],
)

const subject = () => ({
  stepId: uuid('step_id').references(() => steps.id, { onDelete: 'cascade' }),
  repeatId: uuid('repeat_id').references(() => repeats.id, { onDelete: 'cascade' }),
  // The batch's own expected done date.
  batchId: uuid('batch_id').references(() => batches.id, { onDelete: 'cascade' }),
})

// A row means on. No row means off, so every email starts off.
export const emailChoices = pgTable(
  'email_choices',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ...subject(),
  },
  (t) => [
    unique('email_choices_one_per_thing').on(t.userId, t.stepId, t.repeatId, t.batchId).nullsNotDistinct(),
    check('email_choices_one_thing', sql`num_nonnulls(${t.stepId}, ${t.repeatId}, ${t.batchId}) = 1`),
  ],
)

export const messages = pgTable(
  'messages',
  {
    id: id(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    ...subject(),
    dueAt: moment('due_at').notNull(),
    channel: channel().notNull(),
    status: messageStatus().notNull().default('sending'),
    attempts: integer().notNull().default(0),
    sentAt: moment('sent_at'),
  },
  (t) => [
    unique('messages_one_per_due_time')
      .on(t.userId, t.stepId, t.repeatId, t.batchId, t.dueAt, t.channel)
      .nullsNotDistinct(),
    check('messages_one_thing', sql`num_nonnulls(${t.stepId}, ${t.repeatId}, ${t.batchId}) = 1`),
  ],
)

export const messageChecks = pgTable(
  'message_checks',
  {
    id: integer().primaryKey().default(1),
    lastRanAt: moment('last_ran_at').notNull(),
  },
  (t) => [check('message_checks_only_one_row', sql`${t.id} = 1`)],
)
