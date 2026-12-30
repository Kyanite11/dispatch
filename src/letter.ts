import { calm, h, hold } from './dom';
import { store } from './store';

const letter = document.querySelector<HTMLDialogElement>('#letter')!;
export const letterOpen = () => letter.open;
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Shown once, on a first visit: a letter that unfolds, and goes away into the help button. */
export async function openLetter() {
  const row = (a: string, b: string) => [h('dt', {}, a), h('dd', {}, b)];
  const fold = (name: string, ...inside: Node[]) => h('div', { class: `fold ${name}` }, h('div', { class: 'face' }, ...inside), h('div', { class: 'back', 'aria-hidden': 'true' }));
  const page = h('div', { class: 'letter-page' },
    fold('top',
      h('h2', { class: 'letter-title', id: 'letter-title', tabindex: '-1', autofocus: true }, 'Welcome to Dispatch'),
      h('p', {}, 'A collection of news and essays about AI, design and engineering, out every Tuesday and Friday morning.')),
    fold('mid', h('dl', {},
      ...row('Read', 'Click any story for a short summary and a link to the original.'),
      ...row('Shelf', 'Older essays that are still worth reading, picked by hand.'),
      ...row('Save', 'Click the bookmark to keep a story in this browser.'))),
    fold('low',
      h('button', { class: 'solid-btn', type: 'button', onclick: () => leave() }, 'Read the edition'),
      h('p', { class: 'source' }, 'Made by ', h('a', { href: 'https://stefantilke.com' }, 'Stefan Tilke'))));
  letter.replaceChildren(page);
  hold(true);
  letter.showModal();
  if (!calm()) await pause(560);
  page.classList.add('is-open');
}

let leaving = false;
async function leave() {
  if (leaving) return;
  leaving = true;
  store.met();
  const page = letter.querySelector<HTMLElement>('.letter-page')!;
  const help = document.querySelector<HTMLElement>('#help')!;
  if (!calm()) {
    // Folds itself up again and goes to where it can be found later.
    page.classList.add('is-closing');
    page.classList.remove('is-open');
    letter.classList.add('is-leaving');
    const a = page.getBoundingClientRect(), b = help.getBoundingClientRect();
    const x = b.left + b.width / 2 - (a.left + a.width / 2), y = b.top + b.height / 2 - (a.top + a.height / 2);
    await page.animate([
      { translate: '0 0', scale: 1, opacity: 1 },
      { opacity: 1, offset: 0.8 },
      { translate: `${x}px ${y}px`, scale: 0.05, opacity: 0 },
    ], { duration: 620, delay: 160, easing: 'cubic-bezier(0.6, 0, 0.2, 1)', fill: 'forwards' }).finished;
    help.classList.add('is-arrived');
    setTimeout(() => help.classList.remove('is-arrived'), 900);
  }
  letter.close();
  letter.replaceChildren();
  letter.classList.remove('is-leaving');
  hold(false);
  leaving = false;
}
letter.addEventListener('cancel', (e) => { e.preventDefault(); leave(); });
letter.addEventListener('click', (e) => { if (e.target === letter) leave(); });
