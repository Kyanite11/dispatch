// Opens the built page in Chrome and tries everything a reader can do.
//   npm run build && npm run check
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';
import { preview } from 'vite';
import { pages, whole, withCopy } from './pages.mjs';
import { GROUPS, onSubject, suggest } from './shelf.mjs';

process.env.BUSY = '0'; // no waiting for a pretend Gemini
/** Pretend Geminis, by the key they are asked with. Nothing in these checks ever reaches Google. */
let strayed = false; // whether a picture of another story was asked for
const gemini = {}, get = globalThis.fetch;
globalThis.fetch = async (u, o) => {
  if (String(u).startsWith('https://www.youtube.com/watch')) return new Response('"lengthSeconds":"1860"');
  if (/ytimg\.com\/vi\/abcdefghijk/.test(u)) return new Response(await readFile('public/art/monuments-rust-1-1600.webp'));
  if (String(u) === 'https://picture.test/x') return new Response(picture);
  if (String(u) === 'https://article.test/') return new Response(`<html><body><article><h1>A story</h1><p>${'Words about the story. '.repeat(60)}</p><img src="https://picture.test/x"><h3><span>Related articles</span></h3><img src="https://other.test/x"></article></body></html>`);
  if (String(u) === 'https://other.test/x') { strayed = true; return new Response(picture); }
  if (!String(u).includes('generativelanguage')) return get(u, o);
  const { contents: [{ parts }], generationConfig: { responseJsonSchema: s } } = JSON.parse(o.body), task = parts[0].text;
  const ids = parts.map((p) => p.text?.match(/^=== Story (\S+) ===/)?.[1]).filter(Boolean);
  const step = s.properties.items ? 'pick' : s.properties.remove ? 'page' : s.properties.stories?.items.properties.belongs ? 'desk' : 'write';
  const answer = step === 'desk' && !gemini.desk?.[o.headers['x-goog-api-key']] ? { stories: [] } : (step === 'desk' ? gemini.desk : gemini)[o.headers['x-goog-api-key']]({ model: String(u).match(/models\/([^:]+)/)[1], step, task, ids, told: parts[1]?.text });
  // Most checks aren't about design, so what they call design counts as design.
  for (const x of [...(answer?.items ?? []), ...(step === 'write' ? answer?.stories ?? [] : [])]) x.design ??= 'how to design better';
  if (answer === 'closed') return new Response(JSON.stringify({ error: { message: 'This video is private' } }), { status: 403 });
  if (answer === 'slow down') return new Response(JSON.stringify({ error: { message: 'You exceeded your quota', details: [{ quotaId: 'GenerateContentInputTokensPerModelPerMinute' }, { retryDelay: '31s' }] } }), { status: 429 });
  if (answer === 'spent') return new Response(JSON.stringify({ error: { message: 'You exceeded your quota', details: [{ quotaId: 'GenerateRequestsPerDayPerProject', quotaValue: '20' }] } }), { status: 429 });
  return answer ? new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] })) : new Response(JSON.stringify({ error: { message: 'high demand' } }), { status: 503 });
};
const pretendStory = (id) => ({ id, about: 'AI', keep: false, group: GROUPS[0], title: 'A small lab shows a new way to draw', summary: 'A small lab has made a new way to draw on a screen, and it works on any tablet. You move the pen and the page works out what you mean.', body: [`${Array(70).fill('word').join(' ')}.`], pictures: [{ number: 1, kind: 'photo', words: 'none', score: 9 }] });
const picture = await sharp('public/art/monuments-rust-1-800.webp').resize(900, 600).jpeg({ quality: 95 }).toBuffer();
const pretendPage = async () => ({ text: 'Filler text about drawing on a screen. '.repeat(60), pictures: [{ src: 'https://picture.test/x', buf: picture }] });
/** As many of each as an edition can have. */
const mix = (i) => SECTIONS[i < 12 ? i % 3 : 1];
/** The editor explains itself in the log, which isn't wanted here. */
const hush = async (f) => { hushed++; console.log = console.warn = () => {}; try { return await f(); } finally { if (!--hushed) Object.assign(console, loud); } };
const loud = { log: console.log, warn: console.warn }; let hushed = 0;
const { give, isArt, PIECES } = await import('./art.mjs');
const { arrange, choose, compose, isDeep } = await import('./page.mjs');
const { covers, edit, faults, file, gaps, named, refile, mend, onTopic, SECTIONS, worth } = await import('./curate.mjs');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const edition = JSON.parse(await readFile('public/edition.json', 'utf8'));
const shelf = JSON.parse(await readFile('public/shelf.json', 'utf8'));
const server = await preview({ preview: { port: 5199 }, logLevel: 'silent' });
const URL_ = server.resolvedUrls.local[0];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function session({ w = 1440, h = 900, dark = false, reduced = true, first = false, at = '', url = URL_, scrollbar = false } = {}, fn) {
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', ...(scrollbar && { ignoreDefaultArgs: ['--hide-scrollbars'] }) });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(`${m.text()} ${m.location()?.url ?? ''}`));
    await page.setViewport({ width: w, height: h, isMobile: w < 700, hasTouch: w < 700 });
    await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: reduced ? 'reduce' : 'no-preference' }]);
    if (!first) await page.evaluateOnNewDocument(() => { if (location.protocol !== 'about:') localStorage.setItem('dispatch.met', 'true'); });
    const load = async (to = at) => { await page.goto('about:blank'); await page.goto(url + to, { waitUntil: 'load' }); await page.waitForSelector('.is-ready main > *'); };
    await load();
    await fn({ page, load, $: (f, ...a) => page.evaluate(f, ...a) });
    assert.deepEqual(errors, [], 'console errors');
  } finally { await browser.close(); }
}

const people = JSON.parse(await readFile('public/people.json', 'utf8'));
const FRONTS = { AI: 'ai', Design: 'design', Engineering: 'engineering' };
const inSection = (s) => edition.items.filter((i) => i.section === s || i.also === s);
/** Two earlier editions, for pages that need them. */
const PAST = [2, 1].map((n) => ({ number: n, publishedAt: `2026-12-2${n}T12:00:00.000Z`, items: edition.items.slice(0, 4).map((i, k) => ({ ...i, id: `old${n}${k}`, title: `${i.title} ${n}`, picture: null, more: [] })) }));
/** The page, with other data in place of what the server has. */
const pretend = (page, files) => page.evaluateOnNewDocument((f) => { const get = window.fetch; window.fetch = (u, o) => { const k = Object.keys(f).find((n) => String(u).endsWith(n)); return k ? Promise.resolve(new Response(JSON.stringify(f[k]))) : get(u, o); }; }, files);
const withPicture = edition.items.filter((i) => i.picture), withoutPicture = edition.items.filter((i) => !i.picture);
const shown = () => [...document.querySelectorAll('.story:not(.from-shelf *)')].map((e) => e.dataset.id);
/** Until a change of page has finished: while it runs, the browser finds nothing under the pointer. */
const settled = (page) => page.waitForFunction(() => { const r = document.querySelector('.sections a').getBoundingClientRect(); return document.elementFromPoint(r.left + 8, r.top + 8)?.tagName === 'A'; }, { timeout: 5000 });
/** Seven browsers share the computer, so wait for the thing itself. It fails if it takes over 6 seconds. */
const until = (page, what, f) => page.waitForFunction(f, { timeout: 6000 }).catch(() => { throw new Error(`never happened: ${what}`); });
const count = () => document.querySelector('.count').textContent;

/** Ways the page can be let down. Each answers a request, or null to let it through. 'hang' never answers. */
const news = (answer) => (u) => (u.endsWith('/edition.json') ? answer : null), gone = { status: 404, body: '' };
const BROKEN = {
  'the stories file is missing': { rule: news(gone) },
  'the stories file is cut in half': { rule: news({ contentType: 'application/json', body: '{"number":2,"items":[{"id":' }) },
  'the stories file is empty': { rule: news({ contentType: 'application/json', body: '{"number":2,"items":[]}' }) },
  'the stories file never answers': { rule: news('hang') },
  'every other file is missing': { rule: (u) => (/\/(edition|shelf|people|past)\.json$|\/pictures\/|\.woff2/.test(u) ? gone : null) },
  'what the browser remembered is scrambled': { rule: () => null, scramble: true },
  'the code is missing': { rule: (u) => (/\.js$/.test(u) ? gone : null), plain: true },
  'the code never answers': { rule: (u) => (/assets\/.*\.js$/.test(u) ? 'hang' : null), plain: true },
  'the code and the styles are missing': { rule: (u) => (/\.(js|css)$/.test(u) ? gone : null), plain: true },
  'JavaScript is off': { rule: () => null, off: true, plain: true },
};

