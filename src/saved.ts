import { h } from './dom';
import { store, type Saved } from './store';
import { keptRow } from './story';

const FEW = 8; // up to here you can see them all, so there is nothing to search
const asLinks = (list: Saved[]) => list.map((s) => `- [${s.title.replace(/([[\]])/g, '\\$1')}](${s.url}) (${s.source})`).join('\n');
const thisYear = new Intl.DateTimeFormat('en-US', { month: 'long' }), before = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });
const month = (s: Saved) => {
  if (!s.savedAt) return 'Earlier';
  const d = new Date(s.savedAt);
  return (d.getFullYear() === new Date().getFullYear() ? thisYear : before).format(d);
};

/** Everything someone saved, newest first, by month. With more than a few there is a search. */
export function savedList(save: (s: Saved) => void, say: (words: string) => void): Node[] {
  const list = store.saved();
  if (!list.length) return [h('section', { class: 'briefs' }, h('div', { class: 'kept' }, h('p', { class: 'standfirst' }, 'Nothing here yet. Click the bookmark on any story or essay to keep it.')))];

  const months = new Map<string, Saved[]>();
  for (const s of list) { const m = month(s); months.set(m, [...(months.get(m) ?? []), s]); }
  const groups = [...months].map(([name, saved]) => {
    const rows = saved.map((s) => ({ el: keptRow(s, () => save(s)), words: `${s.title} ${s.source} ${s.summary}`.toLowerCase() }));
    return { el: h('section', { class: 'briefs' }, h('h2', { class: 'title' }, name), h('div', { class: 'kept' }, ...rows.map((r) => r.el))), rows };
  });

  const none = h('p', { class: 'standfirst', hidden: true });
  const find = h('input', { type: 'search', class: 'find', placeholder: 'Search what you saved', 'aria-label': 'Search what you saved', autocomplete: 'off', spellcheck: 'false', oninput: () => {
    const wanted = find.value.toLowerCase().split(/\s+/).filter(Boolean);
    let left = 0;
    for (const g of groups) {
      for (const r of g.rows) { r.el.hidden = !wanted.every((w) => r.words.includes(w)); if (!r.el.hidden) left++; }
      g.el.hidden = g.rows.every((r) => r.el.hidden);
    }
    none.hidden = left > 0;
    none.textContent = left ? '' : `Nothing you saved mentions “${find.value.trim()}”.`;
    say(`${left} found`);
  } });

  const copy = h('button', { class: 'solid-btn', type: 'button' }, h('span', {}, 'Copy all as links'), h('span', { 'aria-hidden': 'true' }, 'Copied'));
  let timer = 0;
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(asLinks(store.saved())); } catch { return; }
    copy.classList.add('is-done');
    say('Copied');
    clearTimeout(timer);
    timer = setTimeout(() => copy.classList.remove('is-done'), 1600);
  });

  return [
    ...(list.length > FEW ? [h('div', { class: 'briefs finder' }, h('div', { class: 'kept' }, find, none))] : []),
    ...groups.map((g) => g.el),
    h('div', { class: 'briefs' }, h('div', { class: 'kept keep-note' }, copy, h('p', { class: 'quiet' }, 'Saved stories stay in this browser until you remove them.'))),
  ];
}
