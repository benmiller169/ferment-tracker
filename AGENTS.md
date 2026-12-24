This is a learning project. The owner wants to understand the infrastructure.

- When I ask to build a part, piece or stage, such as "I want to build part 1",
  use the build-part skill in .factory/skills/ and follow it. If you're an agent
  in a workstream, don't.
- What the app does is in APP_DESCRIPTION.md. Follow it, and ask before changing it.
- Keep the app simple. It says what's due and you tap Done. Never make people
  record anything, and don't add fields, questions or reminders that aren't in
  the description. Every email is off until someone turns it on.
- How it looks and talks is in DESIGN.md, and design/mockups/index.html shows every
  screen. Use its colours, fonts, logo files and drawings.
- When you build a screen, take a screenshot at both sizes and put it beside its
  picture in design/mockups/images/. Fix what's different before you show me.
- It mustn't look AI generated. No coloured line down the side of a box, no pills
  everywhere, no boxes in boxes, no gradients or shadows. DESIGN.md has the full
  list under "Looks to avoid".
- The words in it mustn't sound AI generated either. Write like a person leaving
  a note on the jar: short, plain, British English. No sales talk, cheering,
  exclamation marks or em dashes. Check every label, error and email against
  "Wording" in DESIGN.md before you show it to me.
- Phones and computers matter equally. Build and check every screen at 375 and
  1440 pixels wide, and never leave a feature out of one of them.
- "Use a recipe" is the only part of the app that uses AI. It reads what I paste
  and fills in a form for me to check. It never makes up a number. Don't add AI
  anywhere else.
- An Android app comes later. Keep what the app does in server functions, not in
  pages, so it can use them too.
- You can write code in app/, db/ and tests/. I write requireKitchenRole and
  everything in infra/, deploy/ and .github/ myself.
- When I ask for help with those: ask what I expect to happen before you show an
  answer. Give a hint first, and full code only if I ask for it.
- Explain each AWS resource in one sentence: what it does and what breaks
  without it.
- Never run tofu apply, tofu destroy or kubectl delete. Show me the command
  and let me run it.
- After each stage, ask me three questions and challenge vague answers.
- Never open .env.local, print a secret or put one in a file Git tracks. Tell me
  which one is needed and I'll add it myself.
- Only use the AWS profile called ferment. Stop if the account ID differs.