const tests = {
  async 'there are always stories, whatever breaks'() {
    const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new' });
    try {
      await Promise.all(Object.entries(BROKEN).map(async ([what, { rule, plain, off, scramble }]) => {
        const page = await (await browser.createBrowserContext()).newPage();
        await page.setViewport({ width: 1440, height: 900 });
        if (off) await page.setJavaScriptEnabled(false);
        if (scramble) await page.evaluateOnNewDocument(() => { if (location.protocol !== 'about:') for (const k of ['met', 'saved', 'read', 'theme', 'paper', 'seen', 'last', 'number']) localStorage.setItem(`dispatch.${k}`, '{"oops'); });
        await page.setRequestInterception(true);
        page.on('request', (r) => { const x = rule(r.url()); if (x !== 'hang') x ? r.respond(x) : r.continue(); });
        await page.goto(URL_, { waitUntil: 'domcontentloaded' }).catch(() => {});
        // Counted the way a person would: words that can be seen.
        const seen = () => page.evaluate(() => { const m = document.querySelector('main'); return getComputedStyle(m).opacity === '1' ? [...m.querySelectorAll('h2, h3')].filter((e) => e.offsetHeight).length : 0; });
        const start = Date.now();
        while (await seen() < edition.items.length && Date.now() - start < 12_000) await wait(150);
        assert(await seen() >= edition.items.length, `${what}: ${await seen()} stories`);
        assert.equal(await page.evaluate(() => !!document.querySelector('.plain')), !!plain, what);
        if (process.env.LOOK) await page.screenshot({ path: `.work/broken-${what.replace(/\W+/g, '-')}.png` });
      }));
    } finally { await browser.close(); }
  },
  async 'when Gemini is busy, the next try carries on where the last one stopped'() {
    const candidates = Array.from({ length: 16 }, (_, i) => ({ id: `b${i}`, source: `Busy ${i}`, section: mix(i), title: `Busy story ${i}`, excerpt: 'What it says', publishedAt: '2026-12-23', person: i < 5 }));
    const written = {}; let left = 0, so = {}, choices = 0, made = null, tries = 0;
    gemini.busy = ({ step, ids }) => {
      if (left <= 0) return null;
      left--;
      if (step === 'pick') { choices++; return { items: candidates.map((c) => ({ id: c.id, about: 'AI', kind: c.person ? 'person' : 'something made', why: 'It is good.', section: c.section, also: 'none', score: 8 })) }; }
      for (const id of ids) written[id] = (written[id] ?? 0) + 1;
      return step === 'page' ? { remove: [] } : { stories: ids.map(pretendStory) };
    };
    await hush(async () => {
      while (!made && tries < 12) {
        left = 2; tries++; // Google answers two questions an hour
        so = JSON.parse(JSON.stringify(so, (k, v) => (k === 'buf' || k === 'crop' ? undefined : v))); // as it comes back from the file
        made = await edit(candidates, 'busy', pretendPage, so).catch(() => null);
      }
    });
    assert(made, 'finished in the end'); assert(tries > 1 && tries <= 4, `${tries} tries`); assert.equal(choices, 1);
    assert.equal(Object.keys(written).length, 16); assert(Object.values(written).every((n) => n === 1), 'nothing is written twice'); assert(made.items.length >= 12 && made.items.every((i) => i.pictures[0].buf));
  },
  async 'an edition takes about ten questions, and comes out with few good pictures too'() {
    const candidates = Array.from({ length: 16 }, (_, i) => ({ id: `f${i}`, source: `Few ${i}`, section: mix(i), title: `Story ${i}`, excerpt: 'What it says', publishedAt: '2026-12-23', person: i < 5 }));
    let asked = 0;
    gemini.few = ({ step, ids }) => { asked++; return step === 'pick' ? { items: candidates.map((c) => ({ id: c.id, about: 'AI', kind: c.person ? 'person' : 'something made', why: 'It is good.', section: c.section, also: 'none', score: 8 })) } : step === 'page' ? { remove: ['f1', 'f2', 'f3', 'f6'] }
      : { stories: ids.map((id) => ({ ...pretendStory(id), pictures: [{ number: 1, kind: id === 'f4' ? 'logo' : 'photo', words: id === 'f5' ? 'whole' : 'none', score: ['f1', 'f2', 'f3', 'f6', 'f7'].includes(id) ? 8 : id === 'f4' ? 10 : 6 }] })) }; };
    const made = await hush(() => edit(candidates, 'few', pretendPage));
    assert(asked <= 10, `${asked} questions`); assert.equal(made.items.length, 15);
    assert.deepEqual(made.items.filter((i) => i.pictures.length).map((i) => i.id).length, 5); // never a logo or an ordinary one, and none are taken off when there are so few
  },
  async 'when the better models have nothing left for the day, the third one finishes the edition'() {
    const candidates = Array.from({ length: 16 }, (_, i) => ({ id: `q${i}`, source: `Quota ${i}`, section: mix(i), title: `Story ${i}`, excerpt: 'What it says', publishedAt: '2026-12-23', person: i < 5 }));
    for (const lasts of [0, 1, 3, 5]) { // questions answered before the limit
      const fresh = await import(`./curate.mjs?${lasts}`); let asked = 0; // it remembers what has run out, so each time a new one
      gemini.quota = ({ model, step, ids }) => {
        if (!model.includes('lite') && asked++ >= lasts) return 'spent';
        return step === 'pick' ? { items: candidates.map((c) => ({ id: c.id, about: 'AI', kind: c.person ? 'person' : 'something made', why: 'It is good.', section: c.section, also: 'none', score: 8 })) } : step === 'page' ? { remove: [] }
          : { stories: ids.map((id, i) => ({ ...pretendStory(id), pictures: [{ number: i + 1, kind: 'photo', words: 'none', score: 9 }] })) }; // numbered in one go
      };
      const made = await hush(() => fresh.edit(candidates, 'quota', pretendPage));
      assert.equal(made.items.length, 15, `${lasts}`); assert(made.items.every((i) => i.pictures.length === 1), 'pictures belong to their own story');
    }
  },
  async 'the last look takes off three pictures at most, and never one that was loved'() {
    const candidates = Array.from({ length: 16 }, (_, i) => ({ id: `l${i}`, source: `Look ${i}`, section: mix(i), title: `Story ${i}`, excerpt: 'What it says', publishedAt: '2026-12-23', person: i < 5 }));
    gemini.look = ({ step, ids }) => step === 'pick' ? { items: candidates.map((c) => ({ id: c.id, about: 'AI', kind: c.person ? 'person' : 'something made', why: 'It is good.', section: c.section, also: 'none', score: 8 })) } : step === 'page' ? { remove: candidates.map((c) => c.id) } : { stories: ids.map((id) => ({ ...pretendStory(id), pictures: [{ number: 1, kind: 'photo', words: 'none', zoomed: false, score: +id.slice(1) < 5 ? 8 : 9 }] })) };
    const made = await hush(() => edit(candidates, 'look', pretendPage));
    assert.deepEqual(made.items.filter((i) => !i.pictures.length).map((i) => +i.id.slice(1) < 5), [true, true, true]);
  },
  async 'when Google says to slow down, the same question is asked again a minute later'() {
    const candidates = Array.from({ length: 16 }, (_, i) => ({ id: `m${i}`, source: `Minute ${i}`, section: mix(i), title: `Story ${i}`, excerpt: 'What it says', publishedAt: '2026-12-23', person: i < 5 }));
    const fresh = await import('./curate.mjs?minute'), asked = {};
    gemini.minute = ({ model, step, ids }) => {
      if (!model.includes('lite')) return 'spent';
      const q = step + ids; asked[q] = (asked[q] ?? 0) + 1;
      if (asked[q] % 3) return 'slow down'; // two of three times
      return step === 'pick' ? { items: candidates.map((c) => ({ id: c.id, about: 'AI', kind: c.person ? 'person' : 'something made', why: 'It is good.', section: c.section, also: 'none', score: 8 })) } : step === 'page' ? { remove: [] } : { stories: ids.map(pretendStory) };
    };
    const made = await hush(() => fresh.edit(candidates, 'minute', pretendPage)); assert.equal(made.items.length, 15);
  },
  async 'a good story loses a bad sentence, and is never thrown away for it'() {
    const source = `Marcin Wichary writes about the gestures of a phone and why they feel fluid. ${'The team built many prototypes over two years and tested every one of them by hand. '.repeat(30)}`;
    const good = ['Marcin Wichary explains how the gestures on a phone follow a finger, and why letting go halfway never feels like a mistake.', 'The people who made them built a lot of prototypes first and tried each one by hand, which took them about two years.', 'Wichary thinks that kind of patience shows, because the whole system feels like one thing even when somebody uses it carelessly.'];
    const s = (more) => ({ title: 'Marcin Wichary on the fluid design of phone gestures', summary: 'Marcin Wichary looks at how phone gestures follow a finger and why they feel fluid. It took a lot of prototypes, and each one was tried by hand.', body: [`${good[0]} ${more}`, `${good[1]} ${good[2]}`] });
    for (const bad of ['He says that he learned a lot from it while he was writing his essay about phones.', 'About 45 people worked on it for a very long time in one large building.', 'It is a powerful idea that people who design software can learn a lot from today.']) {
      assert(faults(s(bad), source).length, bad); const out = mend(s(bad), source); assert(out, bad); assert.deepEqual(faults(out, source), []); assert.equal(out.body.join(' '), good.join(' '));
    }
    assert.equal(mend({ ...s(''), title: 'Why 45 people built phone gestures: the story' }, source), null, 'a wrong title is still turned down');
    assert.equal(mend({ ...s(''), body: ['He was there. He saw it.'] }, source), null, 'and so is one with nothing left');
  },
  async 'pictures: the ones made with care are used, and clickbait never is'() {
    const p = (kind, words, score) => ({ kind, words, score });
    for (const from of ['Figma', 'Simon Willison']) for (const bad of [p('video thumbnail', 'whole', 10), p('video thumbnail', 'none', 10), p('photo', 'cut off', 10), p('title card', 'cut off', 10), p('illustration', 'cut off', 9), p('chart', 'cut off', 9), p('screenshot', 'none', 5), p('logo', 'none', 9), p('portrait', 'none', 6), p('title card', 'whole', 5), p('chart', 'whole', 5)]) assert.equal(worth(bad, from), 0, `${from} ${bad.kind}`);
    assert(worth(p('illustration', 'none', 6), 'Figma') >= 8); assert(worth(p('product', 'none', 6), 'Linear') >= 8); assert(worth(p('title card', 'whole', 7), 'Flora') >= 7);
    assert(worth(p('illustration', 'none', 6), 'Simon Willison') < 7); assert.equal(worth(p('title card', 'whole', 7), 'Nathan Lambert'), 0);
    assert(worth(p('portrait', 'none', 9), 'Figma') >= 8, 'a good portrait is a good picture');
    for (const kind of ['screenshot', 'chart']) assert(worth(p(kind, 'whole', 7), 'Nathan Lambert') >= 7, `a good ${kind}`);
    assert(worth(p('portrait', 'none', 6), 'Linear', true) >= 7, 'someone on a stage, in a video');
  },
  async 'an edition comes out every Tuesday and Friday, and is made the day before'() {
    const { slotOf, nextAfter } = await import('./when.mjs'), day = (t) => t.toISOString().slice(0, 13);
    for (const [now, slot, next] of [['2026-12-28T15:59Z', '2026-12-25T12', '2026-12-29T12'], ['2026-12-28T16:00Z', '2026-12-29T12', '2027-01-01T12'], ['2026-12-30T23:00Z', '2026-12-29T12', '2027-01-01T12'], ['2026-12-31T16:30Z', '2027-01-01T12', '2027-01-05T12']]) {
      const s = slotOf(new Date(now)); assert.equal(day(s), slot, now); assert.equal(day(nextAfter(s)), next, now);
    }
  },
  async 'an edition made ahead waits for its morning, and then opens by itself'() {
    const { before, ...old } = edition, made = (at) => ({ ...edition, number: old.number + 1, publishedAt: new Date(Date.now() + at).toISOString(), items: old.items.map((i) => ({ ...i, id: `n${i.id}`, title: `New ${i.title}` })), before: old });
    for (const [at, is] of [[36e5, false], [-36e5, true]]) await session({ first: false }, async ({ page, load, $ }) => {
      await pretend(page, { '/edition.json': made(at) }); await load();
      assert.equal((await $(shown)).every((id) => id.startsWith('n')), is, is ? 'open by now' : 'too early');
    });
  },
  async 'videos: a few at most, watched first, and a story still comes out when that fails'() {
    const candidates = Array.from({ length: 20 }, (_, i) => ({ id: `v${i}`, source: `Films ${i}`, section: SECTIONS[i % 3], title: `Talk ${i}`, excerpt: i === 1 ? 'Short' : 'What the talk is about. '.repeat(30), url: `https://www.youtube.com/watch?v=${i}`, publishedAt: '2026-12-23', person: i >= 5 && i < 11, ...(i < 5 && { video: true, minutes: 30 }) }));
    for (const works of ['notes', 'closed', 'busy']) {
      let watched = 0, made, tries = 0; const so = { tries: 0 };
      gemini.films = ({ step, ids, task }) => {
        if (/^Go through this video/.test(task)) { watched++; return works === 'notes' ? { notes: 'What was said in the talk. '.repeat(60), minutes: 30 } : works === 'closed' ? 'closed' : null; }
        return step === 'pick' ? { items: candidates.map((c) => ({ id: c.id, about: 'design', kind: c.person ? 'person' : 'something made', why: 'It is good.', section: c.section, also: 'none', score: 8 })) } : step === 'page' ? { remove: [] } : { stories: ids.map(pretendStory) };
      };
      await hush(async () => { while (!made && tries++ < 6) made = await edit(candidates, 'films', pretendPage, so).catch(() => { so.tries++; }); });
      assert.equal(tries, works === 'busy' ? 4 : 1, `${works}: waits a few tries for a busy Google, and never for a closed video`);
      // Without notes, a story needs a good description to be written from.
      assert.equal(made.items.filter((i) => candidates.find((c) => c.id === i.id).video).length, works === 'notes' ? 3 : 2, works); if (works !== 'busy') assert.equal(watched, 3);
      assert(made.items.length >= 12); assert.equal(made.items.find((i) => i.id === 'v0').minutes, 30);
    }
  },
  async 'every source is there for a reason, and nobody is listed twice'() {
    const { SOURCES } = await import('./sources.mjs'); assert(SOURCES.length >= 75);
    const top = SOURCES.filter((s) => s.top); assert(top.length > SOURCES.length * 0.6, 'mostly names everybody knows'); assert(SOURCES.filter((s) => s.section === 'Design' && s.top).length >= 30);
    const at = SOURCES.map((s) => s.video ?? s.url ?? s.feed ?? s.page).filter(Boolean); assert.equal(new Set(at).size, at.length);
    for (const s of SOURCES) { assert(SECTIONS.includes(s.section), s.name); assert(!s.who || s.who.length < 130, `a long line about ${s.name}`); assert(!s.video || /^UC[\w-]{22}$/.test(s.video), s.name); }
  },
  async 'a video brings stills from the film, and never the cover made to be clicked on'() {
    const { readStory } = await import('./pictures.mjs');
    const got = await readStory({ url: 'https://www.youtube.com/watch?v=abcdefghijk', video: true, excerpt: 'A talk.' });
    assert.equal(got.minutes, 31); assert(got.pictures.length >= 1 && got.pictures.every((p) => /maxres[123]\.jpg$/.test(p.src)));
  },
  async 'charts, white sheets, small print and soft or cut pictures never get on the page'() {
    const { crop, measure } = await import('./pictures.mjs');
    const draw = (inner, bg) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1200"><rect width="1800" height="1200" fill="${bg}"/>${inner}</svg>`)).png().toBuffer();
    const print = Array.from({ length: 34 }, (_, y) => `<text x="60" y="${60 + y * 34}" font-size="24" font-family="Arial" fill="#ccc">${'settings and options '.repeat(8)}</text>`).join('');
    const art = await readFile('public/art/monuments-rust-1-1600.webp'), good = { kind: 'photo', words: 'none', zoomed: false, score: 9 };
    const wide = sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="1000"><rect width="2000" height="1000" fill="#222"/><path d="M0 0 2000 900" stroke="#333" stroke-width="3"/><text x="20" y="560" font-size="200" font-family="Arial" textLength="1960" fill="#fff">Brand as Infrastructure</text></svg>')).png().toBuffer();
    const [fine, white, small, tiny, soft, runsOff] = await Promise.all([art, draw('<circle cx="900" cy="600" r="250" fill="#27c"/>', '#fff'), draw(print, '#1a1a1a'), sharp(art).resize(700).png().toBuffer(), sharp(art).resize(260).toBuffer().then((b) => sharp(b).resize(1600).png().toBuffer()), wide].map(async (b) => measure(await b)));
    assert(covers(good, fine, 'Figma'));
    for (const [what, m] of Object.entries({ white, small, tiny, soft, runsOff })) assert(!covers(good, m, 'Figma'), `${what}: ${JSON.stringify(m)}`);
    for (const bad of [{ kind: 'chart' }, { kind: 'screenshot' }, { kind: 'logo' }, { kind: 'video thumbnail' }, { words: 'cut off' }, { kind: 'product', zoomed: true }, { kind: 'title card', score: 7 }]) assert(!covers({ ...good, ...bad }, fine, 'Figma'), JSON.stringify(bad));
    // A drawn title in a wide picture loses its ends when it's cropped. A photograph with a sign in it doesn't need all of the sign.
    const [cropped, padded] = await Promise.all([measure(await sharp(art).resize(1800, 945, { fit: 'cover' }).toBuffer()), measure(await draw('<circle cx="900" cy="600" r="250" fill="#27c"/>', '#cda').then((b) => sharp(b).extract({ left: 0, top: 130, width: 1800, height: 940 }).toBuffer()))]);
    assert(cropped.trim > 0.15 && padded.trim === 0, JSON.stringify([cropped.trim, padded.trim]));
    assert(!covers({ ...good, kind: 'illustration', words: 'whole' }, cropped, 'Figma')); assert(covers({ ...good, kind: 'illustration' }, cropped, 'Figma')); assert(covers({ ...good, words: 'whole' }, cropped, 'Figma'));
    await crop(art);
  },
  async 'a film loses its black bars, and a dark room stays whole'() {
    const { unbar } = await import('./pictures.mjs'), art = await sharp('public/art/monuments-rust-1-1600.webp').resize(1280, 636, { fit: 'cover' }).toBuffer();
    const size = async (b) => { const m = await sharp(await unbar(b)).metadata(); return m.height; };
    assert((await size(await sharp(art).extend({ top: 42, bottom: 42, background: '#000' }).png().toBuffer())) <= 636); assert.equal(await size(art), 636);
    assert.equal(await size(await sharp(art).extend({ top: 84, background: '#000' }).png().toBuffer()), 720);
  },
  async 'the front page: design first, nothing too technical, and it looks good with any number of pictures'() {
    const s = (i, section, more) => ({ id: `p${i}x`, title: `Story ${i} about something`, section, source: `S${i}`, score: 8, appeal: 5 + (i % 4), picture: null, more: [], ...more });
    for (let own = 0; own <= 15; own++) for (const [d, a] of [[7, 5], [10, 3], [4, 7], [2, 8]]) {
      const list = Array.from({ length: 15 }, (_, i) => s(i, i < d ? 'Design' : i < d + a ? 'AI' : 'Engineering', { technical: i >= d && i % 2 === 0, ...((i * 7) % 15 < own && { picture: { path: `pictures/p${i}x`, source: 'x' }, look: { tone: [i * 16, 90, 200 - i * 12], across: 1100 + (i % 5) * 200, kind: 'photo', score: 8 } }) }));
      const page = await compose(list), front = page.filter((x) => x.front !== false), what = `${own} pictures, ${d} design`;
      assert.equal(new Set(page.map((x) => x.id)).size, 15, what); assert(page.every((x) => x.picture), 'a picture for everyone'); assert.equal(new Set(page.map((x) => x.picture.path)).size, 15);
      assert(front.length >= 7 && front.length <= 10, `${front.length} in front, ${what}`); assert(page.slice(front.length).every((x) => x.front === false));
      assert(front.slice(0, 6).filter((x) => x.section === 'Design').length >= Math.min(4, d), `design first, ${what}`);
      if (front.length > 7) assert(front.every((x) => !list.find((y) => y.id === x.id).technical), `nothing technical, ${what}`);
      assert.equal(front[0].section, 'Design', `design leads, ${what}`);
    }
    for (const title of ['METR tests a new benchmark', 'Nvidia chips need nine percent of EUV capacity', 'A proof in quantum topology', 'David Jordan on building a golden library of mathematics in Lean', 'Open models small enough to run on a laptop']) for (const kind of ['person', 'big news']) assert(isDeep(s(1, 'AI', { title, kind: /tests|chips/.test(title) ? 'person' : kind })), title);
    assert.equal(choose(Array.from({ length: 15 }, (_, i) => s(i, i < 8 ? 'Design' : i < 12 ? 'AI' : 'Engineering', { appeal: i < 8 ? 5 : 9 }))).front.filter((x) => x.section !== 'Design').length, 3, 'at most three of the ten are about AI or engineering');
    assert(!isDeep(s(1, 'AI', { title: 'OpenAI releases a new API model', kind: 'big news', technical: true }))); assert(!isDeep(s(1, 'Design', { title: 'A typeface for the Figma API' })));
    assert.equal(arrange(choose([s(1, 'AI'), s(2, 'Design')]).front).length, 2);
  },
  async 'the best story leads, and a weak one with a photo never does'() {
    const s = (i, more) => ({ id: `d${i}x`, title: `Story ${i}`, section: 'Design', source: `S${i}`, score: 8, appeal: 8, top: true, picture: null, more: [], ...more });
    const photo = (i) => ({ picture: { path: `pictures/d${i}x`, source: 'x' }, look: { tone: [90, 90, 90], across: 2000, kind: 'product', score: 10 } });
    // January 1, 2027: the two weakest stories had the only photos, and were first and third.
    const page = await compose([s(1, { score: 9, appeal: 9 }), s(2), s(3), s(4), s(5), s(6, { score: 7, appeal: 7, top: false, ...photo(6) }), s(7, { score: 7, appeal: 7, top: false, ...photo(7) }), s(8, { section: 'AI', score: 10, appeal: 10 })]);
    for (const x of page.slice(0, 3)) assert(!['d6x', 'd7x'].includes(x.id), `${x.id} is too high`);
    assert.equal(page[0].id, 'd1x'); assert(page.every((x) => !('top' in x)));
    assert.equal((await compose([s(1), s(2, photo(2)), s(3)]))[0].id, 'd2x', 'between equals the one with a photo leads');
  },
  async 'pictures of related articles are never used'() {
    const { readStory } = await import('./pictures.mjs');
    assert.deepEqual((await readStory({ url: 'https://article.test/' })).pictures.map((p) => p.src), ['https://picture.test/x']);
    assert(!strayed);
  },
  async 'no blogs: news comes from whoever made it, and every person is known for their work'() {
    const { KNOWN, barred, broken } = await import('./rules.mjs'), { SOURCES } = await import('./sources.mjs'), at = (name) => SOURCES.find((s) => s.name === name);
    const spacex = at('SpaceX Super Intelligence'), emil = at('Emil Kowalski');
    assert(broken({ url: 'https://simonwillison.net/2026/Dec/31/grok-5-river-1/', kind: 'big news' }, spacex)); assert(!broken({ url: 'https://spacexsi.com/news/grok-5', kind: 'big news' }, spacex));
    assert(broken({ url: 'https://emilkowal.ski/x', kind: 'big news' }, emil)); assert(!broken({ url: 'https://emilkowal.ski/x', kind: 'person' }, emil));
    assert(broken({ url: 'https://somebody.substack.com/p/x' }, spacex)); assert(!broken({ url: 'https://pauljun.substack.com/p/x' }, at('Paul Jun'))); assert(broken({ url: 'https://a.test/' }, undefined)); assert(broken({ url: 'https://a.test/' }, { name: 'Somebody', person: true }));
    for (const s of SOURCES) assert(!(s.person && !KNOWN[s.name]) && ![s.url, s.index, s.under].some((u) => /^https/.test(u ?? '') && barred(u)), s.name);
    for (const e of shelf) assert(KNOWN[e.author] && !barred(e.url), `on the shelf: ${e.author}`);
    for (const [name, work] of Object.entries(KNOWN)) assert(work.length > 12, `say what ${name} is known for`);
    if (edition.number > 6) for (const i of edition.items) { const why = broken(i, at(i.source)); assert(!why, `${i.title}: ${why}`); }
  },
  async 'a site without a feed is read whatever way it writes its dates'() {
    const { readIndex } = await import('./feeds.mjs'), was = globalThis.fetch;
    const page = (when) => `<meta property="og:title" content="A title">${when}`, pages = { '/': '<link href="/_next/a.woff2"><link href="/app.css"><a href="/annotating">a</a><a href="/2026/robot/">b</a><a href="/slow-work">c</a><a href="/undated">d</a>', '/annotating': page('<time>16 January, 2026</time>'), '/2026/robot': page('<p>2026-05-30</p>'), '/slow-work': page('<p>Mar 3, 2026</p>'), '/undated': page('') };
    globalThis.fetch = async (u) => new Response(pages[new URL(u).pathname] ?? '', { status: pages[new URL(u).pathname] ? 200 : 404 });
    try { const found = await readIndex({ index: 'https://a.test/' }); assert.deepEqual(found.map((i) => `${i.publishedAt.getFullYear()}-${i.publishedAt.getMonth() + 1}`), ['2026-1', '2026-5', '2026-3']); } finally { globalThis.fetch = was; }
  },
  async 'names are written the way their owners write them'() {
    assert.equal(named('Andrej Karpathy builds hackertube using Opus', { title: 'HackerTube', source: 'Andrej Karpathy' }), 'Andrej Karpathy builds HackerTube using Opus');
    assert.equal(named('Ink and switch presents rain diagrams', { title: 'Keyhive 08', source: 'Ink & Switch' }), 'Ink & Switch presents rain diagrams');
    assert.equal(named('What every designer knows, on hackertube.com', { title: 'HackerTube', source: 'Every' }), 'What every designer knows, on hackertube.com');
  },
  async 'only stories about designing something are called design'() {
    const at = (o, never) => file({ about: 'design', design: 'not about design', section: 'Design', also: 'none', ...o }, never);
    assert.equal(at({}), null, 'the history of a keyboard'); assert.equal(at({ about: 'something else', design: 'how to design better' }), null);
    assert.deepEqual(at({ about: 'software engineering' }), { section: 'Engineering' }); assert.deepEqual(at({ about: 'AI', section: 'AI', also: 'Design' }), { section: 'AI' });
    assert.deepEqual(at({ about: 'AI', design: 'a tool for designing', also: 'AI' }, 'Design'), { section: 'AI' }, 'a source that is never design');
    assert.deepEqual(at({ design: 'how something was designed', also: 'AI' }), { section: 'Design', also: 'AI' });
    assert.equal(at({ about: 'AI', section: 'AI', secondhand: true }), null, 'news has to come from whoever made it');
    const filed = { section: 'Design', also: 'Engineering' };
    assert.deepEqual(refile(filed, { design: false, belongs: 'Engineering' }), { section: 'Engineering' }); assert.equal(refile(filed, { design: false, belongs: 'nowhere' }), null);
    assert.equal(refile(filed, { design: true, belongs: 'Design' }), filed); assert.equal(refile(filed, undefined), filed); assert.equal(refile({ section: 'Design' }, { design: false, belongs: 'Design' }), null);
    assert.deepEqual(refile({ section: 'AI' }, { design: true, belongs: 'Design' }), { section: 'AI' }, 'never puts one into Design');
    // All the way through, with an editor that calls everything design.
    const candidates = Array.from({ length: 16 }, (_, i) => ({ id: `x${i}`, source: `Any ${i}`, top: i < 14, section: 'Design', title: `Story ${i}`, excerpt: 'What it says', publishedAt: '2026-12-23', person: true, ...(i === 5 && { never: 'Design' }) }));
    gemini.loose = ({ step, ids }) => step === 'pick' ? { items: candidates.map((c, i) => ({ id: c.id, about: i === 2 ? 'design' : 'software engineering', design: i === 2 || i === 3 ? 'not about design' : 'how to design better', kind: i === 8 ? 'big news' : 'person', why: 'It is good.', section: i > 9 ? 'AI' : 'Design', also: 'none', score: 8 })) } : step === 'page' ? { remove: [] } : { stories: ids.map((id) => ({ ...pretendStory(id), about: 'software engineering', design: id === 'x4' ? 'not about design' : 'how to design better', secondhand: id === 'x9' })) };
    gemini.desk = { loose: ({ told }) => ({ stories: JSON.parse(told).map(({ id }) => ({ id, why: 'Because.', design: !['x6', 'x7'].includes(id), belongs: id === 'x6' ? 'Engineering' : id === 'x7' ? 'nowhere' : 'Design' })) }) };
    const made = await hush(() => edit(candidates, 'loose', pretendPage)), by = new Map(made.items.map((i) => [i.id, i.section]));
    assert(!by.has('x2') && !by.has('x7'), 'about nothing we print'); assert(!by.has('x8'), 'news told by a person'); assert(!by.has('x9'), 'secondhand, found out after reading'); for (const id of ['x3', 'x4', 'x5', 'x6']) assert.equal(by.get(id), 'Engineering', id);
    assert.equal(by.get('x0'), 'Design'); assert(!by.has('x14'), 'an 8 from somebody nobody knows');
  },
  async 'a story never shows the same picture twice'() {
    const { once, small } = await import('./pictures.mjs');
    const draw = (inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1000"><rect width="1500" height="1000" fill="#27c"/>${inner}</svg>`);
    const face = await sharp(draw('<circle cx="500" cy="450" r="260" fill="#fb3"/><rect x="900" y="300" width="380" height="520" fill="#111"/>')).png().toBuffer();
    const other = await sharp(draw('<path d="M0 1000 700 100 1500 1000z" fill="#eee"/><circle cx="1200" cy="220" r="120" fill="#fb3"/>')).png().toBuffer();
    const smaller = await sharp(face).resize(900).jpeg({ quality: 60 }).toBuffer(), cut = await sharp(face).extract({ left: 0, top: 110, width: 1500, height: 780 }).webp().toBuffer();
    const all = await Promise.all([[smaller, 900], [other, 1500], [face, 1500], [cut, 1200]].map(async ([b, width]) => ({ width, small: await small(b) })));
    assert.deepEqual(once(all), [all[2], all[1]]);
  },
  async 'the editor never guesses whether someone is he or she'() {
    const { faults } = await import('./curate.mjs');
    const s = { title: 'Sam Lee built a small drawing app', summary: 'Sam Lee built a small drawing app and recorded his voice for the tour.', body: ['It runs in a browser.'] };
    const guess = (from) => faults(s, from).some((f) => f.includes('never calls anyone'));
    assert(guess('I built this app and recorded my voice.')); assert(!guess('Sam Lee built this app himself.'));
  },
  async 'art: every story without a picture gets one, and it takes months before one comes back'() {
    const items = (own, d = '') => Array.from({ length: 12 }, (_, i) => ({ id: `s${d}${i}x`, picture: i < own ? { path: `pictures/s${i}x`, source: 'x' } : null }));
    const piece = (s) => PIECES.find((p) => p.name === s.picture.path.slice(4)), part = (list, k) => new Set(list.map((s) => piece(s)[k])).size;
    for (let own = 0; own <= 12; own++) {
      const page = give(items(own)), ours = page.filter((s) => isArt(s.picture));
      assert.equal(ours.length, 12 - own); assert(page.slice(0, own).every((s) => !isArt(s.picture))); assert.equal(new Set(ours.map((s) => s.picture.path)).size, ours.length);
      if (own >= 5) { assert.equal(part(ours, 'color'), ours.length, 'no color twice'); assert(part(ours, 'family') >= Math.min(5, ours.length), 'no style twice'); }
    }
    let used = []; const all = [];
    for (let d = 0; d < 18; d++) { const today = give(items(5, d), used).filter((s) => isArt(s.picture)).map((s) => s.picture.path.slice(4)); all.push(...today); used = [...today, ...used]; }
    assert(PIECES.length >= 130); assert(new Set(all).size >= all.length * 0.9, `${new Set(all).size} of ${all.length}`);
    for (const p of PIECES) for (const w of [800, 1600]) await access(`public/art/${p.name}-${w}.webp`);
  },
  async 'half an edition is never published'() {
    for (const bad of [null, {}, { items: [] }, { ...edition, items: edition.items.slice(0, 5) }, { ...edition, items: edition.items.map((i, n) => (n ? i : { ...i, body: [] })) }]) assert(!whole(bad));
    assert(whole(edition));
    await assert.rejects(withCopy('<main></main>', 'no such folder'), /stays up/);
  },
  async 'edition is complete'() {
    assert(edition.items.length >= 6);
    for (const i of edition.items) {
      assert(i.title && i.summary && i.body?.length && /^https?:/.test(i.url), i.id);
      assert(i.title.length <= 75, `long headline: ${i.title}`);
      assert(SECTIONS.includes(i.section) && (!i.also || (SECTIONS.includes(i.also) && i.also !== i.section)), `section of ${i.title}`);
    }
  },
  async 'every story is about AI, design or software, and the shelf is in order'() {
    for (const about of ['AI', 'design', 'software engineering']) assert(onTopic(about));
    for (const about of ['something else', 'bicycles', undefined]) assert(!onTopic(about));
    assert.equal(new Set(shelf.map((e) => e.id)).size, shelf.length);
    for (const e of shelf) assert(GROUPS.includes(e.group) && e.title && e.author && e.summary.length < 200 && /^https?:/.test(e.url), e.title);
    for (const e of shelf) assert(onSubject(e), `not about AI, design or software: ${e.title}`);
    // Essays that were turned down, or that have nothing to do with the subject, stay off.
    const no = JSON.parse(await readFile('data/shelf-suggestions.json', 'utf8')).filter((e) => e.no);
    assert(no.length >= 3 && no.every((e) => !shelf.some((s) => s.id === e.id || s.url === e.url)), 'an essay that was taken off is back');
    assert.deepEqual(await suggest([...no, { id: 'watch', title: 'Mechanical Watch', summary: 'How a watch works, from the spring to the hands.' }]), []);
    assert(shelf.some((e) => e.id === edition.shelf), 'the essay for this edition');
    assert.deepEqual([...new Set(shelf.map((e) => e.author))].sort(), people.map((p) => p.name).sort(), 'everyone on the shelf has a line about them');
  },
  async 'the editor keeps to what an edition is made of, even when Gemini gets it wrong'() {
    // A pretend Gemini that makes mistakes first: off the subject, small news, no people, a made-up story.
    const candidates = Array.from({ length: 30 }, (_, i) => ({ id: `c${i}`, source: `Source ${i}`, section: SECTIONS[i % 3], title: `Story number ${i} about something`, excerpt: 'What it says', publishedAt: '2026-12-23', person: i % 3 === 0, ...(i === 7 && { points: 1200 }) }));
    const one = (i, more) => ({ id: `c${i}`, about: 'AI', kind: i % 3 ? 'big news' : 'person', why: 'It is good.', section: SECTIONS[i % 3], also: 'none', score: 8, ...more });
    const wrong = [one(1), one(2, { about: 'something else' }), one(4, { kind: 'small news' }), one(5, { score: 3 }), one(1), one(99)];
    const right = [7, 0, 3, 6, 9, 12, 1, 2, 4, 5, 8, 10, 11, 13, 14, 16].map((i) => one(i, { also: i === 7 ? 'AI' : 'Design' }));
    const asked = [];
    gemini.wrong = ({ step, task, ids }) => { asked.push(task); return step === 'pick' ? { items: /problems/.test(task) ? right : wrong } : step === 'page' ? { remove: [] } : { stories: ids.map(pretendStory) }; };
    const made = await hush(() => edit(candidates, 'wrong', pretendPage));
    assert.match(asked[1], /people writing under their own name/); assert.match(asked[1], /talked about everywhere/); assert.match(asked[1], /Only 1 can be used/);
    assert.equal(made.items.length, 15); assert(made.items.some((i) => i.id === 'c7')); assert(!made.items.some((i) => i.id === 'c99'));
    assert(made.items.every((i) => i.also !== i.section && i.also !== 'none'));
    assert(made.items.filter((i) => candidates.find((c) => c.id === i.id).person).length >= 4);
    assert.deepEqual(gaps(right, candidates), []);
  },
  async 'every story has an address with a preview, and the feed can be read'() {
    const made = await pages();
    for (const s of edition.items) {
      const html = await made.get(`s/${s.id}.html`)();
      assert(html.includes('og:title') && html.includes(`../#${s.id}`)); assert.equal(made.has(`s/${s.id}.jpg`), !!s.picture);
      const at = await fetch(`${URL_}s/${s.id}.html`); assert.equal(at.status, 200);
    }
    const feed = await (await fetch(`${URL_}feed.xml`)).text();
    assert.match(feed, /<entry>/); assert(!/&(?!amp;|lt;|gt;|quot;)/.test(feed));
    await session({ at: `s/${withPicture[0].id}.html` }, async ({ $ }) => assert.equal(await $(() => document.querySelector('.reader h1').textContent), withPicture[0].title));
  },
  async 'the last page is dark down to the last row of pixels'() {
    // The page is rarely a whole number of pixels high, and the light paper used to show in what was left over.
    await Promise.all([[1546, 1381], [1440, 901], [390, 845]].map(([w, h]) => session({ w, h }, async ({ page, $ }) => {
      await $(() => scrollTo(0, document.body.scrollHeight)); await until(page, 'the end', () => document.documentElement.classList.contains('is-at-end'));
      const { data, info } = await sharp(await page.screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      for (const x of [2, info.width >> 1]) assert(data[((info.height - 1) * info.width + x) * 3] < 80, `a light row at ${w} by ${h}`);
    })));
  },
  'every story shows once, and each section has its own page, paper and address': () => session({}, async ({ page, $ }) => {
    assert.deepEqual((await $(shown)).sort(), edition.items.map((i) => i.id).sort());
    const papers = new Set([await $(() => getComputedStyle(document.querySelector('.sheet')).backgroundColor)]);
    for (const [s, slug] of Object.entries(FRONTS)) {
      const want = inSection(s);
      if (!want.length) continue;
      await page.click(`[data-section="${s}"]`);
      assert.deepEqual((await $(shown)).sort(), want.map((i) => i.id).sort(), s);
      assert(page.url().endsWith(`#${slug}`));
      papers.add(await $(() => getComputedStyle(document.querySelector('.sheet')).backgroundColor));
    }
    assert.equal(papers.size, 4);
    await page.click('[data-section="All"]');
    assert.equal((await $(shown)).length, edition.items.length); assert(!page.url().includes('#'));
  }),
  'technical stories are only headlines on the front page, and the date of the next edition is at the top': () => session({ first: false }, async ({ page, load, $ }) => {
    const inside = edition.items.slice(-3).map((i) => i.id), next = new Date(Date.now() + 3 * 864e5), says = next.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    await pretend(page, { '/edition.json': { ...edition, nextAt: next.toISOString(), items: edition.items.map((i) => ({ ...i, picture: i.picture ?? { path: 'art/monuments-rust-1' }, ...(inside.includes(i.id) && { front: false }) })) } });
    for (const w of [1440, 1100, 820, 390, 375, 320]) {
      await page.setViewport({ width: w, height: 900 }); await load();
      assert.deepEqual((await $(shown)).slice(-3).sort(), [...inside].sort());
      assert.equal(await $((ids) => ids.filter((id) => document.querySelector(`[data-id="${id}"] .picture`)).length, inside), 0);
      const seen = await $(() => [...document.querySelectorAll('.coming')].filter((e) => e.offsetParent).map((e) => [e.textContent, e.getBoundingClientRect().right]));
      assert.equal(seen.length, 1, `${w}`); assert(seen[0][0].startsWith('Next edition') && seen[0][0].endsWith(says), seen[0][0]);
      // The longest date there is.
      const over = await $(() => { for (const e of document.querySelectorAll('.coming')) { const day = e.querySelector('.weekday'); if (day) { day.textContent = 'Wednesday, '; e.lastChild.textContent = 'September 30'; } else e.textContent = 'Next edition Wednesday, September 30'; } return document.documentElement.scrollWidth - innerWidth; });
      assert(over <= 0, `${w}: too wide by ${over}`);
      seen[0][1] = await $(() => [...document.querySelectorAll('.coming')].find((e) => e.offsetParent).getBoundingClientRect().right);
      const beside = await $(() => Math.min(...[...document.querySelectorAll('.sections a, #open-saved')].filter((e) => Math.abs(e.getBoundingClientRect().top - document.querySelector('.date').getBoundingClientRect().top) < 24 && document.querySelector('.date').offsetParent).map((e) => e.getBoundingClientRect().left), innerWidth));
      assert(seen[0][1] <= beside - 12, `the date runs into something at ${w}`);
    }
    await $((s) => document.querySelector(`[data-section="${s}"]`)?.click(), edition.items.at(-1).section); await wait(120);
    assert(await $((id) => !!document.querySelector(`[data-id="${id}"] .picture`), edition.items.at(-1).id), 'with its picture on the page of its section');
  }),
  'shelf: every essay, on white, opening where it was published, and saved like a story': () => session({}, async ({ page, load, $ }) => {
    const one = shelf.find((e) => e.id === edition.shelf), front = await $(() => { const a = document.querySelector('.from-shelf h2 a'); return [a.href, a.target, a.textContent]; });
    assert.deepEqual(front, [new URL(one.url).href, '_blank', one.title]);
    await page.click('.from-shelf header a'); assert(page.url().endsWith('#shelf'));
    assert.equal(await $(() => document.documentElement.dataset.paper), 'newsprint');
    assert.deepEqual(await $(() => [...document.querySelectorAll('.story h2 a')].map((a) => a.href)), GROUPS.flatMap((g) => shelf.filter((e) => e.group === g)).map((e) => new URL(e.url).href));
    await page.keyboard.press('j'); await page.keyboard.press('s'); assert.equal(await $(count), '1');
    await load(); await page.click('#open-saved'); await wait(80);
    assert.deepEqual(await $(() => { const a = document.querySelector('.is-kept a'); return [a.href, a.target]; }), [new URL(shelf[0].url).href, '_blank']);
  }),
  'reading: opens inside, links to the original, Back returns to the same spot': () => session({}, async ({ page, $ }) => {
    const id = withPicture[5].id;
    await $((i) => document.querySelector(`[data-id="${i}"]`).scrollIntoView({ block: 'center' }), id);
    const y = await $(() => scrollY);
    await page.click(`[data-id="${id}"] h2 a`);
    assert.equal(await $(() => document.querySelector('.reader').dataset.id), id);
    assert.equal(await $(() => scrollY), 0);
    const to = await $(() => { const a = document.querySelector('.reader .solid-btn'); return [a.href, a.target]; });
    assert.deepEqual(to, [new URL(withPicture[5].url).href, '_blank']);
    assert.equal(await $(() => document.querySelectorAll('.body > p').length > 1), true);
    await page.goBack();
    assert(Math.abs((await $(() => scrollY)) - y) < 2, 'scroll position');
    assert(await $((i) => document.querySelector(`[data-id="${i}"]`).classList.contains('is-read'), id));
    // All the way through with Next, and home from the last one.
    await page.click('[data-id] h2 a');
    for (let i = 1; i < edition.items.length; i++) await $(() => document.querySelector('.next a').click()) ?? await wait(20);
    await wait(60);
    assert.equal(await $(() => document.querySelector('.reader').dataset.id), [...withPicture, ...withoutPicture].at(-1).id);
    await $(() => document.querySelector('.next a').click()); await wait(40);
    assert.equal((await $(shown)).length, edition.items.length);
  }),
  'a link straight to a story works, and an unknown one shows the front page': () => session({ at: `#${withPicture[2].id}` }, async ({ load, $ }) => {
    assert.equal(await $(() => document.querySelector('.reader h1').textContent), withPicture[2].title);
    await load('#nothing-here'); assert.equal((await $(shown)).length, edition.items.length);
  }),
  'keyboard: J, K, S, O, Esc, ?': () => session({}, async ({ page, $ }) => {
    const here = () => $(() => document.querySelector('.is-here')?.dataset.id), open = () => $(() => document.querySelector('.reader')?.dataset.id);
    const order = await $(shown);
    await page.keyboard.press('j'); assert.equal(await here(), order[0]);
    await page.keyboard.press('j'); await page.keyboard.press('j'); assert.equal(await here(), order[2]);
    await page.keyboard.press('k'); assert.equal(await here(), order[1]);
    await page.keyboard.press('s'); assert.equal(await $(count), '1');
    await page.keyboard.press('o'); await wait(60); assert.equal(await open(), order[1]);
    await page.keyboard.press('j'); await wait(60); assert.equal(await open(), order[2]);
    await page.keyboard.press('s'); assert.equal(await $(count), '2');
    await page.keyboard.press('k'); await wait(60); assert.equal(await open(), order[1]);
    await page.keyboard.press('Escape'); await wait(60); assert.equal(await open(), undefined);
    await page.keyboard.press('Escape');
    await page.keyboard.type('?'); await wait(60);
    assert(await $(() => document.querySelector('#panel').open));
    await page.keyboard.press('Escape'); await wait(60);
    assert(!(await $(() => document.querySelector('#panel').open)));
  }),
  'saved: dated, survives a reload, copies, can be undone': () => session({}, async ({ page, load, $ }) => {
    await $(() => document.querySelectorAll('.save')[0].click());
    await $(() => document.querySelectorAll('.save')[3].click());
    await load();
    assert.equal(await $(count), '2');
    assert.equal(await $(() => document.querySelectorAll('.story.is-saved').length), 2);
    await $(() => { navigator.clipboard.writeText = async (t) => { window.__copied = t; }; }); // never the real clipboard
    await page.click('#open-saved'); await wait(80);
    const today = new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    assert((await $(() => document.querySelector('.is-kept .source').textContent)).endsWith(`saved ${today}`));
    assert(page.url().endsWith('#saved')); assert.equal(await $(() => document.documentElement.dataset.paper), 'newsprint');
    await page.click('.keep-note .solid-btn'); await wait(80);
    const md = await $(() => window.__copied);
    assert.equal(md.split('\n').length, 2); assert.match(md, /^- \[.+\]\(https?:.+\) \(.+\)$/m);
    // Taking one off leaves it there until you go, so a slip can be put right.
    await page.click('.is-kept .save'); assert.equal(await $(count), '1'); assert.equal((await $(shown)).length, 2);
    await page.click('.is-kept .save'); assert.equal(await $(count), '2');
    await page.click('.is-kept .save'); await page.click('[data-section="AI"]'); await page.click('#open-saved'); assert.equal((await $(shown)).length, 1);
    await page.click('.is-kept h2 a'); assert.match(await $(() => document.querySelector('.back').textContent), /Saved/); await page.click('.back'); assert(page.url().endsWith('#saved'));
    await page.click('.is-kept .save'); await page.click('[data-section="All"]'); await page.click('#open-saved'); assert.match(await $(() => document.querySelector('main').textContent), /Nothing here yet/);
  }),
  'saved: a thousand stories open fast, by month, and can be searched': () => session({}, async ({ page, load, $ }) => {
    await $((items) => localStorage.setItem('dispatch.saved', JSON.stringify(Array.from({ length: 1000 }, (_, i) => ({ ...items[i % items.length], id: `s${i}`, base: document.baseURI, savedAt: new Date(Date.now() - i * 6 * 36e5).toISOString() })))), edition.items);
    await load();
    const ms = await $(() => { const t = performance.now(); document.querySelector('#open-saved').click(); return new Promise((r) => setTimeout(() => { document.body.offsetHeight; r(performance.now() - t); }, 0)); });
    await until(page, 'the list', () => document.querySelectorAll('.is-kept').length === 1000);
    assert(ms < 1500, `took ${Math.round(ms)} ms`);
    assert((await $(() => document.querySelectorAll('.briefs > h2').length)) >= 8, 'months');
    const seen = () => $(() => [...document.querySelectorAll('.is-kept')].filter((e) => e.offsetParent).length), word = withPicture[0].source.toLowerCase();
    const want = edition.items.map((s, i) => (`${s.title} ${s.source} ${s.summary}`.toLowerCase().includes(word) ? Array.from({ length: 1000 }, (_, k) => k).filter((k) => k % edition.items.length === i).length : 0)).reduce((a, b) => a + b);
    await page.type('.find', word); assert.equal(await seen(), want);
    await page.type('.find', ' zzz'); assert.equal(await seen(), 0); assert.match(await $(() => document.querySelector('.finder .standfirst').textContent), /Nothing you saved mentions/);
    assert.equal(await $(() => !!document.querySelector('.is-here')), false, 'typing is not a shortcut');
  }),
  'the name in the corner goes to the front page from everywhere, and nothing shows through the bar': () => session({}, async ({ page, load, $ }) => {
    for (const at of ['#ai', '#shelf', '#saved', `#${withPicture[1].id}`]) for (const y of [0, 300]) {
      await load(at); await $((n) => scrollTo(0, n), y);
      const alpha = await $(() => { const c = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); c.fillStyle = getComputedStyle(document.querySelector('.bar')).backgroundColor; c.fillRect(0, 0, 1, 1); return c.getImageData(0, 0, 1, 1).data[3]; });
      assert.equal(alpha, 255, 'the bar is see-through');
      const [x, top] = await $(() => { const r = document.querySelector('.name').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      await page.mouse.click(x, top);
      await until(page, `home from ${at}`, () => document.documentElement.dataset.view === 'front' && !location.hash);
    }
  }),
  'saved: still opens, with its picture, after its edition and the site’s copy are gone': () => session({ reduced: false }, async ({ page, load, $ }) => {
    const s = withPicture[1];
    await $(() => navigator.serviceWorker.ready); await load();
    await $((id) => document.querySelector(`[data-save="${id}"]`).click(), s.id); await wait(500);
    await $(async (id) => {
      const news = await caches.open('dispatch-news');
      for (const k of await news.keys()) if (k.url.includes(id)) await news.delete(k);
      const url = new URL('edition.json', document.baseURI).href, e = await (await fetch(url)).json();
      e.items = e.items.filter((i) => i.id !== id);
      localStorage.setItem('test.edition', JSON.stringify(e));
    }, s.id);
    await page.evaluateOnNewDocument(() => { if (location.protocol === 'about:') return; const real = window.fetch, t = localStorage.getItem('test.edition'); if (t) window.fetch = (u, o) => (String(u).includes('edition.json') ? Promise.resolve(new Response(t)) : real(u, o)); });
    await load();
    assert(!(await $(shown)).includes(s.id));
    await page.click('#open-saved'); await wait(800); await settled(page); await page.click('.is-kept h2 a'); await wait(400); await settled(page);
    assert.equal(await $(() => document.querySelector('.reader h1').textContent), s.title);
    assert(await $(async () => { const i = document.querySelector('.reader img'); await i.decode(); return (await (await caches.open('dispatch-saved')).keys()).some((k) => i.currentSrc === k.url); }), 'picture kept');
    await page.click('.reader .save'); await wait(300);
    assert.equal(await $(async () => (await (await caches.open('dispatch-saved')).keys()).length), 0, 'drawer emptied');
  }),
  'letter: opens once, unfolds, leaves, and never comes back': () => session({ first: true, reduced: false }, async ({ page, load, $ }) => {
    await until(page, 'the letter unfolds', () => { const f = [...document.querySelectorAll('.fold')]; return f.length === 3 && f.every((e) => ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(e).transform)); });
    await page.click('.low .solid-btn');
    await until(page, 'the letter leaves', () => !document.querySelector('#letter').open);
    await load(); await wait(700);
    assert(!(await $(() => document.querySelector('#letter').open)));
  }),
  'panels, pages and stories change with motion on': () => session({ reduced: false }, async ({ page, $ }) => {
    await page.click('#help');
    await until(page, 'the panel arrives at the edge', () => Math.abs(innerWidth - document.querySelector('#panel').getBoundingClientRect().right) < 0.5);
    await page.mouse.click(200, 400);
    await until(page, 'the panel goes away', () => getComputedStyle(document.querySelector('#panel')).display === 'none');
    for (const f of ['[data-section="Design"]', '.story h2 a', '.back', '[data-section="All"]']) { await page.click(f); await wait(200); await settled(page); }
    assert.equal((await $(shown)).length, edition.items.length);
    // The name fades into the corner once the large one has scrolled away.
    await $(() => scrollTo(0, 0));
    await until(page, 'the date in the corner', () => ['.name', '.date'].map((s) => getComputedStyle(document.querySelector(s)).opacity).join() === '0,1');
    await $(() => scrollTo(0, 900));
    await until(page, 'the name in the corner', () => ['.name', '.date'].map((s) => getComputedStyle(document.querySelector(s)).opacity).join() === '1,0');
  }),
  'a click made while the page is still moving lands, and a story keeps the paper it was opened from': () => session({ reduced: false }, async ({ page, $ }) => {
    const to = await $(() => { const r = document.querySelector('[data-section="Engineering"]').getBoundingClientRect(); return [r.left + 8, r.top + 8]; });
    await page.click('[data-section="Design"]'); await wait(200); await page.mouse.click(...to); await wait(200); await settled(page);
    assert(page.url().endsWith('#engineering'));
    const paper = () => $(() => document.documentElement.dataset.paper);
    assert.equal(await paper(), 'olive');
    await page.click('.story h2 a'); await wait(200); await settled(page); assert.equal(await paper(), 'olive');
    await page.click('[data-section="All"]'); await wait(200); await settled(page); assert.equal(await paper(), 'stone');
    await page.click('.story h2 a'); await wait(200); await settled(page); assert.equal(await paper(), 'stone');
  }),
  'theme: follows the system, then remembers a choice': () => session({ dark: true }, async ({ page, load, $ }) => {
    const theme = () => $(() => document.documentElement.dataset.theme);
    assert.equal(await theme(), 'dark');
    await page.click('#theme'); await page.click('.lights button'); assert.equal(await theme(), 'light');
    await load(); assert.equal(await theme(), 'light');
  }),
  'paper: one color for everything, remembered, every choice readable, Esc only closes the sheet': () => session({ at: '#design' }, async ({ page, load, $ }) => {
    const paper = () => $(() => document.documentElement.dataset.paper), open = () => $(() => document.querySelector('#look').matches(':popover-open'));
    await page.click('#theme'); await wait(60); assert(await open());
    for (const light of [0, 1]) {
      await $((n) => document.querySelectorAll('.lights button')[n].click(), light);
      for (let i = 0; i < 7; i++) {
        await $((n) => document.querySelectorAll('#look [role=radio]')[n].click(), i);
        const low = await $(() => {
          const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
          const lum = (c) => { cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const v = [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
          const of = (s, p) => lum(getComputedStyle(document.querySelector(s))[p]), ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          return Math.min(ratio(of('.words > p', 'color'), of('.sheet', 'backgroundColor')), ratio(of('#look [aria-checked=false]', 'color'), of('#look', 'backgroundColor')));
        });
        assert(low >= 4.5, `choice ${i} contrast ${low.toFixed(2)}`);
      }
    }
    assert.equal(await paper(), 'newsprint');
    await page.keyboard.press('Escape'); await wait(60); assert(!(await open()));
    await load(''); assert.equal(await paper(), 'newsprint');
    await load('#ai'); assert.equal(await paper(), 'newsprint');
    await page.click('#theme'); await $(() => document.querySelector('#look [role=radio]').click()); assert.equal(await paper(), 'steel');
    await $(() => document.querySelector('#look').hidePopover());
    await page.click('.story h2 a'); await page.click('#theme'); await wait(60); await page.keyboard.press('Escape'); await wait(60);
    assert(await $(() => !!document.querySelector('.reader')), 'Esc closed the story too');
  }),
  async 'the bar never moves: not on a short page, and not when the help opens'() {
    // With a scrollbar, the way most of Windows shows a page.
    await Promise.all([[1546, 1381], [820, 1180]].map(([w, h]) => session({ w, h, scrollbar: true, reduced: false }, async ({ page, load, $ }) => {
      const at = () => $(() => ['.name', '.sections', '#theme circle'].map((q) => document.querySelector(q).getBoundingClientRect().left));
      const front = await at();
      assert(await $(() => Math.abs(document.querySelector('#theme circle').getBoundingClientRect().right - document.querySelector('.bar .wrap').getBoundingClientRect().right) < 1.5), 'the round icon ends where the page does');
      const short = [...edition.items].sort((a, b) => a.body.join('').length - b.body.join('').length)[0]; // most editions have a picture for every story
      await load(`#${short.id}`); assert.deepEqual(await at(), front, 'a short story');
      await page.click('#help'); await wait(100); assert.deepEqual(await at(), front, 'the help opening');
      await wait(900); await page.keyboard.press('Escape'); await wait(600); assert.deepEqual(await at(), front, 'the help closed');
    })));
  },
  'the button in a story stays on one line, inside its column, at every width': () => session({ at: `#${withPicture[0].id}` }, async ({ page, $ }) => {
    for (let w = 320; w <= 1900; w += 20) {
      await page.setViewport({ width: w, height: 900 });
      const bad = await $(() => { const a = document.querySelector('.reader .actions'), b = a.querySelector('.solid-btn'), box = a.getBoundingClientRect(); return [b.scrollWidth > b.clientWidth && 'too wide for itself', b.offsetHeight > 50 && 'two lines', [...a.children].some((c) => c.getBoundingClientRect().right > box.right + 1) && 'sticks out', a.scrollWidth > a.clientWidth + 1 && 'overflows'].filter(Boolean); });
      assert.deepEqual(bad, [], `at ${w} wide`);
    }
  }),
  'columns: everything sits on the same edges': () => session({ w: 1440 }, async ({ page, $ }) => {
    const look = () => $(() => {
      const col = [112, 528, 944, 736], bad = [], shift = (document.documentElement.clientWidth - 1440) / 2;
      for (const e of document.querySelectorAll('.picture, .story h2, .name, .date, .masthead p, .sections, .back, .display, .standfirst, .body p, .next h2')) {
        if (e.closest('.name') && document.documentElement.dataset.view === 'front') continue;
        const l = e.getBoundingClientRect().left + (e.matches('.back') ? 8 : 0); if (!col.some((c) => Math.abs(l - c - shift) < 0.6)) bad.push([e.className || e.tagName, l]);
      }
      for (const row of document.querySelectorAll('.row')) for (const sel of ['.picture', 'h2']) {
        const tops = [...row.querySelectorAll(sel)].map((c) => Math.round(c.getBoundingClientRect().top)); if (new Set(tops).size > 1) bad.push([sel, tops]);
      }
      return bad;
    });
    assert.deepEqual(await look(), []);
    await page.click('[data-section="Shelf"]'); assert.deepEqual(await look(), []); await page.goBack();
    await page.click('.story h2 a'); assert.deepEqual(await look(), []);
  }),
  async 'works offline after one visit'() {
    // Its own server, stopped halfway, so nothing can answer.
    const own = await preview({ preview: { port: 5198 }, logLevel: 'silent' });
    await session({ url: own.resolvedUrls.local[0] }, async ({ page, load, $ }) => {
      await $(() => navigator.serviceWorker.ready); await load(); await wait(900);
      await own.close();
      await page.reload({ waitUntil: 'load' }); await page.waitForSelector('.is-ready .story', { timeout: 8000 });
      assert.equal((await $(shown)).length, edition.items.length);
      assert(await $(async () => { const i = document.querySelector('.is-lead img'); await i.decode().catch(() => {}); return i.naturalWidth > 0; }), 'lead picture offline');
      await page.click('.story h2 a'); assert(await $(() => !!document.querySelector('.reader')));
      await page.click('[data-section="Shelf"]'); assert.equal((await $(shown)).length, shelf.length, 'shelf offline');
    }).catch((e) => { if (!/console errors/.test(e.message)) throw e; }); // the failed request is expected
  },
  ...Object.fromEntries([[320, 640], [390, 844], [820, 1180], [1024, 768], [1440, 900], [2048, 1100]].flatMap(([w, h]) => [false, true].map((dark) => [
    `fits ${w} wide, ${dark ? 'dark' : 'light'}: every paper and a story, no overflow, readable, easy to tap`, () => session({ w, h, dark }, async ({ load, $ }) => {
      for (const at of ['', '#ai', '#design', '#engineering', '#shelf', '#people', '#saved', `#${withPicture[2].id}`, `#${withoutPicture[0]?.id ?? ''}`]) {
        await load(at);
        const out = await $(() => {
          const bad = [], de = document.documentElement;
          if (de.scrollWidth > de.clientWidth) bad.push(`overflows by ${de.scrollWidth - de.clientWidth}`);
          // Colors are written in OKLCH, so let the browser turn them into plain ones.
          const cx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true });
          const lum = (c) => { cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const v = [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3).map((n) => { n /= 255; return n <= 0.03928 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
          const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
          const paper = getComputedStyle(document.querySelector('.sheet')).backgroundColor, under = getComputedStyle(document.querySelector('.end')).backgroundColor;
          document.querySelector('.save')?.click();
          for (const [sel, bg] of [['.words > p', paper], ['.source', paper], ['.sections a', paper], ['h2 a', paper], ['.count', paper], ['.standfirst', paper], ['.body p', paper], ['.colophon p', under], ['.goodbye span:last-child', under], ['.find', paper], ['.person > p', paper], ['.person li .source', paper]]) {
            const e = document.querySelector(sel); if (!e) continue; const r = ratio(getComputedStyle(e).color, bg); if (r < 4.5) bad.push(`${sel} contrast ${r.toFixed(2)}`);
          }
          const solid = document.querySelector('.solid-btn'); if (solid?.firstElementChild.offsetHeight > 40) bad.push('the button breaks onto two lines'); if (solid && ratio(getComputedStyle(solid).color, getComputedStyle(solid).backgroundColor) < 4.5) bad.push('solid button contrast');
          document.querySelector('.save')?.click();
          for (const b of document.querySelectorAll('button, .text-btn, .solid-btn')) { const r = b.getBoundingClientRect(), p = b.matches('.text-btn') ? 24 : 0; if (r.width && r.height + p < 40) bad.push(`small target ${b.textContent}`); }
          for (const e of document.querySelectorAll('h1, h2, p')) if (e.scrollWidth > e.clientWidth + 2 && !e.matches('.plate')) bad.push(`text too wide: ${e.textContent.slice(0, 40)}`);
          return bad;
        });
        assert.deepEqual(out, [], at || 'front page');
      }
    })]))),
};

let failed = 0;
const say = console.log; // one test turns console.log off for a moment
const only = process.argv[2]; // npm run check -- offline
const queue = Object.entries(tests).filter(([n]) => !only || n.includes(only));
await Promise.all(Array.from({ length: 7 }, async () => {
  while (queue.length) {
    const [name, run] = queue.shift();
    const at = Date.now();
    try { await run(); say(`ok    ${name}${process.env.TIMES ? `  ${Date.now() - at} ms` : ''}`); } catch (e) { failed++; say(`FAIL  ${name}\n      ${e.message.split('\n').slice(0, 14).join('\n      ')}`); }
  }
}));
await server.close();
console.log(failed ? `${failed} failed` : 'All good');
process.exit(failed ? 1 : 0);
