import '@fontsource-variable/archivo/standard.css';
import '@fontsource-variable/hanken-grotesk/wght.css';
import './style.css';
import { midnight, upcoming, FRONTS, loadEdition, loadPast, loadPeople, loadShelf, minutes, SECTIONS, type Edition, type Essay, type Front, type Past, type Person, type Story } from './edition';
import { rows } from './layout';
import { store, type Saved } from './store';
import { calm, h, HELP, icon } from './dom';
import { card, link, prepare, reader, type Size } from './story';
import { group, left, missed, pastPage, peoplePage, shelfPage } from './pages';
import { closePanel, openHelp, panelOpen, show } from './panel';
import { savedList } from './saved';
import { letterOpen, openLetter } from './letter';
import { lookOpen, setUpLook } from './look';

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const main = $('#edition'), nav = $('.sections'), end = $('.end'), say = $('#say'), sheet = $('.sheet');
const root = document.documentElement;

let edition: Edition;
let shelf: Essay[] = [];
let people: Person[] = [], past: Past[] = [];
let behind = 0; // editions that came out since the last visit
let base = document.baseURI;

/* ---------- Where we are ---------- */

type Place = { front: Front } | { story: Story; base: string };
let place: Place = { front: 'All' };
let list: Front = 'All'; // the page a story was opened from, which is where Back goes
const scrolls = new Map<Front, number>();

const inEdition = (id: string) => edition.items.find((s) => s.id === id);
const storiesOf = (f: Front): Story[] => {
  if (f === 'Saved') return store.saved().filter((s) => s.body);
  if (f === 'Past') return past.flatMap((e) => e.items);
  const all = f === 'All' ? edition.items : edition.items.filter((s) => s.section === f || s.also === f);
  // In the order they appear: pictures first, then the ones that are only words.
  const shown = (s: Story) => !!s.picture && !(f === 'All' && s.front === false);
  return [...all.filter(shown), ...all.filter((s) => !shown(s))];
};
/** A saved story may come from an edition that is gone, and knows where its pictures are. */
const baseOf = (s: Story) => (inEdition(s.id) ? base : (s as Saved).base ?? base);
const hrefOf = (f: Front) => (FRONTS[f].slug ? `#${FRONTS[f].slug}` : './');

const inPast = (id: string) => past.flatMap((e) => e.items).find((s) => s.id === id);

function where(): Place {
  const hash = decodeURIComponent(location.hash.slice(1));
  const front = (Object.keys(FRONTS) as Front[]).find((f) => FRONTS[f].slug === hash);
  if (front) return { front: ((front === 'Shelf' || front === 'People') && !shelf.length) || (front === 'Past' && !past.length) ? 'All' : front };
  const now = inEdition(hash), kept = store.find(hash), s = now ?? (kept?.body ? kept : inPast(hash));
  return s ? { story: s, base: now ? base : (s as Saved).base ?? base } : { front: 'All' };
}

/** Some pages need a file that isn't fetched until someone goes there. */
async function fetchFor() {
  const hash = decodeURIComponent(location.hash.slice(1));
  if (hash === FRONTS.People.slug && !people.length) people = await loadPeople(base);
  const known = !hash || Object.values(FRONTS).some((f) => f.slug === hash && f !== FRONTS.Past) || inEdition(hash) || store.find(hash) || shelf.some((e) => e.id === hash);
  if (!known && edition.past && !past.length) past = (await loadPast(base)).filter((e) => e.number < edition.number);
}

/* ---------- Pages ---------- */

const wide = matchMedia('(min-width: 1100px)'), medium = matchMedia('(min-width: 700px)');

const put = (s: Story, size: Size) => card(s, size, base, save);
const masthead = (name: string, ...about: (Node | string | null)[]) => h('div', { class: 'masthead' }, h('h1', { class: 'plate' }, name), h('p', {}, ...about));

/** What the reader kept. Nobody else can see it. */
function savedPage() {
  const n = store.saved().length;
  main.replaceChildren(
    masthead(FRONTS.Saved.name, n ? `${n} ${n === 1 ? 'story' : 'stories'}` : ''),
    ...savedList(save, (words) => { say.textContent = words; }));
}

