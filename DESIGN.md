# Soy Boys design guide

How Soy Boys looks and how it talks. [APP_DESCRIPTION.md](APP_DESCRIPTION.md) decides what the app does, and it wins if the two disagree. IDs such as N1 and Q2 refer to rules in that file.

Open [the mockups](design/mockups/index.html) next to this. They show every screen on a computer and on a phone, and they're the picture to match. Copy the look, not the code.

![Today, on a computer and on a phone](design/mockups/images/today.png)

## The idea

Soy Boys looks like a 1960s soy sauce label: flat orange, thick outlines, chunky lettering and rays behind the picture. It should look printed, not generated.

The logo, the pictures and the app all use the same few inks. Titles and pictures are loud. Everything you read or tap is plain.

Phones and computers matter equally. A phone is for the kitchen: one hand, quick, big targets. A computer is for planning: more on screen, and a keyboard. Both do everything.

## Looks to avoid

These make a screen look as if nobody designed it. If you catch yourself adding one, take it out.

| Don't | Do this instead |
|---|---|
| A coloured line down one side of a box | Say it in words: "Overdue since yesterday, 10:00" in bold burnt |
| Pills and tags for every small fact | Plain text |
| Boxes inside boxes | A list with thin lines between the rows, or one flat block of colour |
| The same white card with a border and a shadow for everything | Batches are blocks of colour. Everything else is a list on the page |
| Gradients, glows, glass, blobs, or soft shadows | Flat colour and an outline |
| An icon in a rounded square above each heading | No icon, or one of the drawings |
| Small capitals above a heading | Just the heading |
| Three equal boxes with a big number in each | A sentence |
| A sentence under every heading that explains the heading | Nothing |
| Sparkles, rockets, confetti or emoji, including on **Use a recipe** | Nothing |
| Everything centred | Text and forms line up on the left. Only sign-in and empty pages are centred |

## Wording

Write like a person leaving a note on the jar. Short, plain, British English. Say what happened or what to do, then stop.

| Say | Don't say |
|---|---|
| "To do" | "Your upcoming tasks at a glance" |
| "Overdue since yesterday, 10:00" | "This task needs your attention!" |
| "You expected this to be done today. Have a look and decide." | "Your miso is ready!" |
| "No batches yet. What are you making, boys?" | "Start your fermentation journey" |
| "That didn't save. Your note is still here." | "Oops! Something went wrong" |
| "You get no emails unless you turn one on." | "Stay in the loop with smart notifications" |
| "Add a batch" | "Create new batch" |
| "Fill in the steps" | "Generate with AI" |
| "An AI model filled this in from example.com. Check it against the recipe before you start." | "Your recipe has been magically imported!" |
| "That page wouldn't open. Copy the recipe from it and paste it here." | "We were unable to process your request" |

Before you add any words to the app, check them against this list:

- No *seamless*, *effortless*, *smart*, *powerful*, *elevate*, *unlock*, *journey*, *dive in*, *at a glance*, *stay on top of*, *hassle-free* or *simply*.
- No "not just a tracker, but a companion", and no neat groups of three.
- No questions that are really adverts, such as "Ready to get started?"
- No cheering: "Great job!", "You're all set!", "Happy fermenting!"
- No exclamation marks, em dashes, emoji or Title Case Headings.
- No invented personality, apart from the one joke on the empty screen.
- Don't explain a label that already makes sense. If a field needs a paragraph, rename the field.
- Read it aloud. If you wouldn't say it to someone in your kitchen, rewrite it.

This covers buttons, errors, empty screens, emails and the text a screen reader reads. The names people type for their own steps stay exactly as typed. Don't reword them or change their tense.

## Logo files

Everything is in [`design/logo/`](design/logo/). Use the SVG where you can.

| Use | File | Smallest size |
|---|---|---|
| Main logo, transparent | `soy-boys-badge.svg`, `soy-boys-badge-transparent.png` | 96 px wide |
| Main logo in full colour on cream | `soy-boys-badge-on-cream.png` | 96 px wide |
| One-colour print, stamps and labels | `soy-boys-badge-one-colour.svg`, `soy-boys-badge-one-colour-transparent.png` | 96 px wide |
| Mascot on its own | `soy-boys-mascot.svg`, `soy-boys-mascot-transparent.png` | 64 px tall |
| Small mark, such as the app header | `soy-boys-bottle.svg`, `soy-boys-bottle-transparent.png` | 24 px tall |
| App icon and favicon | `app-icon.svg`, `app-icon-1024.png`, `-512`, `-192`, `-180`, `-32` | 32 px. At 16 px only the bottle shape shows |
| Email header | `soy-boys-badge-email.png`, shown at 96 px | 96 px wide |

