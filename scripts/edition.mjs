// Makes an edition: read, shortlist, edit, find pictures, write public/edition.json.
//   npm run edition                      needs GEMINI_API_KEY
//   npm run edition -- --collect         only reads the sources and remembers what's new
//   npm run edition -- --shortlist       stops after the shortlist and saves it in .work/
//   npm run edition -- --edit file.json  uses choices made by hand from that shortlist
import { appendFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { readAll } from './feeds.mjs';
import { SOURCES } from './sources.mjs';
import { idOf, pool } from './lib.mjs';
import { broken } from './rules.mjs';
import { crop, keepShot, load, picturesOf, prune, readStory, store } from './pictures.mjs';
import { isArt } from './art.mjs';
import { compose } from './page.mjs';
import { asked as questions, edit } from './curate.mjs';
import { fromShelf, suggest } from './shelf.mjs';
import { nextAfter, slotOf } from './when.mjs';

/** Designers write about all kinds of things. What says it's about designing is read first. */
const CRAFT = /\b(design\w*|redesign\w*|rebrand\w*|brand\w*|interfaces?|UI|UX|craft\w*|typefaces?|typography|fonts?|logos?|icons?|identity|animations?|motion|prototyp\w+|pixels?|visual|colou?rs?|layouts?|taste|details?|gestures?|figma)\b/i;
const ROOM = { Design: 46, AI: 20, Engineering: 14 }; // places on the shortlist
const PAST = 36; // earlier editions that can still be read, about four months of them

const args = process.argv.slice(2);
const json = async (p, or) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return or; } };
const now = new Date();
await mkdir('.work', { recursive: true });

const PEOPLE = new Map((await json('public/people.json', [])).map((p) => [p.name, p.about]));
/** A line on who someone is, for readers who have never heard of them. */
const whoIs = (c) => SOURCES.find((s) => s.name === c.source && s.who)?.who ?? (c.person ? PEOPLE.get(c.source) : undefined);

/**
 * Everything the sources had since the last edition. Some of them only answer now and then, and most write between
 * Tuesday and Friday, so each try adds what it finds, and nothing is forgotten until it's too old for its source.
 */
const POOL = '.work/pool.json';
async function collect() {
  const report = await readAll(now), kept = await json(POOL, { items: [], read: {} });
  for (const s of report) if (!s.ok) console.warn(`  ${s.name}: ${s.error}`);
  // What came from a source that's off the list goes with it, and the rest follows the list as it is today.
  const listed = kept.items.flatMap((i) => { const s = SOURCES.find((x) => x.name === i.from && !x.video === !i.video); return s ? [{ ...i, section: s.section, weight: s.weight, days: s.days, top: s.top, never: s.never }] : []; });
  const items = new Map(listed.filter((i) => now - new Date(i.publishedAt) < i.days * 864e5).map((i) => [`${i.from}${i.id}`, { ...i, publishedAt: new Date(i.publishedAt) }]));
  const before = items.size;
  for (const i of report.flatMap((s) => s.items)) items.set(`${i.from}${i.id}`, i);
  await writeFile(POOL, JSON.stringify({ ...kept, at: now.toISOString(), items: [...items.values()] }));
  console.log(`  ${report.filter((s) => s.ok).length} of ${report.length} sources answered. ${items.size} pieces to choose from, ${items.size - before} more than last time`);
  return [...items.values()];
}

/** Stories somebody took out of an edition by hand. Making it again doesn't bring them back. */
const takenOff = (h, edition) => [...new Set([...(h?.off ?? []), ...(h?.ids ?? []).filter((id) => !edition.items.some((i) => i.id === id))])];

const sourceOf = (i) => SOURCES.find((s) => s.name === (i.from ?? i.source));

