// Dispatch's own artwork, for stories whose article has no picture worth printing.
// art.html draws it with code, so it costs nothing and belongs to us. It is drawn once, on our own
// computer, and kept in public/art, so a reader's device only ever loads a picture.
//   node scripts/art.mjs                  draws the pieces that aren't there yet, and a sheet of them all in .work/art.png
//   node scripts/art.mjs forms-sea-1 ...    draws these again
import { access, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { grain } from './grain.mjs';

/** The styles. The seeds were chosen by eye, and each one is a different picture. */
const SEEDS = {
  // frosted glass shapes in a studio
  forms: { ember: [7, 14], signal: [8, 15], moss: [9, 16], mineral: [10, 17], ice: [11, 18], brass: [12, 19], sea: [13, 20] },
  glass: { signal: [0, 12], ember: [1, 13], sea: [2, 14], brass: [3, 15], mineral: [4, 7], moss: [5, 10], ice: [6, 9], cobalt: [8], rust: [11] },
  // plain blocks: a city in low sun, and a building set from above
  towers: { ember: [7], signal: [8], moss: [16], mineral: [10], ice: [18], brass: [12], sea: [13, 20] },
  blocks: { signal: [0, 8], ember: [1, 9], moss: [2], mineral: [3, 11], sea: [5], ice: [6], rust: [7], cobalt: [14] },
  // space without a photograph of it: light on a curve, a disc in front of a glow, and balls and rings in a studio.
  // Planets, nebulas, landscapes and satellites were tried, and made every story look like it was about space.
  dawns: { night: [0, 1, 3, 4], deep: [6, 7, 8, 9], cobalt: [13, 14, 16], rust: [0, 2, 3, 5], dusk: [6, 7, 9, 10], lunar: [12, 13, 15, 16], sand: [1, 8, 3], lichen: [6, 2, 9] },
  orbits: { signal: [3, 10], sea: [9, 0], ember: [6, 15], lunar: [9, 1], cobalt: [3, 6], ice: [15, 10], night: [0, 9], deep: [1, 3], moss: [9, 4], brass: [0, 13], rust: [7, 3], mineral: [12, 9], dusk: [9, 10] },
  // large simple things in a desert, and small precise ones in a studio
  monuments: { sand: [0], rust: [9], night: [2, 12], dusk: [3], lichen: [5], ember: [6], ice: [7], cobalt: [4], deep: [10] },
  instruments: { brass: [0, 9], lunar: [1], sea: [2], ember: [3], ice: [4], signal: [5], moss: [6], mineral: [7], cobalt: [8] },
  // light and color
  gradients: { night: [0], ember: [1], dusk: [14], cobalt: [3], moss: [4], deep: [5, 11], signal: [6], rust: [9] },
  veils: { ember: [14], signal: [15], moss: [9], mineral: [17], ice: [11], brass: [12], sea: [20] },
  flutes: { signal: [8], moss: [2], mineral: [3], sea: [6] },
};
/** How many times each pixel is drawn. Glass needs the most before the grain is gone. */
const PASSES = { forms: 180, glass: 260, towers: 130, blocks: 220, dawns: 24, orbits: 420, monuments: 170, instruments: 240, gradients: 20, veils: 60, lines: 24, flutes: 24 };
/** How much film grain a style gets. Plain 3D looks unfinished without it. Busy pieces need less, and glass and soft light have none. */
const GRAIN = { monuments: 1, dawns: 1, towers: 0.7, blocks: 0.7, instruments: 0.7 };
/** What a style looks like from across the page, so an edition gets one of each before it gets a second. */
const FAMILY = { forms: 'glass', glass: 'glass', towers: 'blocks', blocks: 'blocks', dawns: 'space', orbits: 'space', monuments: 'objects', instruments: 'objects', gradients: 'light', veils: 'light', flutes: 'light' };
/** Not used for new editions. The files stay, because an old edition may have one. So do the circuit boards and the cords, which were styles once. */
const RETIRED = ['forms-moss-1', 'forms-signal-2'];
/** The set. An edition keeps only the name, so never rename one. New ones can be added at any time. */
export const PIECES = Object.entries(SEEDS).flatMap(([kind, all]) => Object.entries(all).flatMap(([color, seeds]) => seeds.map((seed, i) => ({ name: `${kind}-${color}-${i + 1}`, kind, family: FAMILY[kind], color, seed })))).filter((p) => !RETIRED.includes(p.name));
/** Colors that look alike from across the page. */
const LOOKS = { sea: 'green', moss: 'green', deep: 'green', lichen: 'green', ember: 'red', rust: 'red', dusk: 'red', signal: 'blue', ice: 'blue', cobalt: 'blue', night: 'blue', mineral: 'gray', lunar: 'gray', brass: 'gold', sand: 'gold' };

export const isArt = (p) => !!p?.path.startsWith('art/');

/**
 * Gives every story without a picture one of ours. Neighbors in the list differ in style and color.
 * `used` is what earlier editions had, newest first, so the same piece stays away as long as possible.
 */
export function give(items, used = []) {
  const kinds = {}, looks = {}, colors = {}, taken = new Set();
  let last;
  return items.map((s, at) => {
    if (s.picture) return { ...s };
    const cost = (p, i) => {
      const seen = used.indexOf(p.name), look = LOOKS[p.color];
      return (kinds[p.family] ?? 0) * 700 + (looks[look] ?? 0) * 40 + (colors[p.color] ?? 0) * 500 + (last && LOOKS[last.color] === look ? 80 : 0) + (seen < 0 ? 0 : 60 + 300 / (1 + seen / 20)) + ((i + 1) * (at + 3) * [...s.id].reduce((t, c) => t * 31 + c.charCodeAt(0), 7) % 97) / 10;
    };
    const p = PIECES.map((x, i) => [taken.has(x.name) ? Infinity : cost(x, i), x]).reduce((a, b) => (b[0] < a[0] ? b : a))[1];
    taken.add(p.name); kinds[p.family] = (kinds[p.family] ?? 0) + 1; looks[LOOKS[p.color]] = (looks[LOOKS[p.color]] ?? 0) + 1; colors[p.color] = (colors[p.color] ?? 0) + 1; last = p;
    return { ...s, picture: { path: `art/${p.name}` } }; // what the article had is still shown when the story is opened
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const { default: puppeteer } = await import('puppeteer-core');
  const again = process.argv.slice(2), file = (p, w) => `public/art/${p.name}-${w}.webp`, there = (f) => access(f).then(() => true, () => false);
  await mkdir('public/art', { recursive: true }); await mkdir('.work', { recursive: true });
  const todo = [];
  for (const p of PIECES) if (again.length ? again.includes(p.name) : !(await there(file(p, 1600)))) todo.push(p);
  const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new', args: ['--ignore-gpu-blocklist'], protocolTimeout: 300_000 });
  await Promise.all(Array.from({ length: 2 }, async () => {
    const page = await browser.newPage(); await page.goto(new URL('art.html', import.meta.url).href);
    for (let p; (p = todo.shift());) {
      const url = await page.evaluate((k, c, s, n) => window.make(k, c, s, 1600, n), p.kind, p.color, p.seed, PASSES[p.kind]), png = Buffer.from(url.split(',')[1], 'base64');
      const g = GRAIN[p.kind]; // grain hides what compression does, and takes a lot more space
      await Promise.all([800, 1600].map(async (w) => { const at = await sharp(png).resize(w).png({ compressionLevel: 1 }).toBuffer(); return sharp(g ? await grain(at, p.name, w > 1000 ? g : g * 0.8) : at).webp({ quality: g ? 50 : w > 1000 ? 88 : 86, effort: 6 }).toFile(file(p, w)); }));
    }
  }));
  await browser.close();
  const all = await Promise.all(PIECES.map((p) => sharp(file(p, 800)).resize(440).png().toBuffer()));
  await sharp({ create: { width: 10 * 450, height: Math.ceil(PIECES.length / 10) * 303, channels: 3, background: '#cbcabe' } }).composite(all.map((input, i) => ({ input, left: (i % 10) * 450, top: Math.floor(i / 10) * 303 }))).png().toFile('.work/art.png');
  console.log(`${PIECES.length} pieces`);
}