/** One of them comes along with every edition. */
function fromShelf() {
  const e = shelf.find((x) => x.id === edition.shelf) ?? shelf[edition.number % shelf.length];
  return e && h('section', { class: 'briefs from-shelf' },
    h('header', {}, h('h2', { class: 'title' }, 'From the shelf'), h('p', {}, h('a', { class: 'text-btn', href: hrefOf('Shelf') }, `All ${shelf.length} essays`))),
    put(e, 'essay'));
}

function frontPage(f: Front) {
  const all = storiesOf(f), inside = f === 'All' ? all.filter((s) => s.front === false) : [];
  const withPicture = all.filter((s) => s.picture && !inside.includes(s)), brief = all.filter((s) => !s.picture && !inside.includes(s));
  const [lead, ...rest] = withPicture;
  const n = edition.items.length, next = upcoming(edition);
  const across = wide.matches ? 3 : 2;
  const size: Record<number, Size> = { 1: 'wide', 2: across === 2 ? 'third' : 'half', 3: 'third' };
  main.replaceChildren(
    f === 'All' ? masthead('Dispatch', h('span', { class: 'left' }, left(all, all.filter((s) => !store.isRead(s.id)), minutes)), next && h('span', { class: 'coming' }, `Next edition ${next.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`), missed(behind, edition)) : masthead(FRONTS[f].name, `${all.length} of the ${n} stories in this edition`),
    ...(lead ? [put(lead, 'lead')] : []),
    ...(medium.matches ? rows(rest, across).map((r) => h('div', { class: 'row', 'data-n': String(r.length) }, ...r.map((s) => put(s, size[r.length])))) : rest.map((s) => put(s, 'third'))),
    ...(brief.length ? [group('More stories', brief, put)] : []),
    ...(inside.length ? [group(`More in ${SECTIONS.filter((x) => inside.some((s) => s.section === x)).join(' and ')}`, inside, put)] : []),
    ...(f === 'All' && shelf.length ? [fromShelf()] : []));
}

/** Every story has a small page of its own with a preview, made when Dispatch is built (scripts/pages.mjs). */
const addressOf = (s: Story) => (inEdition(s.id) || inPast(s.id) ? new URL(`s/${s.id}.html`, base).href : s.url);

function storyPage(s: Story, at: string) {
  const order = storiesOf(list), i = order.findIndex((x) => x.id === s.id);
  const next = i >= 0 ? order[i + 1] : undefined;
  main.replaceChildren(reader(s, at, save, { to: addressOf(s), done: (words) => { say.textContent = words; } }, { href: hrefOf(list), name: FRONTS[list].name }, next && { story: next, base: baseOf(next) }));
}

function render() {
  const story = 'story' in place ? place.story : null;
  root.dataset.view = story ? 'story' : 'front' in place && place.front === 'All' ? 'front' : 'section';
  setPaper();
  delete root.dataset.spot;
  if ('story' in place) storyPage(place.story, place.base);
  else if (place.front === 'Shelf') main.replaceChildren(...shelfPage(shelf, put));
  else if (place.front === 'People') main.replaceChildren(...peoplePage(people, shelf, link));
  else if (place.front === 'Past') main.replaceChildren(...pastPage(past, put));
  else if (place.front === 'Saved') savedPage();
  else frontPage(place.front);
  for (const a of nav.querySelectorAll<HTMLElement>('a')) {
    const on = a.dataset.section === (list === 'People' ? 'Shelf' : list) && !story;
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const kept = $('#open-saved');
  if (!story && list === 'Saved') kept.setAttribute('aria-current', 'page'); else kept.removeAttribute('aria-current');
  fetchRest();
  document.title = story ? `${story.title} | Dispatch` : list === 'All' ? 'Dispatch' : `${FRONTS[list].name} | Dispatch`;
}

/** Once the page is up and the browser has nothing to do, fetch the rest of its pictures, so none of them fade in while you scroll. */
function fetchRest() {
  if (list === 'Saved' || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
  const go = () => main.querySelectorAll<HTMLImageElement>('img[loading=lazy]').forEach((i) => { i.loading = 'eager'; });
  setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(go) : go()), 1200);
}