async function shortlist() {
  const all = await collect();
  const history = await json('data/history.json', []);
  const current = args.includes('--redo') ? await json('public/edition.json', null) : null, redoing = current?.number; // an edition made again may keep its own stories
  const shelf = await json('public/shelf.json', []); // an essay on the shelf is already in Dispatch
  const printed = new Set([...history.flatMap((h) => h.number === redoing ? takenOff(h, current) : [...h.ids, ...(h.off ?? [])]), ...shelf.map((e) => idOf(e.url))]);

  const byKey = new Map();
  for (const it of all) {
    const twin = byKey.get(it.key);
    if (twin && it.person && !twin.person) Object.assign(twin, { source: it.source, from: it.from, person: true, section: it.section, publishedAt: it.publishedAt, weight: Math.max(it.weight, twin.weight) }); // the writer's own page knows best
    if (twin) { twin.points ??= it.points; twin.also = (twin.also ?? 0) + 1; if (it.excerpt.length > twin.excerpt.length) twin.excerpt = it.excerpt; } else byKey.set(it.key, it);
  }
  const titles = new Set(), scored = [...byKey.values()].filter((i) => !broken(i, sourceOf(i)) && !printed.has(i.id) && !titles.has(i.from + i.title) && titles.add(i.from + i.title)).map((i) => {
    // Old means old for its source: a two-week-old essay is fresher than a two-day-old changelog.
    const age = (now - i.publishedAt) / 864e5 / i.days;
    return { ...i, rank: i.weight + (i.top ? 3 : 0) + (i.section === 'Design' ? (CRAFT.test(i.title) ? 4 : CRAFT.test(i.excerpt) ? 2 : 0) : 0) + (i.also ?? 0) * 2 + Math.min(3, Math.log10((i.points ?? 0) / 40 + 1) * 2.5) - age * 2 };
  }).sort((a, b) => b.rank - a.rank);
  // Every source and every section gets a fair number of places on the shortlist.
  const perSource = {}, perSection = {};
  // The best from each source goes first, so a busy one never crowds out someone who writes once a month.
  const met = new Set(), best = scored.filter((i) => !met.has(i.from) && met.add(i.from));
  const picked = [...best, ...scored.filter((i) => !best.includes(i))].filter((i) => {
    if ((perSource[i.from] ?? 0) >= (i.top && i.section === 'Design' ? 4 : 3) || (perSection[i.section] ?? 0) >= ROOM[i.section]) return false;
    perSource[i.from] = (perSource[i.from] ?? 0) + 1;
    perSection[i.section] = (perSection[i.section] ?? 0) + 1;
    return true;
  });

  // A first look at each page. Only a small copy of its best picture is kept for now.
  await pool(picked, 14, async (c) => {
    const page = await readStory(c, 5, 1);
    if (page.minutes) c.minutes = page.minutes;
    c.short = page.minutes ? page.minutes < 3 || page.minutes > 100 : !!c.least && page.text.split(' ').length < c.least; // a note or a trailer, or a whole day of talks
    c.closed = !c.video && c.weight < 10 && page.text.length < 500; // nobody can write well about a page they couldn't read
    c.crowded = page.crowded;
    if (c.excerpt.length < 80 && page.about) c.excerpt = page.about;
    if (page.pictures.length) { c.thumb = await crop(page.pictures[0].buf, 320); c.fit = !!page.pictures[0].fit; }
  });
  // Readers go to the original from here, so a page buried in ads isn't one to send them to.
  const calm = picked.filter((c) => !c.crowded && !c.short && !c.closed);
  for (const [what, k] of [['too many ads', 'crowded'], ['their length', 'short'], ['not letting us read them', 'closed']]) { const out = picked.filter((c) => c[k]); if (out.length) console.log(`  ${out.length} left out for ${what}: ${[...new Set(out.map((c) => c.source))].join(', ')}`); }
  return { scanned: byKey.size, sources: [...new Set(SOURCES.map((s) => s.name))].map((name) => ({ name, read: all.filter((i) => i.from === name).length })), candidates: calm };
}

