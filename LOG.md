# Log

## Stage 0

If someone stole my laptop:

`tofu plan` with the `benm` profile failed, as it should.

## Stage 1

### Part 1a: the database on my Mac (finished 26 December 2026)

Postgres in Docker, 13 tables, the first migration, the example data and its tests.

**Prediction:** my batches would still be there after `docker compose down` and `up`. They were, but I couldn't say why.

| Question | How I did | Answer |
|---|---|---|
| Where were the batches kept? | Right | In a volume, which is storage outside the container. `down --volumes` deletes it |
| Why does the database refuse a bad amount if the form already does? | Right, but vague | The form is only one way in. The example data, an import or a bug could skip it |
| What happens if I delete the migration but keep the schema? | Wrong. I thought the data would go | My data stays. A new database can't be built, because the migration is the instructions for building it |
| Why would I see `relation "kitchens" does not exist`? | Close | "Relation" means table. I hadn't run `pnpm db:migrate` |
| What fails if I change a wait in the example data? | Didn't know | The test that expects waits of 5, 3 and 1 days |

**Surprise:** the first index on notes was sorted the wrong way, so Postgres ignored it. A test with 500,000 notes caught it.

Droid wrote the first `requireKitchenRole`. It lets everyone in. I write the real one in stage 2.