The app icon is a full square because phones round the corners themselves. The 192 and 512 px files are for the web app manifest, which lets people add Soy Boys to a home screen or install it on a computer. The 180 px file is the Apple touch icon.

- Leave clear space around the badge of at least a tenth of its width.
- The badge works on cream, white, orange and dark brown.
- Use the one-colour badge on light backgrounds only. On dark ones, use the full-colour badge.
- Below 96 px, use the bottle. The badge lettering stops being readable.
- Don't stretch, tilt, recolour, outline or add a shadow to any logo. Don't redraw the lettering in a font.
- Write the name as "Soy Boys" in text, with two capitals and a space.

### Where the mascot can't go

The mascot is smiling with a thumbs-up. Beside a batch, that looks like approval, which N1 forbids.

| Fine | Never |
|---|---|
| Sign-in page | Today with batches on it, and the batch and note screens |
| Empty screens, such as "No batches yet" | Beside a note, measurement or date |
| The "page not found" screen | Success, warning or error messages about a ferment |

The badge has the same thumbs-up, so the same limits apply. It can sit in the email header because it identifies the sender. In the app header, use the bottle, which has no hands.

## Drawings

Each style has a drawing in [`design/illustrations/`](design/illustrations/): `koji`, `amazake`, `ginger`, `miso`, `shoyu`, `garum` and `other`. They have the logo's brown outline, with a cream edge so they show up on any colour.

- Use them on batch cards, the batch header, the style picker and lists. Smallest size 54 px.
- They show the kind of ferment. They never change to show how a batch is doing. No bubbles, faces, steam or colour that means something.
- They're decoration, so give them an empty `alt`. The style's name is always written nearby.
- A new style needs a new drawing in the same way: 5 px outlines on a 120 px square, 3 to 4 px for small details, and flat colours from the table below.

## Colour

| Token | Hex | Use |
|---|---|---|
| `orange` | `#F26B12` | The navigation, the main button, the sign-in page, miso |
| `burnt` | `#B63D06` | Links, "overdue", step numbers, garum |
| `brown` | `#7F2102` | Titles, focus outlines, shoyu |
| `ink` | `#3B1204` | Text, button outlines, the thick line above a list |
| `mustard` | `#F7B538` | A switch that's on, the date strip when adding a batch, ginger beer |
| `pale` | `#FCD09F` | Koji |
| `rice` | `#FFEED9` | The step a batch is on now, button hover, amazake |
| `muted` | `#7C4D38` | Small secondary text, outlines of boxes you type in |
| `line` | `#E3C4A4` | Thin lines between rows. Decoration only |
| `cream` | `#FFFAF4` | Page background |
| `white` | `#FFFFFF` | Boxes you type in, *Other* |

### Batch colours

| Style | Background | Text | Rays |
|---|---|---|---|
| Koji | `pale` | `ink` | `orange` at 20% |
| Amazake | `rice` | `ink` | `mustard` at 35% |
| Ginger beer | `mustard` | `ink` | `cream` at 28% |
| Miso | `orange` | `ink` | `mustard` at 42% |
| Shoyu | `brown` | `cream` | `orange` at 30% |
| Garum | `burnt` | `white` | `brown` at 30% |
| Other | `white` | `ink` | `pale` at 40% |

The colour tells you the style and nothing else. It never means late, warm, good or bad, and it never changes while a batch is going. There's no green and no red anywhere, because green looks like approval and red looks like a safety warning.

The first version has a light theme only.

### Contrast

Text needs at least 4.5 to 1. Large text, icons and control outlines need 3 to 1.

| Pair | Ratio | Verdict |
|---|---:|---|
| Ink on cream | 15.9 | Any text |
| Ink on rice | 14.5 | Any text |
| Ink on pale | 11.5 | Any text |
| Cream on brown | 9.5 | Any text |
| Ink on mustard | 9.1 | Any text |
| Muted on cream | 6.8 | Any text |
| White on burnt | 5.7 | Any text |
| Burnt on cream | 5.5 | Any text |
| Ink on orange | 5.4 | Any text. Use this on buttons and in the navigation |
| Burnt on rice | 5.1 | Any text |
| White on orange | 3.1 | Never for text |
| Orange on cream | 2.9 | Never for text, or for icons and outlines that carry meaning |

Text on the rays also passes. The lowest is 6.5 to 1, on shoyu.

## Type

| Role | Font | Size and line height |
|---|---|---|
| Page title | Caprasimo | 34 / 38 px, or 46 / 50 px on a computer |
| Section title | Caprasimo | 22 / 28 px, or 24 / 28 px on a computer |
| Batch name on a card | Caprasimo | 23 / 27 px |
| Names in a list, and step numbers | Caprasimo | 20 / 24 px and 24 px |
| Something to do | Cabin 700 | 19 / 25 px |
| Text and boxes you type in | Cabin 400 | 17 / 25 px |
| Buttons and labels | Cabin 700 | 17 / 25 px |
| Ages, times and hints | Cabin 400 | 15 / 21 px |