const byHand = args[args.indexOf('--edit') + 1];
const PROGRESS = '.work/progress.json';
let found, choice, so;
let line = Promise.resolve(); // one at a time, because three stories are written at once
const keep = () => (line = line.then(() => writeFile(PROGRESS, JSON.stringify({ ...so, ...(so.picked && { found: { ...found, candidates: found.candidates.map(({ thumb, ...c }) => c) } }) }, (k, v) => (k === 'buf' || k === 'crop' ? undefined : v)))));

if (args.includes('--collect')) { await collect(); process.exit(); }
if (args.includes('--edit')) {
  found = await json('.work/shortlist.json');
  choice = await json(byHand);
} else {
  if (!process.env.GEMINI_API_KEY && !args.includes('--shortlist')) {
    console.warn('Keeping the current edition: there is no GEMINI_API_KEY');
    process.exit();
  }
  const last = await json('public/edition.json', null), slot = slotOf(now).toISOString();
  if (process.env.ONCE === 'true' && (last?.publishedAt ?? '') >= slot) {
    console.log(`The edition for ${slot.slice(0, 10)} is made.`);
    const kept = await json(POOL, {});
    if (now - new Date(kept.at ?? 0) > 5 * 36e5) await collect();
    // Made ahead, it opened on the page by itself. The feed and the copy inside the page need the site to be built once more.
    if (now >= new Date(last.publishedAt) && kept.opened !== last.number) {
      await writeFile(POOL, JSON.stringify({ ...await json(POOL, {}), opened: last.number }));
      if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'opened=true\n');
    }
    process.exit();
  }
  // What earlier tries got done for the same edition. Older than that, the news has moved on.
  so = await json(PROGRESS, {});
  if (so.slot !== slot) so = { slot, tries: 0 };
  if (so.picked) console.log(`Carrying on, try ${so.tries + 1}`); else console.log('Reading sources');
  found = so.picked ? so.found : await shortlist();
  console.log(`  ${found.scanned} stories, ${found.candidates.length} on the shortlist`);
  if (args.includes('--shortlist')) {
    await mkdir('.work/thumbs', { recursive: true });
    for (const c of found.candidates) if (c.thumb) await writeFile(`.work/thumbs/${c.id}.jpg`, c.thumb);
    await writeFile('.work/shortlist.json', JSON.stringify({ ...found, at: now, candidates: found.candidates.map(({ thumb, ...c }) => c) }, null, 1));
    process.exit();
  }
  try {
    choice = await edit(found.candidates, process.env.GEMINI_API_KEY, readStory, so, keep);
    console.log(`  Questions: ${questions()}`);
    await rm(PROGRESS, { force: true });
  } catch (e) {
    console.log(`  Questions: ${questions()}`);
    so.tries++; await keep();
    console.warn(`Keeping the current edition: ${e.message}. The next try carries on from here.`);
    process.exit();
  }
}

const byId = new Map(found.candidates.map((c) => [c.id, c]));

/** `pictures` holds what the editor kept, or by hand: addresses, or files photographed for the edition. */
async function print(p, id) {
  const src = typeof p === 'string' ? p : p.src;
  const buf = p.buf ?? (/^https?:/.test(src) ? await load(src) : await readFile(src));
  const source = /^https?:/.test(src) ? src : await keepShot(id, buf);
  await store(id, buf);
  return { path: `pictures/${id}`, source };
}
// The last word, whoever edited it (rules.mjs).
const fine = choice.items.filter((i) => { const c = byId.get(i.id), why = c && broken({ ...c, kind: i.kind }, sourceOf(c)); if (why) console.warn(`  Not printed: "${i.title}", ${why}`); return c && !why; });
if (fine.length < 8) { console.warn(`Keeping the current edition: only ${fine.length} stories keep to the rules`); process.exit(); }
const stories = await Promise.all(fine.map(async (i) => {
  const c = byId.get(i.id);
  const own = (i.pictures ?? []).filter((p, n) => typeof p === 'string' || (n < 3 && !!p));
  const printed = (await Promise.all(own.map((p, n) => print(p, n ? `${c.id}-${'bc'[n - 1]}` : c.id).then((at) => ({ at, p }), () => null)))).filter(Boolean);
  // Only a picture that can stand on the page goes there. The others are inside the story.
  const main = printed.find(({ p }) => typeof p === 'string' || p.cover), picture = main?.at ?? null, more = printed.filter((x) => x !== main).map((x) => x.at).slice(0, 2);
  return { id: c.id, title: i.title, summary: i.summary, body: i.body, section: i.section, ...(i.also && i.also !== i.section && { also: i.also }), source: i.source ?? c.source, ...(whoIs(c) && { who: whoIs(c) }), ...(c.video && { video: true, ...(i.minutes && { minutes: i.minutes }) }), ...(c.top && { top: true }), url: c.url, publishedAt: i.publishedAt ?? c.publishedAt, score: i.score, picture, more, kind: i.kind, appeal: i.appeal, technical: i.technical, ...(main?.p.look && { look: main.p.look }) };
}));

