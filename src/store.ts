import type { Story } from './edition';

/** The whole story is kept, so it can still be read once its edition is gone. */
export type Saved = Story & { savedAt: string; base: string };

function read<T>(key: string, or: T): T {
  try { return JSON.parse(localStorage.getItem(`dispatch.${key}`) ?? '') as T; } catch { return or; }
}
/** False when the browser wouldn't take it. In a private window things are kept for this visit. */
function write(key: string, value: unknown) {
  try { localStorage.setItem(`dispatch.${key}`, JSON.stringify(value)); return true; } catch { return false; }
}

// Plain words, because index.html reads them before anything else has loaded.
const words: Record<string, string> = {};
const word = (key: string) => { try { return words[key] ?? localStorage.getItem(`dispatch.${key}`) ?? ''; } catch { return words[key] ?? ''; } };
function keepWord(key: string, value: string) {
  words[key] = value;
  try { localStorage.setItem(`dispatch.${key}`, value); } catch { /* as above */ }
}

let saved = read<Saved[]>('saved', []);
let opened = read<string[]>('read', []);
addEventListener('storage', (e) => {
  if (e.key === 'dispatch.saved') saved = read('saved', []);
  if (e.key === 'dispatch.read') opened = read('read', []);
});

/** Pictures of saved stories go in a drawer of their own, which new editions never clear. */
async function keepPictures(s: Saved, on: boolean) {
  if (!('caches' in window)) return;
  const drawer = await caches.open('dispatch-saved');
  for (const p of [s.picture, ...(s.more ?? [])]) for (const w of p ? [800, 1600] : []) {
    const url = new URL(`${p!.path}-${w}.webp`, s.base).href;
    // Two stories can have the same piece of our own artwork.
    if (on) await drawer.add(url); else if (!saved.some((o) => o.id !== s.id && o.picture && new URL(`${o.picture.path}-${w}.webp`, o.base).href === url)) await drawer.delete(url);
  }
}

export const store = {
  saved: () => saved,
  find: (id: string) => saved.find((s) => s.id === id),
  isSaved: (id: string) => saved.some((s) => s.id === id),
  /** `savedAt` is passed back in when a removal is undone, so the date doesn't move.
      'full' when there is no room left, which takes well over a thousand stories. */
  toggle(s: Story, base: string, savedAt = new Date().toISOString()): boolean | 'full' {
    const on = !this.isSaved(s.id);
    const entry: Saved = { ...s, base, savedAt }, before = saved;
    saved = on ? [entry, ...saved].sort((a, b) => (b.savedAt ?? '').localeCompare(a.savedAt ?? '')) : saved.filter((x) => x.id !== s.id);
    if (!write('saved', saved) && on && before.length > 200) { saved = before; return 'full'; }
    keepPictures(entry, on).catch(() => {});
    if (on) navigator.storage?.persist?.().catch(() => {}); // asks the browser not to clear it to make room
    return on;
  },
  isRead: (id: string) => opened.includes(id),
  markRead(id: string) {
    if (opened.includes(id)) return;
    opened = [...opened, id].slice(-400);
    write('read', opened);
  },
  theme: () => word('theme'),
  setTheme: (t: string) => keepWord('theme', t),
  /** One paper for everything, or nothing when it follows the sections. */
  paper: () => (/^(stone|steel|clay|olive|manila|newsprint)$/.test(word('paper')) ? word('paper') : ''),
  setPaper: (p: string) => keepWord('paper', p),
  /** Notes which edition is being read, and says how many came out since the one before. */
  missed(now: number) {
    let seen = read<{ now: number; before: number }>('seen', { now: 0, before: 0 });
    if (seen.now !== now) write('seen', (seen = { now, before: seen.now }));
    return seen.before ? Math.max(0, now - seen.before - 1) : 0;
  },
  hasMet: () => read('met', false),
  met() { write('met', true); },
};
