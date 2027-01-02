// What goes on the front page, and in which order. Gemini chooses and scores the stories, and everything about how
// the page looks is decided here, by rules, so it comes out the same quality twice a week whoever is editing.
import { stat } from 'node:fs/promises';
import sharp from 'sharp';
import { give, isArt } from './art.mjs';

export const FRONT = 10; // stories with a picture on the front page. The rest are on the page of their section
const MOST = { Design: 10, AI: 2, Engineering: 2 };
const OTHERS = 3; // AI and Engineering together, when there's enough design for the rest
const TOP = 6; // what a reader sees first. At least four of these are design, when there are four
const TOP_OTHERS = 2;

/** Subjects for people who build AI systems. A headline with one of these goes on the page of its section, whatever the editor thought. */
const DEEP = /\b(benchmarks?|evals?|inference|quantiz\w+|latency|throughput|kernels?|compilers?|lithography|EUV|GPUs?|TPUs?|pre-?training|post-?training|reinforcement|fine-?tun\w+|theorems?|proofs?|topology|SDKs?|APIs?|gateway|open-weight|parameters|architectures?|datacenters?|data cent(er|re)s?|repositor(y|ies)|TypeScript|Rust|Kubernetes|databases?)\b/i;
/** These never lead anywhere but their own section, even when the editor calls them big news. */
const DEEPEST = /\b(benchmarks?|quantiz\w+|kernels?|compilers?|lithography|EUV|theorems?|proofs?|topology|math\w*|open(-weight)? models?|parameters)\b|\bin Lean\b/i;
export const isDeep = (s) => s.section !== 'Design' && s.also !== 'Design' && (DEEPEST.test(s.title) || (s.kind !== 'big news' && (!!s.technical || DEEP.test(s.title))));

/** How good a story is, without looking at its picture. Names everybody knows come first. */
const worth = (s) => (s.appeal ?? 5) + s.score * 0.8 + (s.section === 'Design' ? 1.5 : 0) + (s.top ? 2 : 0);
const appeal = (s) => worth(s) + (s.picture && !isArt(s.picture) ? 1 : 0);
/** How far below the best one left a story may be and still get one of the first places. A picture only decides between stories this close. */
const CLOSE = [1.5, 2, 2.5];

/** The stories for the front page, best first, and the ones for the sections. */
export function choose(stories) {
  const best = [...stories].sort((a, b) => appeal(b) - appeal(a)), front = [], of = {};
  const take = (ok) => { for (const s of best) if (front.length < FRONT && !front.includes(s) && ok(s)) { front.push(s); of[s.section] = (of[s.section] ?? 0) + 1; } };
  take((s) => !isDeep(s) && (of[s.section] ?? 0) < MOST[s.section] && (s.section === 'Design' || (of.AI ?? 0) + (of.Engineering ?? 0) < OTHERS));
  take((s) => !isDeep(s) && s.section === 'Design');
  if (front.length < FRONT - 2) take((s) => !isDeep(s));
  if (front.length < 7) take(() => front.length < 7); // a thin week, and a page needs a few stories
  return { front, inside: best.filter((s) => !front.includes(s)) };
}

const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const light = (t) => 0.3 * t[0] + 0.6 * t[1] + 0.1 * t[2];
/** On a wide page the first and the fifth picture are two columns wide, and the sixth and seventh one and a half. */
const NEEDS = { 0: 1300, 4: 1300, 5: 1000, 6: 1000 };

/**
 * Puts the front page in order. `look` on a story is its picture's average color, how many pixels wide it is, and whether it's full of small detail.
 * Each place goes to the story that costs least there.
 */
export function arrange(front) {
  const left = [...front], page = [];
  const design = (s) => s.section === 'Design' || s.also === 'Design';
  const cost = (s, i) => {
    const art = isArt(s.picture), a = page[i - 1], b = page[i - 2], look = s.look ?? { tone: [128, 128, 128], across: 1600 };
    let c = -appeal(s) * (i ? 0.6 : 1);
    c += Math.max(0, (NEEDS[i] ?? 0) - look.across) / 45; // an enlarged picture looks soft
    if (NEEDS[i] && look.busy) c += 6;
    if (i && NEEDS[i] && look.kind === 'portrait') c += 9; // a face that size is a lot of face
    if (!i) return c + (art ? 8 : 0) + (design(s) ? 0 : s.kind === 'big news' ? 3 : 7) + (s.look?.kind === 'portrait' ? 5 : 0) + (s.look?.words || s.look?.kind === 'title card' ? 8 : 0) - (s.look?.score ?? 0) * 0.5;
    if (i < TOP && !design(s) && page.filter((x) => !design(x)).length >= TOP_OTHERS) c += 14;
    if (!design(s) && !design(a)) c += 4;
    if (art && i < 3) c += 3;
    for (const [n, w] of [[a, 1], [b, 0.5]]) if (n) {
      if (art && isArt(n.picture)) c += 9 * w;
      if (s.source === n.source) c += 6 * w;
      if (look.kind === 'portrait' && n.look?.kind === 'portrait') c += 5 * w;
      const d = far(look.tone, n.look?.tone ?? [128, 128, 128]); if (d < 60) c += (4 - d / 20) * w;
      if (light(look.tone) < 60 && light(n.look?.tone ?? [128, 128, 128]) < 60) c += 2 * w;
    }
    return c;
  };
  while (left.length) {
    const i = page.length, lead = !i && left.some((s) => s.section === 'Design') ? left.filter((s) => s.section === 'Design') : left;
    const s = lead.filter((x) => !(i in CLOSE) || worth(x) >= Math.max(...lead.map(worth)) - CLOSE[i]).reduce((x, y) => (cost(y, i) < cost(x, i) ? y : x));
    page.push(s); left.splice(left.indexOf(s), 1);
  }
  return page;
}

const tones = new Map();
const toneOf = async (file) => {
  if (!tones.has(file)) { const { channels } = await sharp(file).stats(); tones.set(file, channels.slice(0, 3).map((c) => Math.round(c.mean))); }
  return tones.get(file);
};

/** The whole edition: who is on the front page, artwork for everyone without a picture, and the order. */
export async function compose(stories, used = []) {
  const { front, inside } = choose(stories);
  const all = give([...front, ...inside], used);
  await Promise.all(all.filter((s) => isArt(s.picture)).map(async (s) => {
    const file = `public/${s.picture.path}-800.webp`;
    s.look = { tone: await stat(file).then(() => toneOf(file), () => [128, 128, 128]), across: 1600 };
  }));
  const page = [...arrange(all.slice(0, front.length)), ...all.slice(front.length).map((s) => ({ ...s, front: false }))];
  return page.map(({ look, appeal: _, technical, kind, top, ...s }) => s);
}