const history = await json('data/history.json', []);
const redo = args.includes('--redo');
// Stories without a picture worth printing get one of ours.
const items = await compose(stories, [...history].reverse().flatMap((h) => h.art ?? []));
const previous = await json('public/edition.json', null);
// The edition being replaced stays readable as words. Its pictures go, or the site would grow by a gigabyte a year.
const past = await json('public/past.json', []);
if (previous && !redo) past.unshift({ number: previous.number, publishedAt: previous.publishedAt, items: previous.items.map(({ more, ...s }) => ({ ...s, picture: null })) });
past.splice(PAST);
// On a schedule it opens on Tuesday or Friday morning, or at once when it's late. Until then readers see the one before it.
const slot = slotOf(now), again = redo && previous && previous.publishedAt >= slot.toISOString(); // the same edition made again keeps its date
const opens = again ? new Date(previous.publishedAt) : process.env.SCHEDULED === 'true' && slot > now ? slot : now;
const { before, ...current } = previous ?? {};
const edition = {
  number: redo ? previous.number : (previous?.number ?? 0) + 1,
  publishedAt: opens.toISOString(),
  nextAt: process.env.SCHEDULED === 'true' ? nextAfter(opens).toISOString() : null, // nobody is promised an edition that won't come
  editor: choice.editor,
  scanned: found.scanned,
  sources: found.sources,
  items,
  shelf: choice.shelf ?? await fromShelf(history.filter((h) => h.number !== (redo ? previous.number : 0))),
  ...(past.length && { past: past.length }),
  ...(opens > now && previous && !redo && { before: current }),
  ...(opens > now && redo && before && { before }),
};
await writeFile('public/edition.json', `${JSON.stringify(edition, null, 2)}\n`);
if (past.length) await writeFile('public/past.json', `${JSON.stringify(past)}\n`);
await mkdir('data', { recursive: true });
const off = redo ? takenOff(history.find((h) => h.number === previous.number), previous) : [];
const rest = history.filter((h) => h.number !== edition.number && now - new Date(h.at) < 400 * 864e5); // longer than any source reaches back, so nothing runs twice
await writeFile('data/history.json', `${JSON.stringify([...rest, { number: edition.number, at: edition.publishedAt, ids: items.map((i) => i.id), ...(off.length && { off }), shelf: edition.shelf, art: items.map((i) => i.picture).filter(isArt).map((p) => p.path.slice(4)) }])}\n`);
await prune([...items, ...(edition.before?.items ?? [])]);
const asked = await suggest(choice.items.filter((i) => i.keep && byId.get(i.id)?.person).map((i) => { const c = byId.get(i.id); return { id: c.id, group: i.group, title: c.title, author: c.source, year: new Date(c.publishedAt).getFullYear(), url: c.url, summary: i.summary }; }));
for (const e of asked) console.log(`  Suggested for the shelf: ${e.title}, ${e.author}`);
console.log(`Edition ${edition.number}: ${items.length} stories, ${items.flatMap(picturesOf).length} pictures and ${items.filter((i) => isArt(i.picture)).length} of our own, edited by ${edition.editor}. Opens ${edition.publishedAt}`);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, 'made=true\n'); // the workflow publishes only when there is a new one
