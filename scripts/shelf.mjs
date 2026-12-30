// The shelf: essays that stay, in public/shelf.json. Nothing gets on it without someone saying yes, and
// nothing that isn't about AI, design or software, however good it is.
//   npm run shelf                shows what the editor has suggested
//   npm run shelf -- keep <id>   puts a suggestion on the shelf
//   npm run shelf -- drop <id>   says no to it for good
//   npm run shelf -- links       checks that every essay still opens
import { readFile, writeFile } from 'node:fs/promises';
import { get, pool } from './lib.mjs';

const SHELF = 'public/shelf.json', ASKED = 'data/shelf-suggestions.json';
export const GROUPS = ['Craft', 'Interfaces', 'Working with AI', 'Making software'];
/** The title and summary have to say what an essay has to do with AI, design or software. If they can't, it doesn't belong. */
const SUBJECT = /\b(AI|(coding |AI )?agents?|chatbots?|language models?|apps?|software|code|codebase|coding|programming|developers?|design|designers?|designed|interfaces?|screens?|animations?|typefaces?|fonts?)\b/i;
export const onSubject = (e) => SUBJECT.test(`${e.title} ${e.summary}`);

const read = async (p, or) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return or; } };
const write = (p, v) => writeFile(p, `${JSON.stringify(v, null, 2)}\n`);

/** Remember essays the editor thinks should stay. Each one is only ever suggested once. */
export async function suggest(essays) {
  const asked = await read(ASKED, []), known = new Set([...await read(SHELF, []), ...asked].map((e) => e.id));
  const fresh = essays.filter((e) => !known.has(e.id) && onSubject(e));
  if (fresh.length) await write(ASKED, [...asked, ...fresh]);
  return fresh;
}

/** The essay for an edition: one that hasn't been on the front page yet, or the one it's been longest for. */
export async function fromShelf(history) {
  const shelf = (await read(SHELF, [])).filter(onSubject), last = new Map(history.map((h) => [h.shelf, h.number]));
  // By id, which is a hash, so neighbors on the shelf don't follow each other.
  return [...shelf].sort((a, b) => (last.get(a.id) ?? -1) - (last.get(b.id) ?? -1) || a.id.localeCompare(b.id))[0]?.id;
}

if (process.argv[1]?.endsWith('shelf.mjs')) {
  const [, , what, id] = process.argv, asked = await read(ASKED, []), shelf = await read(SHELF, []);
  const one = asked.find((e) => e.id === id);
  if ((what === 'keep' || what === 'drop') && !one) console.log(`Nothing suggested has the id ${id}`);
  else if (what === 'keep' && !onSubject(one)) console.log(`Not on the shelf: nothing in the title or summary of “${one.title}” is about AI, design or software`);
  else if (what === 'keep') {
    const { no, ...essay } = one;
    const at = shelf.findLastIndex((e) => e.group === essay.group);
    await write(SHELF, shelf.toSpliced(at + 1, 0, { ...essay, added: new Date().toISOString().slice(0, 10) }));
    await write(ASKED, asked.filter((e) => e !== one));
    console.log(`On the shelf: ${essay.title}`);
    const people = await read('public/people.json', []);
    if (!people.some((p) => p.name === essay.author)) console.log(`Add a line about ${essay.author} to public/people.json`);
  } else if (what === 'drop') {
    one.no = true; // stays in the list, so it isn't suggested again
    await write(ASKED, asked);
    console.log(`Not kept: ${one.title}`);
  } else if (what === 'links') {
    const gone = (await pool(shelf, 10, async (e) => get(e.url, { ms: 20000 }).then(() => null, (err) => `${e.title}: ${err.message}`))).filter(Boolean);
    console.log(gone.length ? gone.join('\n') : `All ${shelf.length} open`);
  } else {
    const open = asked.filter((e) => !e.no);
    console.log(open.length ? open.map((e) => `${e.id}  ${e.title}, ${e.author} (${e.group})\n            ${e.summary}\n            ${e.url}`).join('\n') : 'No suggestions right now');
  }
  process.exit();
}
