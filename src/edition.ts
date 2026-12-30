export type Section = 'AI' | 'Design' | 'Engineering';
export const SECTIONS: Section[] = ['AI', 'Design', 'Engineering'];

/** What readers see for each page, its address, and the color of paper it is printed on. */
export const FRONTS = {
  All: { name: 'Front page', slug: '', paper: 'stone' },
  AI: { name: 'AI', slug: 'ai', paper: 'steel' },
  Design: { name: 'Design', slug: 'design', paper: 'clay' },
  Engineering: { name: 'Engineering', slug: 'engineering', paper: 'olive' },
  // What stays when the news has gone is on plain newsprint.
  Shelf: { name: 'Shelf', slug: 'shelf', paper: 'newsprint' },
  People: { name: 'People', slug: 'people', paper: 'newsprint' },
  Saved: { name: 'Saved', slug: 'saved', paper: 'newsprint' },
  Past: { name: 'Past editions', slug: 'past', paper: 'newsprint' },
} as const;
export type Front = keyof typeof FRONTS;

/** From the article (pictures/), or drawn for Dispatch (art/), which has no source. */
export interface Picture { path: string; source?: string }

export interface Story {
  id: string;
  title: string;
  summary: string;
  body?: string[]; // the story in Dispatch's own words, a few short paragraphs
  section: Section | 'Shelf';
  also?: Section; // when it belongs in two
  source: string;
  url: string;
  publishedAt: string;
  score: number;
  picture: Picture | null;
  more?: Picture[];
  credit?: string; // who the pictures are from, when it isn't the source
  who?: string; // a line about the person who wrote it
  video?: boolean;
  minutes?: number; // how long the video is
  front?: false; // on the page of its section, and only a headline on the front page
}

/** An essay on the shelf. It opens where it was published. */
export interface Essay extends Story { section: 'Shelf'; group: string; year: number | null; added?: string }
/** Someone with an essay on the shelf. */
export interface Person { name: string; about: string; url: string }
export const isEssay = (s: Story): s is Essay => s.section === 'Shelf';

export interface Edition {
  number: number;
  publishedAt: string;
  /** Only set when editions are published on a schedule. */
  nextAt?: string | null;
  editor: string;
  scanned: number;
  sources: { name: string; read: number }[];
  items: Story[];
  shelf?: string; // the essay this edition takes from the shelf
  past?: number; // how many earlier editions can still be read
  before?: Edition; // the one before it, to show until this one opens
}

/** An edition that has been replaced. Its stories are kept as words, without the pictures. */
export interface Past { number: number; publishedAt: string; items: Story[] }

// Where the newest edition is published. A copy hosted elsewhere (the portfolio) reads
// from here and falls back to the edition it was built with.
const LIVE = import.meta.env.VITE_LIVE_EDITION as string | undefined;

async function read(base: string, ms: number): Promise<{ edition: Edition; base: string }> {
  const res = await fetch(new URL('edition.json', base), { signal: AbortSignal.timeout(ms), cache: 'no-cache' });
  if (!res.ok) throw new Error(`${res.status}`);
  const edition = open(await res.json());
  if (!whole(edition)) throw new Error('not a whole edition');
  return { edition, base };
}

/** An edition is made ahead and opens on Tuesday or Friday morning. Until then it's the one before it. */
const open = (e: Edition) => (e?.before && Date.parse(e.publishedAt) > Date.now() ? e.before : e);
const whole = (e?: Edition) => !!e && e.items?.length >= 6 && e.items.every((s) => s.id && s.title && s.summary && s.body?.length && /^https?:/.test(s.url));
/** The edition this page was built with is inside the page (scripts/pages.mjs), so there are always stories. */
const copy = () => ({ edition: open(JSON.parse(document.querySelector('#copy')!.textContent!) as Edition), base: document.baseURI });

export async function loadEdition() {
  const own = read(document.baseURI, 3_000).catch(copy);
  if (!LIVE || LIVE === new URL('.', document.baseURI).href) return own;
  return read(LIVE, 2_000).catch(() => own);
}

/** The shelf never holds up the news. If it can't be read, the page does without it. */
export async function loadShelf(base: string): Promise<Essay[]> {
  try {
    const res = await fetch(new URL('shelf.json', base), { signal: AbortSignal.timeout(2_000), cache: 'no-cache' });
    const list = (await res.json()) as { id: string; group: string; title: string; author: string; year: number | null; url: string; summary: string; added?: string }[];
    return list.map(({ author, ...e }) => ({ ...e, source: author, section: 'Shelf', publishedAt: '', score: 0, picture: null }));
  } catch { return []; }
}

/** Only fetched when someone goes there. */
async function extra<T>(base: string, file: string): Promise<T[]> {
  try { return await (await fetch(new URL(file, base), { signal: AbortSignal.timeout(6_000), cache: 'no-cache' })).json() as T[]; } catch { return []; }
}
export const loadPeople = (base: string) => extra<Person>(base, 'people.json');
export const loadPast = (base: string) => extra<Past>(base, 'past.json');

/** When the next edition comes, if one is on its way. */
export const upcoming = (e: Edition) => { const d = e.nextAt ? new Date(e.nextAt) : null; return d && d.getTime() > Date.now() ? d : null; };

export const minutes = (list: Story[]) =>
  Math.max(1, Math.round(list.reduce((n, s) => n + `${s.title} ${s.summary} ${s.body?.join(' ') ?? ''}`.split(/\s+/).length, 0) / 220));

const DAY = 864e5;
export const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/** Days, not hours: "today", "yesterday", "Monday", "December 14". */
export function when(iso: string, now = new Date()) {
  let d = new Date(iso);
  // Many feeds give only a date, which arrives as midnight UTC. Keep it on that date.
  if (/T00:00:00(\.000)?Z$/.test(iso)) d = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const ago = Math.round((midnight(now) - midnight(d)) / DAY);
  if (ago <= 0) return 'today';
  if (ago === 1) return 'yesterday';
  if (ago < 7) return d.toLocaleDateString('en-US', { weekday: 'long' });
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
}

/** Who and when, under every headline. */
const isNew = (e: Essay) => !!e.added && Date.now() - new Date(e.added).getTime() < 21 * DAY;
export const byline = (s: Story) => (isEssay(s) ? [s.source, s.year, isNew(s) && 'new on the shelf'].filter(Boolean).join(', ') : `${s.source}, ${s.video ? 'video, ' : ''}${when(s.publishedAt)}`);

/** "December 23", with the year once it isn't this one. */
export const day = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', ...(d.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });
};

export function clock(d: Date) {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: d.getMinutes() ? '2-digit' : undefined });
}
