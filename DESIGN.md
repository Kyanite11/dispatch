# Dispatch design system

A short edition of the news on colored paper. You can feel the sheet, and you can see where it ends.

It all lives in `src/style.css`, as one system. Change a rule there. Don't add overrides at the end.

## Rules

1. **Paper first.** Every page is a colored sheet with a soft grain, light and dark. You should notice it on the second look, not the first. Pictures carry no grain.
2. **Stone is Dispatch.** The front page is stone, and each section has its own paper: AI steel, Design clay, Engineering olive. The Shelf, Saved and Past editions are newsprint, because they stay when the news has gone. A story stays on the paper of the page you opened it from, so the color never changes under you. Readers can choose one paper for everything, manila too.
3. **One blue.** It only marks what *you* did: the ribbon on a saved story, the count, keyboard focus.
4. **No lines, boxes, pills or labels.** Space and alignment do the grouping. If something seems to need a rule, the spacing is wrong.
5. **Two typefaces.** Archivo for headlines, at 90% width and weight 680 (720 for page names), and Hanken Grotesk for everything else.
6. **Text belongs to the picture above it.** Only a story with a row to itself has its text at the side: on the right for the lead, on the left for the one further down. Anything else at the side of a picture reads as its caption.
7. **The article's picture first, then ours.** Every story on the front page has a picture. A photo, an illustration, a render, a nice product picture or someone on a stage can go there. Charts, diagrams, plain screenshots, white pictures and blurry ones never do, and those stories get a piece of Dispatch's own artwork (see Artwork). A chart can be inside the story.
8. **The subject comes first.** AI, design and software, or it isn't in. A beautiful picture never gets a story in.
9. **Design comes first on the front page.** Most readers are designers, so at least four of the first six stories are theirs. Technical stories are a list of headlines at the end, and have their pictures on the page of their section.
10. **It ends.** No loading more, no related stories, no counters to clear.
11. **Sentence case, whole words.** "Karri Saarinen, yesterday", not "KARRI SAARINEN · 22H AGO".

## Paper

A paper is a hue, an amount and a lightness (`--h`, `--c`, `--l`). Every other color is worked out from them in OKLCH, so a new paper is one line of CSS and stays readable.

| Paper | Hue | Amount | Lightness |
|---|---|---|---|
| Stone | 110 | 0.014 | 83% |
| Steel | 236 | 0.036 | 81.5% |
| Clay | 48 | 0.064 | 80% |
| Olive | 130 | 0.046 | 79.5% |
| Manila | 86 | 0.05 | 86% |
| Newsprint | 100 | 0.006 | 93% |

In the dark every paper is 23% with 0.55 of the color. Text passes 4.5:1 on all papers in both themes, and `npm run check` measures it. Manila was stronger once, and tiring to read on.

The sheet has two layers. `scripts/flecks.mjs` draws the flecks (640 tile), and `scripts/paper.mjs` the soft fibers under them (320 tile). Both hold only light and shadow, so they work on any color. If the paper starts to look three-dimensional, lower the two amounts at the end of the script.

## Grid

Three equal columns. At 1440 they are 384 wide with 32 between them and 112 at the sides. From 1760 up they are 480 with 40 between. Space goes in steps of 8, with 4 where type needs it.

`src/layout.ts` fills the rows. After the lead come three, then a mix of one, two and three, so the page has a rhythm and never turns into a grid. Eight stories are 3 2 1 2. Two dark pictures shouldn't touch.

| Width | Layout |
|---|---|
| under 700 | one column, pictures to the edges |
| 700 to 1099 | two columns |
| 1100 and up | three columns, lead picture across two |

## The Shelf

A list of titles by subject, no pictures. Names of the subjects stay in the first column while you scroll. On the front page one essay comes last, set as large as the lead headline, across two columns. `#people` shows the same essays by the person who wrote them, with a line about each from their own site (`public/people.json`). A new essay says so in its byline for three weeks.

## The end

Dark, less than half a screen high, with "You're caught up." at the left. The page above slides off it.

## Past editions

A list by date, titles only. Their pictures are deleted, or the site would grow by about a gigabyte a year.

## Saved

One line per story: a small picture, the title, where it's from and when it was saved. Months stay in the first column, like subjects on the Shelf. The search only appears with more than eight. Taking a bookmark off dims the line, and it goes when you leave the page. There's no limit in Dispatch. The browser allows about 5 MB of text, which is several thousand stories.