- Caprasimo is a rounded, heavy serif close to the badge lettering. Use it for names and titles, never for a measurement or anything under 20 px.
- Cabin is a warm, slightly old-fashioned sans serif. It suits a label better than the usual app fonts, such as Inter and Roboto. Don't swap it for one of them.
- Two weights only: 400 and 700.
- Keep boxes you type in at 16 px or more. iPhones zoom the page when they're smaller.
- Both fonts are free on Google Fonts. Load them with `next/font`, which serves them from the app and adds no dependency.

## Layout

| | Phone | Tablet | Computer |
|---|---|---|---|
| Width | Under 640 px | 640 to 1023 px | 1024 px and up |
| Check at | 375 px | 768 px | 1440 px |
| Navigation | White bar along the bottom | White bar along the bottom | Orange column on the left, 212 px wide |
| Header | Orange, 60 px tall, with the bottle | The same | None. The bottle is in the column |
| Side margins | 16 px | 24 px | 40 px |
| Content width | Full | Full | Up to 1068 px. Lists and settings up to 680 px |
| Main action | Fixed above the navigation | Fixed above the navigation | Top right, or under the title on a batch |

The navigation has Today, Plan, Cultures and Finished, in that order at every size. Settings is in the header on a phone and at the bottom of the column on a computer. On a computer, the page you're on is a cream block in the column. On a phone it's burnt, bold and has a filled icon.

### Each screen

| Screen | Phone | Computer |
|---|---|---|
| [Today](design/mockups/images/today.png) | To do, then batches in one column | To do on the left, 330 px wide. Batches on the right, in two columns from 1360 px |
| [Plan](design/mockups/images/plan.png) | A small month with thin bars, then what's coming up | A big month with names on the bars, and what's coming up beside it |
| [Add a batch](design/mockups/images/new.png) | The start and end dates stay at the top. Then style, when, steps, ingredients, and your dates with their email switches | The form on the left. Your dates stay in view on the right and update as you type |
| [Use a recipe](design/mockups/images/recipe.png) | Opens at the top of Add a batch, above the styles. It closes when [the form is filled in](design/mockups/images/filled.png) | The same, at the top of the form |
| [Batch](design/mockups/images/batch.png) | A block of the style's colour with the drawing, then steps, notes, ingredients | The same block. Steps and notes on the left, ingredients on the right |
| [Note](design/mockups/images/note.png) | Slides up from the bottom | Opens on the right, so you can still see the batch |
| [Cultures](design/mockups/images/cultures.png), [Finished](design/mockups/images/finished.png) | A list with drawings | The same list, with its buttons at the end of each row |
| [Settings](design/mockups/images/settings.png) | One column | One column |

If something is in one layout and not in the other, that's a bug (Q1).

### Shape and spacing

- Space things in steps of 4, 8, 12, 16, 24, 32 and 48 px. Leave more space between sections than inside them.
- A list starts with a 2 px ink line, then has a 1 px `line` between rows. It has no box around it.
- Corners are 10 px on batch cards and 8 px on buttons and boxes you type in. The note panel on a phone has 14 px at the top. Nothing is fully round except a switch.
- There are no shadows.
- Rays come from behind the drawing and never sit behind a form or a long piece of text. They're flat wedges with hard edges.

### Touch, mouse and keyboard

- With touch, anything you tap is at least 44 px tall, and buttons are 48 px. With a mouse, 40 px is enough. Use `@media (pointer: fine)` to tell, not the screen width, because some laptops have touch screens.
- Hovering can add a highlight. It can't be the only way to see or do something.
- Steps move with a button, not only by dragging.
- Enter saves a form and Escape closes a panel. In a notes box, Enter starts a new line and Ctrl or Cmd with Enter saves. Closing with unsaved text asks first.
- Opening the note panel puts the cursor in the box. Closing it goes back to the button that opened it.
- Number boxes use `inputmode="decimal"`, so phones show the number keypad.
- On phones with a home bar, add `env(safe-area-inset-bottom)` below anything fixed to the bottom.

## Components

