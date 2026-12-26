---
name: build-part
description: >-
  Builds a part, piece or stage of Soy Boys with its owner, then quizzes them. Use when asked to "build part 1", "next" or "carry on". NOT for questions, small fixes or workstream agents.
metadata:
  version: 1.1.0
---

# Build a part

The owner wants to understand what gets built, so go at their speed. Call them "you", and explain any technical word the first time you use it. **STOP** means end your turn and wait for their reply. Never answer for them.

## Find the part

- "Part 3" and "piece 3" both mean row 3 of "Order of work" in `APP_DESCRIPTION.md`.
- "Stage 3" means stage 3 in `PLAN.md`. Use [Stages](#stages) below.
- "Next" or "carry on" means the first thing `LOG.md` doesn't show as finished. If it shows something half done, start from the step it had reached.

Part 1 is too much for one sitting, so split it:

- **1a**: Postgres in Docker Compose, the schema, the first migration, the example data, their tests and the commands to run them. This doesn't need `requireKitchenRole`.
- **1b**: the rest of the commands, the page layouts for a phone and a computer, and the home screen setup.

"Part 1" means 1a, unless `LOG.md` says that's finished. Split any other part the same way if you couldn't explain it in about ten minutes. Say how you've split it.

## Before you start

Read `LOG.md` if it exists and the matching stage in `PLAN.md`. The app's parts belong to stage 1, except where the table says otherwise. Then read only the parts of `APP_DESCRIPTION.md` and `DESIGN.md` you need.

Check these, and tell the owner about any that aren't ready:

- The "Needs" column. If an earlier part isn't finished, say so and ask before you go on.
- `requireKitchenRole`. The owner writes it. If this part needs it and it isn't there, explain what it has to do and give a hint, not the code.
- Git. If the folder isn't a repository, ask the owner to do the Git steps in stage 0 first. `.gitignore` has to be there before the first commit.

## Steps

1. **Plan.** Say which part this is. Explain in plain English what you'll build, which files, and why. Ask the owner to predict one thing about how it will behave. **STOP.**
2. **Build.** Make a branch. Build only this part, with its tests. Run the checks in "When a piece is finished" in `APP_DESCRIPTION.md` that exist so far, and show the results. Go straight on to step 3.
3. **Walk through it.** Show the two or three files that matter and what happens when someone uses it. Compare the result with the owner's prediction. Say what to try. **STOP.**
4. **Quiz.** Write five questions about this part, one of each kind below. Name the real file, command, rule or error, and set a situation that could happen. Don't use the kinds as the questions.

   | Kind | Example, from part 1a |
   |---|---|
   | What it does | `docker compose down` deleted the container and your batches survived. Where were they kept? |
   | Why it's built this way | The form will check for unknown amounts. Why does the database check too? |
   | What breaks without a piece | You delete the migration and keep the schema. What still works, and what doesn't? |
   | Where to look when it fails | You see `relation "batches" does not exist`. What was missed? |
   | Make a small change | Change one wait in the example data. Which test will fail? |

   Only ask what the owner could work out from what they've seen, run or read. Start with what they predicted or got wrong. Ask one at a time and **STOP** after each, unless they want them together.

   Don't give the answer first. If a reply is vague or wrong, give a hint and ask again. If they don't know, explain the idea with a different example, say where to read more, and ask again.
5. **Write it down.** Add to `LOG.md`: the part, that it's finished, the questions you asked, what the owner learned and what they got wrong. Make the file if it isn't there. It will be public, so leave out anything private. Then commit. **STOP.**

If the owner wants to finish early, write the step you reached in `LOG.md`.

Never start the next part until the owner says "next". Passing the quiz isn't enough. When they do, suggest a new session, so it starts fresh.

## Stages

The owner builds the infrastructure, CI and permission check, so in a stage you're the teacher. Take them through Predict, Build, Prove, Break and Explain from `PLAN.md`, one item at a time, and **STOP** after each. Give a hint first, and full code only if they ask. Then do step 5.

For stage 1, use the parts above for the app. The first CI workflow and `requireKitchenRole` are the owner's.
