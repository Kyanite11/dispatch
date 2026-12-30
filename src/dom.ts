type Child = Node | string | null | undefined | false;
type Props = Record<string, string | boolean | ((e: Event) => void) | undefined>;

/** Small element builder. Text always goes in as text, never as markup. */
export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === false) continue;
    if (typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.filter((c): c is Node | string => !!c));
  return el;
}

export function icon(d: string) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  return t.content.firstElementChild!;
}
export const BOOKMARK = 'M7 4.75h10v14.5l-5-3.75-5 3.75z';
export const BACK = 'M14.5 6l-6 6 6 6';
export const HELP = 'M9 9.25a3 3 0 1 1 4.4 2.65c-.9.5-1.4 1.1-1.4 2.1v.25M12 17.4v.1';
export const OUT = 'M10 6.5H6.5v11h11V14M13 5.5h5.5V11M18 6l-7 7';
export const SHARE = 'M12 14.5v-10M8.25 8L12 4.25 15.75 8M7.5 11.25H5.75v8h12.5v-8H16.5';
export const DOWN = 'M7 10l5 5 5-5';
export const CLOSE = 'M6.5 6.5l11 11M17.5 6.5l-11 11';

/** Only http links ever become links. */
export const safe = (url: string) => (/^https?:\/\//i.test(url) ? url : '#');
/** The name of a site, the way people say it. */
export const site = (url: string) => (safe(url) === '#' ? '' : new URL(url).host.replace(/^www\./, ''));
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Hold the page still without it jumping sideways when the scrollbar goes. */
export function hold(on: boolean) {
  const root = document.documentElement;
  if (on === root.classList.contains('is-held')) return; // something opened on top of something open
  root.style.setProperty('--beside', on ? `${innerWidth - root.clientWidth}px` : '0px'); // the room the scrollbar had
  root.classList.toggle('is-held', on);
}
