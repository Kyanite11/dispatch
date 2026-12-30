import { FRONTS } from './edition';
import { h } from './dom';
import { store } from './store';

const look = document.querySelector<HTMLElement>('#look')!, button = document.querySelector<HTMLElement>('#theme')!;
export const lookOpen = () => look.matches(':popover-open');

const PAPERS = [['', 'By section'], ['stone', 'Stone'], ['steel', 'Steel'], ['clay', 'Clay'], ['olive', 'Olive'], ['manila', 'Manila'], ['newsprint', 'Newsprint']];

/** A small sheet under the button: the color of the paper, and light or dark. The page changes as you choose. */
export function setUpLook(recolor: (change: () => void) => void) {
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const choice = (name: string, on: boolean, swatch: Node | null, pick: () => void) =>
    h('button', { type: 'button', role: 'radio', 'aria-checked': String(on), onclick: (e) => {
      for (const b of (e.currentTarget as Element).parentElement!.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
      recolor(pick);
    } }, swatch, h('span', {}, name));
  const swatch = (paper: string) => (paper ? h('i', { 'data-paper': paper }) : h('i', { class: 'is-each' }, ...(['All', 'AI', 'Design', 'Engineering'] as const).map((f) => FRONTS[f]).map((f) => h('i', { 'data-paper': f.paper }))));

  button.addEventListener('click', () => {
    look.style.setProperty('--from-right', `${Math.max(16, document.documentElement.clientWidth - button.getBoundingClientRect().right)}px`);
    look.replaceChildren(
      h('div', { role: 'radiogroup', 'aria-label': 'Color of the paper' }, ...PAPERS.map(([p, name]) => choice(name, store.paper() === p, swatch(p), () => store.setPaper(p)))),
      h('div', { class: 'lights', role: 'radiogroup', 'aria-label': 'Light or dark' }, ...(['light', 'dark'] as const).map((t) =>
        choice(t === 'light' ? 'Light' : 'Dark', dark() === (t === 'dark'), null, () => { store.setTheme(t); document.documentElement.dataset.theme = t; }))));
  });
  addEventListener('resize', () => { if (lookOpen()) look.hidePopover(); });
}