## The bar

The date of this edition and of the next one are in the corner until the name scrolls away. On a tablet there's no room, so the next date is beside the name of the page. Always solid, in the color of the paper. A frosted one was tried, and headlines running under it looked like a mistake.

## Type

| | Size / line | Wide screens |
|---|---|---|
| Name of the page | 80 / 80 | 96 / 96 |
| Story headline | 64 / 68 | 80 / 84 |
| Lead headline | 48 / 52 | 60 / 64 |
| Larger pair | 32 / 36 | 40 / 44 |
| Headline, panel title | 24 / 28 | 28 / 32 |
| Story text | 19 / 31 | 19 / 31 |
| Text and controls | 16 / 24 | 18 / 28 |
| Source | 14 / 20 | 16 / 20 |

Headline boxes are trimmed to the capitals and the baseline (`text-box`), so a gap of 24 is 24 from the letters.

## Motion

Soft, and never in the way. Nothing large travels, and only one thing moves at a time.

- **One curve, three lengths.** `--spring` leans in from rest, is halfway after a quarter of the time, and takes the rest to settle. Lengths are `--quick` 240 ms, `--calm` 480 ms and `--long` 960 ms. No bounce, and no hard ease-in-out.
- **It starts at once.** Something moves within about 70 ms of a click. Pictures that aren't loaded yet are stood in for by the ones already on screen.
- **It never holds anyone up.** Pressing while something moves ends the movement, and the click lands.

| | |
|---|---|
| Changing page | the old page dissolves into the paper, the new one fades in and settles by 12 pixels |
| Opening a story | its picture moves into place first, and the words appear once it has nearly landed. Back does the same in reverse |
| Changing section | the bar and menu stay still while the paper turns to its new color |
| The name | the small one fades into the corner once the large one has scrolled away |
| Changing the paper, or light to dark | one slow fade, nothing moves |
| Saving | a ribbon slides down over the picture |
| First visit | a folded letter opens, then folds up and goes into the "?" |
| Panel | in 640 ms, out 320 ms. On a phone it can be pulled down |
| `J` and `K` | the story changes at once. Only the scroll moves |

With reduced motion set, nothing animates. `npm run check` covers clicks made mid-movement.

## Controls

Words, icons and one solid button. Every target is at least 40 tall. Bookmarks stay hidden until you point at a story, except on touch screens.

## Artwork

142 pieces in eleven styles and fifteen colors, which come in five families. An edition gets one from each family before it gets a second, so a page never has two that look related.

- **Glass**: shapes in frosted glass on a soft gradient. There are more of these than of anything else.
- **Blocks**: a city in low sun, and a building set seen from above.
- **Space**: glowing edges, spheres, rings and eclipses in glass and soft light. Always abstract. If someone could think the story is about space, it's too literal.
- **Objects**: something large and simple standing in a desert, and small precise things in a studio, like rings, discs and axles.
- **Light**: gradients with a little grain, thin sheets of light, and a few with ribbed glass.

Each picture has one idea, one color family, and light that comes from one side. It should look expensive and a little sci-fi, and calm enough to sit next to a headline. If a new one looks busy at the size of a stamp, leave it out.

The articles' own pictures come first and lead the page. Ours go to every story without a good one, since a weak picture does more harm than none. They go between the others where that's possible. They have no credit line, because they belong to Dispatch.

Plain shapes without glass get film grain, or they look unfinished: monuments and dawns the most, and towers, blocks and instruments a bit less, since they have more going on. Glass and soft light stay clean. How much each style gets is in `GRAIN` in `scripts/art.mjs`, and `scripts/grain.mjs` draws it.

They are drawn once, on our own computer, and shipped as pictures, so they cost a reader's device nothing. To add one, give it a seed in `SEEDS` in `scripts/art.mjs`, run the file and look at `.work/art.png`. The older styles are in `scripts/art.html` and the newer ones in `scripts/art-more.js`. No pink or purple mixes, and nothing that looks like a stock picture of "technology".

## Words

Write it the way you'd say it to a friend, in full sentences. Three lines is enough for most things. The rules and the words never to use are in `scripts/editor.md`, and they count for buttons and help as much as for stories.
