# Dispatch

A collection of news and essays about AI, design and engineering. A new edition comes out every Tuesday and Friday morning. It has 12 to 15 stories, with a short summary of each one and a link to the original, and there's a shelf of older essays picked by hand.

![The front page of an edition](public/share.jpg)

A script reads about 100 sources picked by hand. Many of them are people who design and build software, and a few are video channels, like Hatch Conference and Ink & Switch. An AI editor picks the stories and writes a short summary of each, and the page lays them out like a front page. You don't need an account, there's no tracking, and it costs nothing to run.

## Reading

- **Sections.** Everything is on the front page. AI, Design and Engineering each have a page of their own, on their own color of paper, and a story can be in two of them.
- **The Shelf** holds 34 essays about craft, interfaces, working with AI and making software. You can look through them by subject or by person, and each edition brings one to the front page.
- **Stories open inside Dispatch** as a short version with their pictures. The original opens in a new tab.
- **Past editions** stay readable as text, and the front page says how many came out since your last visit and how much is left to read.
- **Sharing.** Every story has an address with a preview, and `feed.xml` carries each new edition to a feed reader.
- **Paper.** The round button sets one color for everything, and light or dark.
- **Saved** has a page of its own, by month, with a search once there are more than a few. Stories stay in your browser, and they still open after their edition is gone.
- **Keyboard:** `J` and `K` move through the stories, `O` opens one, `S` saves it, `Esc` goes back, `?` explains the rest.
- It installs on a phone or computer and opens offline with the last edition you read.

## Running it

```
npm install
npm run dev        # the page, on localhost:5190
npm run edition    # make a new edition from live sources
npm run build
npm run check      # opens the built page in Chrome and tries everything
```

`npm run edition` needs a `GEMINI_API_KEY`. A free one from [AI Studio](https://aistudio.google.com) is enough, since an edition takes 10 to 15 requests. Without a key, or when the day's stories or pictures aren't good enough, the current edition stays up.

## How an edition is made

1. `scripts/feeds.mjs` reads every source in `scripts/sources.mjs` at once. One that fails is skipped.
2. Repeats and stories from earlier editions drop out. The rest are scored into a shortlist of up to 80, balanced between sources. Pages buried in ads are left out, because readers go to them from here.
3. `scripts/pictures.mjs` reads each page for its text and pictures, and throws out pictures that are small, flat or made by a template. It also reads the pages of videos.
   Stories without a good one get a piece from `public/art`, drawn by `scripts/art.mjs`.
4. `scripts/curate.mjs` runs the editing with Gemini in three steps: pick the stories (code checks the choice against the guide and sends it back once), go through the videos it chose and take notes, write each story from its article and score its pictures (anything that turns out not to be about AI, design or software is dropped here), then look at all the pictures together and take out the weak ones. Each picture is measured as well, and white, blurry or small ones never go on the page. `scripts/page.mjs` then puts the front page together, with design first. The house rules are in [scripts/editor.md](scripts/editor.md). Code checks the writing for invented numbers, copied phrases and stock AI words, and sends it back once.
5. `scripts/edition.mjs` stores light copies of the pictures and writes `public/edition.json`.

`.github/workflows/edition.yml` does this twice a week and publishes the result to GitHub Pages. It collects from the sources all week. The day before an edition is due it starts making it, each try carries on where the last one stopped, and the page opens the new one on Tuesday or Friday at 12:00 UTC (`scripts/when.mjs`).

## Bring your own agent

The free version runs on Gemini, and any AI agent that can read files and run commands, like Claude Code or Codex, can be the editor instead. It doesn't need a key:

1. `npm run edition -- --shortlist` reads the sources and saves up to 80 stories in `.work/shortlist.json`, with small pictures of them in `.work/thumbs`.
2. Ask your agent to be the editor: *Read scripts/editor.md, choose the stories from .work/shortlist.json, read each article, and write your edition to .work/choices.json.*
3. `npm run edition -- --edit .work/choices.json` gets the pictures and makes the edition.

The file looks like this:

```json
{
  "editor": "Claude",
  "items": [
    {
      "id": "the story's id from the shortlist",
      "section": "Design",
      "also": "AI",
      "title": "A title in your own words",
      "summary": "Two sentences.",
      "body": ["A paragraph.", "Another one."],
      "pictures": ["https://address-of-a-picture.jpg"]
    }
  ]
}
```

`also` and `pictures` can be left out, and a story without a picture gets a piece of artwork. The code checks Gemini's writing and pictures, and it trusts what you hand in here, so have a look at the page before you publish it.

To make it about something else, change the list in `scripts/sources.mjs` and the guide in `scripts/editor.md`. To run it on another AI twice a week by itself, `scripts/curate.mjs` is the file that talks to Gemini.

## The shelf

The essays are in `public/shelf.json`, picked by hand. While making an edition, the AI editor may suggest a new one, and it waits until someone says yes:

```
npm run shelf                 # what has been suggested
npm run shelf -- keep <id>    # put it on the shelf
npm run shelf -- drop <id>    # no, and don't ask again
npm run shelf -- links        # does every essay still open?
```

The design is described in [DESIGN.md](DESIGN.md). Made by [Stefan Tilke](https://stefantilke.com) with Claude Code. MIT license.
