import { byline, day, type Picture, type Story } from './edition';
import { BACK, BOOKMARK, h, icon, OUT, safe, SHARE } from './dom';
import { store, type Saved } from './store';

export type Size = 'lead' | 'third' | 'half' | 'wide' | 'brief' | 'line' | 'essay';
const SIZES: Record<Size | 'reader' | 'pair' | 'thumb', string> = {
  lead: '(min-width: 1100px) 66vw, 100vw',
  third: '(min-width: 1100px) 33vw, (min-width: 700px) 50vw, 100vw',
  half: '(min-width: 700px) 50vw, 100vw',
  wide: '(min-width: 1100px) 66vw, 100vw',
  reader: '(min-width: 1100px) 66vw, 100vw',
  pair: '(min-width: 1100px) 33vw, 50vw',
  thumb: '184px',
  brief: '',
  line: '',
  essay: '',
};

/** Drawn for Dispatch, for a story whose article had no picture. */
const isArt = (p: Picture) => p.path.startsWith('art/');

export function picture(p: Picture, base: string, size: keyof typeof SIZES, id?: string) {
  const at = (w: number) => new URL(`${p.path}-${w}.webp`, base).href;
  const first = size === 'lead' || size === 'reader';
  const img = h('img', {
    src: at(800), srcset: `${at(800)} 800w, ${at(1600)} 1600w`, sizes: SIZES[size], alt: '', width: '1600', height: '1067',
    decoding: 'async', loading: first ? 'eager' : 'lazy', ...(first && { fetchpriority: 'high' }),
  });
  // Fades in once it has arrived, unless it was already there.
  if (!img.complete) {
    img.classList.add('is-loading');
    img.addEventListener('load', () => img.classList.remove('is-loading'), { once: true });
    img.addEventListener('error', () => img.closest('.picture')?.classList.add('is-missing'), { once: true });
  }
  return h('div', { class: 'picture', 'data-pic': id }, img, id && h('span', { class: 'ribbon', 'aria-hidden': 'true' }));
}

/** Fetch the large picture as soon as someone points at a story, so it is there when they open it. */
const prepared = new Set<string>();
export function prepare(s: Story, base: string) {
  if (!s.picture || prepared.has(s.id)) return;
  prepared.add(s.id);
  const img = new Image();
  img.sizes = SIZES.reader;
  img.srcset = [800, 1600].map((w) => `${new URL(`${s.picture!.path}-${w}.webp`, base).href} ${w}w`).join(', ');
}

type Save = (s: Story) => void;

/** To the original, on its own site. */
const toOriginal = (s: Story) => ({ href: safe(s.url), target: '_blank', rel: 'noopener' });

/** Stories open here. An essay has no text of its own in Dispatch, so it goes straight to the original. */
export const link = (s: Story) => h('a', s.body
  ? { href: `#${s.id}` }
  : { ...toOriginal(s), onclick: (e) => { store.markRead(s.id); (e.currentTarget as Element).closest('.story')?.classList.add('is-read'); } }, s.title);

const bookmark = (s: Story, save: Save) => h('button', { class: 'icon-btn save', type: 'button', 'data-save': s.id, 'aria-pressed': String(store.isSaved(s.id)), 'aria-label': `Save “${s.title}”`, onclick: () => save(s) }, icon(BOOKMARK));

/** One line on the Saved page. Taking the bookmark off leaves it there, dimmed, until you go somewhere else. */
export function keptRow(s: Saved, save: Save) {
  return h('article', { class: 'story is-kept is-saved', 'data-id': s.id },
    s.picture && picture(s.picture, s.base, 'thumb', s.id),
    h('div', { class: 'words' },
      h('h2', { class: 'title' }, link(s)),
      h('p', { class: 'source' }, `${s.source}${s.savedAt ? `, saved ${day(s.savedAt)}` : ''}`)),
    bookmark(s, save));
}