/** The browser's own bar takes the color of the paper. */
const tint = () => { $<HTMLMetaElement>('meta[name=theme-color]').content = getComputedStyle(sheet).backgroundColor; };
/** The front page is sky and each section has its own. A story stays on the paper you opened it from. */
const setPaper = () => { root.dataset.paper = store.paper() || FRONTS[list].paper; tint(); };

/* ---------- Moving between pages ---------- */

const cards = () => [...main.querySelectorAll<HTMLElement>('.story')].filter((el) => el.offsetParent);
const visible = (el: Element) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

function go(to: Place) {
  const from = place;
  if ('front' in from) scrolls.set(from.front, scrollY);
  const returning = 'story' in from && 'front' in to;
  const id = 'story' in to ? to.story.id : 'story' in from ? from.story.id : '';
  const run = () => {
    place = to;
    if ('front' in to) list = to.front;
    render();
    scrollTo({ top: returning ? scrolls.get(list) ?? 0 : 0, behavior: 'instant' });
    if ('story' in to) {
      store.markRead(to.story.id);
      main.querySelector<HTMLElement>('h1')!.focus({ preventScroll: true });
    } else if (returning) main.querySelector<HTMLElement>(`[data-id="${id}"] a`)?.focus({ preventScroll: true });
    scrolled();
  };
  // The picture already on screen stands in until the larger one has arrived.
  const seen = id && 'story' in to ? main.querySelector<HTMLImageElement>(`[data-pic="${id}"] img`)?.currentSrc : '';
  if (calm() || !document.startViewTransition) return run();
  // Into and out of a story, its picture is the one thing that travels.
  const name = () => {
    const p = id && [...main.querySelectorAll<HTMLElement>(`[data-pic="${id}"]`)].find(visible);
    if (p) p.style.viewTransitionName = 'picture';
    return p;
  };
  const clear = () => main.querySelectorAll<HTMLElement>('.picture').forEach((el) => { el.style.viewTransitionName = ''; });
  const travels = name(); // only a picture that is on screen before and after can travel
  root.dataset.move = travels && 'story' in to ? 'story' : 'page';
  root.style.setProperty('--was', getComputedStyle(sheet).backgroundColor);
  const t = document.startViewTransition(async () => {
    clear();
    run();
    const p = travels && name();
    if (p && seen) p.style.backgroundImage = `url("${seen}")`;
    // Pictures that are ready within a blink arrive with the page instead of after it.
    // One that already has a stand-in never holds it up.
    const ready = [...main.querySelectorAll('img')].filter((i) => visible(i) && !(seen && i.parentElement === p)).map((i) => i.decode().catch(() => {}));
    await Promise.race([Promise.all(ready), new Promise((r) => setTimeout(r, 80))]);
  });
  watch(t);
  t.finished.finally(() => { if (!moving) clear(); }); // unless the next one has begun, which needs its names
}

/* While something moves the browser can't tell what is under the pointer. Pressing ends the movement,
   and the click goes to whatever is there, so nobody ever waits for it to finish. */
let moving: ViewTransition | undefined, pressed = false;
const watch = (t: ViewTransition) => { moving = t; t.ready.catch(() => {}); /* cut short before it began, which is fine */ t.finished.finally(() => { if (moving === t) moving = undefined; }); };
addEventListener('pointerdown', (e) => { pressed = !!moving && e.detail < 2; if (pressed) moving!.skipTransition(); }, true);
addEventListener('click', (e) => {
  if (!pressed || e.target !== root || e.detail > 1) return;
  pressed = false;
  document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('a, button')?.click();
});

const same = (a: Place, b: Place) => ('story' in a && 'story' in b ? a.story.id === b.story.id : 'front' in a && 'front' in b && a.front === b.front);
history.scrollRestoration = 'manual';
async function arrive() {
  if (!edition) return;
  closePanel();
  await fetchFor();
  const to = where();
  if (!same(to, place)) go(to);
}
addEventListener('popstate', arrive);
/** The front page lives at the bare address, so its links are handled here. */
addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button || a.target) return;
  if (a.getAttribute('href') === './') {
    e.preventDefault();
    if (location.hash) { history.pushState(null, '', location.pathname + location.search); dispatchEvent(new PopStateEvent('popstate')); }
    else scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' });
  } else if (a.hash && a.hash === location.hash) scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' });
});