| Part | Look | Rules |
|---|---|---|
| Main button | Orange, ink text, 2 px ink outline | One per screen |
| Other buttons | No fill, ink text, 2 px ink outline | |
| Text button | Burnt, bold, underlined | For small things, such as *Change* |
| Delete button | Brown with cream text | Always asks first |
| Focus | 3 px brown outline with a 2 px gap. Cream on brown and burnt blocks | Never removed |
| Something to do | The job in bold, then the batch, then when. *Done* on the right | A row in a list, not a card. If it's late, the time is bold and burnt and says "Overdue since" |
| After Done | "Stir: done", when the next one is, *Undo* and *Add a note* | Stays until you leave the page (W3) |
| Batch card | Name, style and day, next step and its date, newest note | If there's no note, leave that space empty (W2) |
| Email me | A switch with "Email me: On" or "Email me: Off" | Off to begin with, everywhere (E1). Mustard when it's on |
| Step | Its number, its name, then "Then wait" with a number and a unit | |
| Repeating job | A sentence, "Stir every Sunday at 10:00", with *Change* | The boxes only show while you're changing it |
| A batch's steps | A list with dates. The one you're on has a `rice` background | No ticks, no progress bar |
| Rough amount | "about" before it, and a dashed underline | Never looks exact (N4) |
| Unknown | The word "Unknown" in muted text | Never 0, a dash or an empty space |
| Use a recipe | An outlined button beside "What are you making?" It opens a heading, one box, *Fill in the steps* and *Cancel* | Not a pop-up, and no icon. Escape closes it. While it reads, it says "Reading it. This can take half a minute." with no spinner |
| Filled in from a recipe | One sentence that says so, with a link to the page, and *Undo* | Stays until you save, undo or choose another style |
| The recipe's words | "The recipe says", then the words in quotation marks, in small text under the box they belong to | Copied exactly. Never shortened, corrected or translated (R5) |
| Recipe on a batch | A small *Recipe* section with the link. If you pasted the words, *Show the recipe* opens them | Leave the section out if there wasn't one |
| No connection | A mustard bar at the top: "You're offline. Changes won't save." | Goes away by itself |

A progress bar isn't allowed on a batch, because a full bar looks like "done".

For buttons and navigation, use simple line icons, 24 px with a 2.2 px stroke, and always with a label people can see or a screen reader can read. Don't use ticks, shields, hearts, thumbs or traffic lights near a ferment.

## Movement

Keep it to 150 ms fades and slides. Turn them off when the device asks for reduced motion. The rays don't spin, and nothing celebrates when a batch finishes.

## Emails

An email only goes to someone who asked for it (E1).

| | Something is due | A date you chose |
|---|---|---|
| Subject | "House shoyu: Stir" | "Barley miso: expected done today" |
| First line | "Stir" | "Barley miso" |
| Then | "House shoyu, due Sunday 24 January at 10:00." | "You expected this to be done today. Have a look and decide. It's been going for 282 days." |
| Button | "Open House shoyu" | "Open Barley miso" |
| Last line | "Stop emails about this" | "Stop emails about this" |

- They come from "Soy Boys", with the email logo at 96 px at the top.
- Use a white background, ink text and one column up to 560 px wide, so they read well in a phone and a desktop mail app. Make the button at least 48 px tall.
- Put the batch first and the job after it, exactly as the person typed it. That works for any name.
- No greeting, sign-off or tips.
- Attach the logo inside the email as a PNG, because many mail apps block SVGs and remote pictures. Its alt text is "Soy Boys".
- Send a plain text version too.

![Both emails](design/mockups/images/emails.png)

Push notifications in the later Android app use the same words: the batch as the title and the job as the text.

## Tokens to copy

The layout changes at 640 and 1024 px. The web app manifest uses `#F26B12` for its theme colour and `#FFFAF4` for its background colour.

```css
:root {
  --orange: #f26b12;
  --burnt: #b63d06;
  --brown: #7f2102;
  --ink: #3b1204;
  --mustard: #f7b538;
  --pale: #fcd09f;
  --rice: #ffeed9;
  --muted: #7c4d38;
  --line: #e3c4a4;
  --cream: #fffaf4;
  --white: #ffffff;

  --radius-card: 10px;
  --radius-control: 8px;
  --tap: 48px;
}

@media (pointer: fine) {
  :root {
    --tap: 40px;
  }
}
```

## Check before merging a screen

- [ ] You've put a screenshot beside its picture in `design/mockups/images/`, at 375 and 1440 px wide, and fixed what's different.
- [ ] It works with one hand on a phone, with a mouse, and with only the keyboard.
- [ ] Both sizes show the same information and can do the same things.
- [ ] Nothing scrolls sideways at 320, 768 or 1024 px.
- [ ] Nothing depends on hovering, swiping or dragging.
- [ ] Nothing from "Looks to avoid" is on it.
- [ ] You've read every word on it aloud, and checked it against "Wording".
- [ ] It doesn't ask for anything the app description doesn't ask for.
- [ ] No green, red, ticks or thumbs near a ferment.
- [ ] Rough and unknown amounts look different from exact ones.
- [ ] You can reach everything by keyboard and see where the focus is.
- [ ] It still makes sense in greyscale.
