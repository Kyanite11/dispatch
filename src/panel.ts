import { clock, upcoming, when, type Edition } from './edition';
import { CLOSE, DOWN, h, hold, icon } from './dom';

const panel = document.querySelector<HTMLDialogElement>('#panel')!;
export const panelOpen = () => panel.open;

export function show(title: string, body: Node[]) {
  panel.replaceChildren(
    h('div', { class: 'panel-top' }, h('h2', { class: 'title', id: 'panel-title', tabindex: '-1', autofocus: true }, title),
      h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Close', onclick: closePanel }, icon(CLOSE))),
    h('div', { class: 'panel-body' }, ...body));
  if (panel.open) return;
  hold(true);
  panel.style.translate = '';
  panel.showModal();
}

export function closePanel() { if (panel.open) panel.close(); }

panel.addEventListener('close', () => hold(false));
panel.addEventListener('click', (e) => { if (e.target === panel) closePanel(); });

/* On a phone the panel comes up from the bottom, and can be pulled back down by its top. */
let from: { y: number; t: number } | null = null;
panel.addEventListener('pointerdown', (e) => {
  if (innerWidth >= 700 || !(e.target as Element).closest('.panel-top') || (e.target as Element).closest('button')) return;
  from = { y: e.clientY, t: e.timeStamp };
  panel.setPointerCapture(e.pointerId);
  panel.classList.add('is-dragged');
});
panel.addEventListener('pointermove', (e) => {
  if (!from) return;
  const d = e.clientY - from.y;
  panel.style.translate = `0 ${d > 0 ? d : d / 8}px`; // resists being pulled up
});
const drop = (e: PointerEvent) => {
  if (!from) return;
  const d = e.clientY - from.y, speed = d / Math.max(1, e.timeStamp - from.t);
  from = null;
  panel.classList.remove('is-dragged');
  if (d > 120 || (d > 16 && speed > 0.4)) closePanel();
  panel.style.translate = '';
};
panel.addEventListener('pointerup', drop);
panel.addEventListener('pointercancel', drop);

/* ---------- Help ---------- */

const editorName = (id: string) => {
  const n = id.replace(/^claude-(\w+)-(\d+)-(\d+)$/, 'Claude $1 $2.$3').replace(/-/g, ' ');
  return n.replace(/\b[a-z]/g, (c) => c.toUpperCase());
};

export function openHelp(e: Edition) {
  const made = new Date(e.publishedAt), next = upcoming(e);
  const pairs = (list: [string, string][], kind = '') => h('dl', { class: kind }, ...list.flatMap(([a, b]) => [h('dt', {}, a), h('dd', {}, b)]));
  show('How Dispatch works', [
    h('p', {}, `Dispatch is a collection of news and essays about AI, design and engineering. Each edition has 12 to 15 stories, with a short summary of each one and a link to the original.`),
    ...(next ? [h('p', {}, `A new edition comes out every Tuesday and Friday morning, and the next one is on ${next.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}.`)] : []),
    h('h3', {}, 'Why I made it'),
    h('p', {}, 'There’s so much good work happening in design and AI right now. I follow a lot of brilliant people on X and LinkedIn, but those apps are hard to pull away from, and it’s easy to miss the things I’d want to read in between everything else. I wanted one calm place to keep up with all of it without the clickbait and noise, where the news sits next to essays by designers and engineers I admire.'),
    h('p', { class: 'quiet by' }, 'Stefan Tilke'),
    h('h3', {}, 'Finding your way around'),
    pairs([
      ['Sections', 'The front page has a bit of everything, with the more technical stories as a list at the end. AI, Design and Engineering each have a page of their own, and a story can be in two of them.'],
      ['Shelf', 'Older essays that are still worth reading, picked by hand. You can look through them by subject or by person.'],
      ['Reading', 'Click a story for a short summary, and then open the article or the video, which comes up on its own site in a new tab.'],
      ['Saving', 'Click the bookmark to keep a story. It stays in this browser until you remove it, so it won’t show up on your other devices. On an iPhone, add Dispatch to your Home Screen, or Safari may clear your saved stories after a week without a visit.'],
      ...(e.past ? [['Past editions', `The last ${e.past} are linked at the bottom of the page, without their pictures.`] as [string, string]] : []),
      ['Feed', 'If you use a feed reader, add dispatch’s feed.xml and new editions will show up there.'],
      ['Color', 'The half circle at the top right changes the color of the paper and switches between light and dark.'],
    ], 'guide'),
    h('h3', {}, 'How an edition is made'),
    h('p', {}, `A script checks about ${Math.round(e.sources.length / 10) * 10} sites and channels for anything new, all picked by hand. An AI editor reads what it finds, goes through the videos, picks the stories and writes the summaries.`),
    pairs([
      ['Edition', `No. ${e.number}`],
      ['Published', `${when(e.publishedAt).replace(/^./, (c) => c.toUpperCase())} at ${clock(made)}`],
      ['Edited by', editorName(e.editor)],
      ['Stories read', String(e.scanned)],
      ['Stories kept', String(e.items.length)],
    ]),
    h('div', { class: 'keys' }, h('h3', {}, 'Keyboard'), pairs([['J and K', 'Next and previous story'], ['O', 'Open it, then the original'], ['S', 'Save it'], ['Esc', 'Back'], ['?', 'This page']])),
    h('details', { class: 'fold-list' }, h('summary', {}, h('span', {}, `All ${e.sources.length} sources`), icon(DOWN)),
      h('p', { class: 'quiet' }, 'With how many new stories each one had.'),
      pairs([...e.sources].sort((a, b) => b.read - a.read || a.name.localeCompare(b.name)).map((s) => [s.name, String(s.read)]))),
    h('p', { class: 'quiet' }, 'Dispatch has no ads and doesn’t track you. The fonts are Archivo and Hanken Grotesk.'),
  ]);
}
