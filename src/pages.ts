import { day, FRONTS, type Edition, type Essay, type Past, type Person, type Story } from './edition';
import { h, safe, site } from './dom';
import type { Size } from './story';

type Put = (s: Story, size: Size) => Node;
const masthead = (name: string, ...about: (Node | string)[]) => h('div', { class: 'masthead' }, h('h1', { class: 'plate' }, name), ...about);
export const group = (name: string, list: Story[], put: Put, size: Size = 'brief') => h('section', { class: 'briefs' }, h('h2', { class: 'title' }, name), h('div', {}, ...list.map((s) => put(s, size))));

/** The Shelf can be read by subject or by person. */
const views = (now: 'Shelf' | 'People', essays: number, people: number) => h('div', { class: 'views' },
  ...([['Shelf', `${essays} essays`], ['People', `${people} people`]] as const).map(([f, words]) => h('a', { class: 'text-btn', href: `#${FRONTS[f].slug}`, 'aria-current': f === now && 'page' }, words)));

const names = (shelf: Essay[]) => new Set(shelf.map((e) => e.source)).size;

export const shelfPage = (shelf: Essay[], put: Put) => [
  masthead(FRONTS.Shelf.name, views('Shelf', shelf.length, names(shelf))),
  ...[...new Set(shelf.map((e) => e.group))].map((g) => group(g, shelf.filter((e) => e.group === g), put))];

/** Everyone with an essay on the shelf, what they are known for, and what to read. */
export const peoplePage = (people: Person[], shelf: Essay[], link: (s: Story, on?: Node | string) => Node) => [
  masthead(FRONTS.Shelf.name, views('People', shelf.length, names(shelf))),
  h('div', {}, ...people.map((p) => h('section', { class: 'person' },
    h('h2', { class: 'title' }, p.name),
    h('p', {}, p.about, h('br'), h('a', { class: 'text-btn site', href: safe(p.url), target: '_blank', rel: 'noopener' }, site(p.url))),
    h('ul', {}, ...shelf.filter((e) => e.source === p.name).map((e) => h('li', {}, link(e), e.year ? h('span', { class: 'source' }, `, ${e.year}`) : null))))))];

/** Two editions can come out on one day. */
const partOfDay = (at: string) => { const h = new Date(at).getHours(); return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening'; };

/** Earlier editions, as words. */
export const pastPage = (past: Past[], put: Put) => [
  masthead(FRONTS.Past.name, h('p', {}, past.length === 1 ? 'The one before this' : `The last ${past.length}`)),
  ...past.map((e) => group(`${day(e.publishedAt)}, ${partOfDay(e.publishedAt)}`, e.items, put, 'line'))];

/** How much of an edition is left. */
export function left(all: Story[], unread: Story[], minutes: (l: Story[]) => number) {
  if (!unread.length) return `You’ve read all ${all.length} stories`;
  return unread.length === all.length ? `${all.length} stories, ${minutes(all)} minutes` : `${unread.length} left to read, ${minutes(unread)} minutes`;
}

export const missed = (n: number, e: Edition) => (n && e.past ? h('a', { class: 'text-btn', href: '#past' }, n === 1 ? 'One edition since your last visit' : `${Math.min(n, e.past)} editions since your last visit`) : null);