/** A story on the front page or a section page, or an essay. */
export function card(s: Story, size: Size, base: string, save: Save) {
  return h('article', { class: `story is-${size}${store.isRead(s.id) ? ' is-read' : ''}${store.isSaved(s.id) ? ' is-saved' : ''}`, 'data-id': s.id },
    !['brief', 'line', 'essay'].includes(size) && s.picture && picture(s.picture, base, size, s.id),
    h('div', { class: 'words' },
      h('h2', { class: size === 'lead' || size === 'essay' ? 'headline' : 'title' }, link(s)),
      size !== 'line' && h('p', {}, s.summary),
      h('div', { class: 'foot' },
        h('span', { class: 'source' }, byline(s)),
        bookmark(s, save))));
}

/** On a phone this opens its own share sheet. Elsewhere it copies the address. */
function shareButton(s: Story, { to, done }: { to: string; done: (words: string) => void }) {
  const word = h('span', {}, 'Share');
  return h('button', { class: 'text-btn share', type: 'button', onclick: async () => {
    if (navigator.share && matchMedia('(hover: none)').matches) return void navigator.share({ title: s.title, url: to }).catch(() => {});
    try { await navigator.clipboard.writeText(to); } catch { return; }
    word.textContent = 'Link copied'; done('Link copied');
    setTimeout(() => { word.textContent = 'Share'; }, 1600);
  } }, icon(SHARE), word);
}

/** A story opened: Dispatch's own short version, with the way to the original always in view. */
export function reader(s: Story, base: string, save: Save, share: { to: string; done: (words: string) => void }, back: { href: string; name: string }, next?: { story: Story; base: string }) {
  const saved = store.find(s.id);
  const pictures = s.more ?? [];
  const credit = `${pictures.length ? 'Pictures' : 'Picture'} from ${s.credit ?? s.source}`;
  return h('article', { class: `reader${s.picture ? '' : ' no-picture'}${saved ? ' is-saved' : ''}`, 'data-id': s.id },
    h('a', { class: 'text-btn back', href: back.href }, icon(BACK), back.name),
    h('h1', { class: 'display', tabindex: '-1' }, s.title),
    h('div', { class: 'spread' },
      h('div', { class: 'side' },
        h('p', { class: 'standfirst' }, s.summary),
        h('div', { class: 'side-foot' },
          h('p', { class: 'source' }, byline(s)),
          s.who && h('p', { class: 'source who' }, s.who),
          h('div', { class: 'actions' },
            h('a', { class: 'solid-btn', ...toOriginal(s) }, h('span', {}, s.video ? 'Watch the video' : 'Open the article', icon(OUT))),
            h('button', { class: 'text-btn save', type: 'button', 'data-save': s.id, 'aria-pressed': String(!!saved), onclick: () => save(s) }, icon(BOOKMARK), h('span', { class: 'save-word' }, saved ? 'Saved' : 'Save')),
            shareButton(s, share)))),
      s.picture && picture(s.picture, base, 'reader', s.id),
      h('div', { class: 'body' },
        ...(s.body ?? []).map((p) => h('p', {}, p)),
        pictures.length > 0 && h('div', { class: `pair${pictures.length === 1 ? ' is-one' : ''}` }, ...pictures.map((p) => picture(p, base, 'pair'))),
        s.picture && !isArt(s.picture) && h('p', { class: 'source credit' }, credit))),
    next
      ? h('div', { class: `next${next.story.picture ? '' : ' no-picture'}` },
        next.story.picture && picture(next.story.picture, next.base, 'third', next.story.id),
        h('div', { class: 'words' }, h('p', { class: 'source' }, 'Next'), h('h2', { class: 'headline' }, h('a', { href: `#${next.story.id}` }, next.story.title))))
      : h('div', { class: 'next no-picture' }, h('div', { class: 'words' }, h('p', { class: 'source' }, 'Last story'), h('h2', { class: 'headline' }, h('a', { href: back.href }, `Back to ${back.name === 'Front page' ? 'the front page' : back.name}`)))));
}