function sections() {
  const have: Front[] = ['All', ...SECTIONS.filter((s) => edition.items.some((i) => i.section === s || i.also === s))];
  if (shelf.length) have.push('Shelf');
  nav.replaceChildren(...have.map((f) => h('a', { class: 'text-btn', href: hrefOf(f), 'data-section': f }, FRONTS[f].name)));
  const date = new Date(edition.publishedAt);
  const words = (d: Date) => [h('span', { class: 'weekday' }, `${d.toLocaleDateString('en-US', { weekday: 'long' })}, `), d.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })];
  const next = upcoming(edition);
  $('.date').replaceChildren(h('span', {}, ...words(date)), ...(next ? [h('span', { class: 'coming' }, 'Next edition ', ...words(next))] : []));
}

function ending() {
  const next = upcoming(edition), now = new Date();
  const days = next && Math.round((midnight(next) - midnight(now)) / 864e5);
  const day = next && (days === 0 ? 'later today' : days === 1 ? 'tomorrow' : `on ${next.toLocaleDateString('en-US', { weekday: 'long' })}`);
  end.replaceChildren(h('div', { class: 'wrap' },
    h('p', { class: 'goodbye' }, h('span', {}, 'You’re caught up.'), day && ' ', day && h('span', {}, `See you ${day}.`)),
    h('div', { class: 'colophon' },
      h('p', {}, `Edition ${edition.number}, ${new Date(edition.publishedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}`),
      h('p', {}, h('button', { class: 'text-btn', type: 'button', onclick: () => openHelp(edition) }, 'How Dispatch works'), edition.past ? h('a', { class: 'text-btn', href: '#past' }, 'Past editions') : null),
      h('p', {}, 'Made by ', h('a', { class: 'text-btn', href: 'https://stefantilke.com' }, 'Stefan Tilke')))));
}

/* ---------- Saving ---------- */

function save(s: Story) {
  const at = 'story' in place && place.story.id === s.id ? place.base : base;
  const on = store.toggle(s, (s as Saved).base ?? at, (s as Saved).savedAt);
  if (on === 'full') return show('There’s no room left', [h('p', {}, 'This browser can’t keep any more stories for Dispatch. Remove a few you’re done with, and then save this one.')]);
  reflect();
  say.textContent = on ? 'Saved' : 'Removed from saved';
}

/** Bring the page in line with what is stored. */
function reflect() {
  for (const b of document.querySelectorAll<HTMLElement>('[data-save]')) {
    const on = store.isSaved(b.dataset.save!);
    b.setAttribute('aria-pressed', String(on));
    b.closest('[data-id]')!.classList.toggle('is-saved', on);
    const word = b.querySelector('.save-word');
    if (word) word.textContent = on ? 'Saved' : 'Save';
  }
  const n = store.saved().length;
  $('.count').textContent = n ? String(n) : '';
  $('#open-saved').setAttribute('aria-label', n ? `Saved, ${n}` : 'Saved');
}

/* ---------- Keyboard ---------- */

const here = () => main.querySelector<HTMLElement>('.is-here');

function step(by: 1 | -1) {
  const all = cards(), now = here();
  // Start from what is on screen, not from the top.
  const i = now ? all.indexOf(now) + by : all.findIndex((el) => el.getBoundingClientRect().bottom > innerHeight * 0.25);
  const next = all[i];
  if (!next) {
    if (by === 1 && now) { rest(); scrollTo({ top: document.body.scrollHeight, behavior: calm() ? 'instant' : 'smooth' }); }
    return;
  }
  now?.classList.remove('is-here');
  next.classList.add('is-here');
  root.dataset.spot = '';
  next.querySelector('a')!.focus({ preventScroll: true });
  const r = next.getBoundingClientRect();
  const top = scrollY + r.top - 72 - Math.max(24, (innerHeight - 72 - r.height) / 2);
  if (r.top < 88 || r.bottom > innerHeight - 24) scrollTo({ top, behavior: calm() ? 'instant' : 'smooth' });
}

function rest() {
  here()?.classList.remove('is-here');
  delete root.dataset.spot;
}

/** In a story, J and K turn to the next and previous one. */
function turn(by: 1 | -1, id: string) {
  const order = storiesOf(list), to = order[order.findIndex((s) => s.id === id) + by];
  if (to) location.hash = to.id;
}

addEventListener('keydown', (e) => {
  if ((e.target as Element).matches('input')) return; // someone is typing
  if (e.metaKey || e.ctrlKey || e.altKey || !edition || panelOpen() || letterOpen() || lookOpen()) return;
  const key = e.key.toLowerCase();
  if (key === '?') openHelp(edition);
  else if ('story' in place) {
    const s = place.story;
    if (key === 'escape') main.querySelector<HTMLElement>('.back')!.click();
    else if (key === 'j') turn(1, s.id);
    else if (key === 'k') turn(-1, s.id);
    else if (key === 's') save(s);
    else if (key === 'o') main.querySelector<HTMLElement>('.solid-btn')!.click();
    else return;
  } else {
    const at = here();
    if (key === 'j') step(1);
    else if (key === 'k') step(-1);
    else if (key === 'escape') rest();
    else if (key === 's' && at) at.querySelector<HTMLElement>('.save')!.click();
    else if (key === 'o' && at) at.querySelector('a')!.click();
    else return;
  }
  e.preventDefault();
});
let px = 0, py = 0;
addEventListener('pointermove', (e) => {
  // Scrolling under a still mouse also fires this, so look for real movement.
  if (Math.abs(e.screenX - px) + Math.abs(e.screenY - py) > 6 && root.dataset.spot !== undefined) {
    rest();
    // Back to the mouse, so the focus ring shouldn't stay behind on the last headline.
    (document.activeElement as HTMLElement | null)?.blur();
  }
  px = e.screenX; py = e.screenY;
}, { passive: true });

/* ---------- Paper and light ---------- */

function recolor(change: () => void) {
  const set = () => { change(); setPaper(); };
  if (calm() || !document.startViewTransition) return set();
  root.dataset.move = 'color';
  watch(document.startViewTransition(set));
}
const theme = (t: 'light' | 'dark') => recolor(() => { root.dataset.theme = t; });
setUpLook(recolor);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => { if (!store.theme()) theme(e.matches ? 'dark' : 'light'); });

/* ---------- Start ---------- */

const scrolled = () => {
  const plate = main.querySelector('.plate');
  root.classList.toggle('is-past-name', !plate || plate.getBoundingClientRect().bottom < 72);
  root.classList.toggle('is-at-end', root.dataset.view !== 'story' && scrollY > document.body.scrollHeight - innerHeight - end.offsetHeight / 2);
};
addEventListener('scroll', scrolled, { passive: true });

$('#help').append(icon(HELP));
$('#help').addEventListener('click', () => edition && openHelp(edition));
addEventListener('storage', () => { if (edition) reflect(); });
for (const q of [wide, medium]) q.addEventListener('change', () => { if (edition) { closePanel(); render(); } });
main.addEventListener('pointerover', (e) => {
  const s = inEdition((e.target as Element).closest<HTMLElement>('.story')?.dataset.id ?? '');
  if (s) prepare(s, base);
});

const fonts = Promise.all(['680 24px "Archivo Variable"', '400 16px "Hanken Grotesk Variable"'].map((f) => document.fonts.load(f)));
let loaded = false;
const plain = main.querySelector('.plain'); // the stories as a list, already in the page
try {
  ({ edition, base } = await loadEdition());
  shelf = await loadShelf(base);
  behind = store.missed(edition.number);
  sections();
  await fetchFor();
  place = where();
  if ('front' in place) list = place.front; else store.markRead(place.story.id);
  render();
  ending();
  reflect();
  loaded = true;
} catch {
  if (plain) main.replaceChildren(plain);
  else main.replaceChildren(h('div', { class: 'failed' }, h('h1', { class: 'headline' }, 'The edition didn’t load.'),
    h('p', {}, 'Check your connection. ', h('button', { class: 'text-btn', type: 'button', onclick: () => location.reload() }, 'Try again'))));
}
await Promise.race([fonts, new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
scrolled();
root.classList.add('is-ready');
if (loaded && !store.hasMet() && 'front' in place) openLetter();

if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
