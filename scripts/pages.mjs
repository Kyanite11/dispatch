// Pages made from an edition when Dispatch is built, and served as they are:
//   feed.xml       one entry per edition, for feed readers
//   s/<id>.html    a story's own address, so a link to it shows its title and picture when it's shared
//   s/<id>.jpg     that picture, in the shape previews use
// And the copy of the edition inside index.html, so a visitor has the stories whatever else fails.
import { readFile } from 'node:fs/promises';
import sharp from 'sharp';

/** Previews and feeds need whole addresses. Set SITE when Dispatch is published somewhere else. */
const SITE = process.env.SITE ?? 'https://kyanite11.github.io/dispatch/';
const json = async (p, or) => { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return or; } };
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const storyPage = (s, picture) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(s.title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(s.summary)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="Dispatch">
<meta property="og:title" content="${esc(s.title)}"><meta property="og:description" content="${esc(s.summary)}">
<meta property="og:url" content="${SITE}s/${s.id}.html"><meta property="og:image" content="${SITE}${picture}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<script>location.replace('../#${s.id}')</script></head>
<body><p><a href="../#${s.id}">${esc(s.title)}</a></p></body></html>
`;

const feed = (editions) => `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
<title>Dispatch</title><subtitle>News and essays about AI, design and engineering</subtitle>
<id>${SITE}</id><link href="${SITE}"/><link rel="self" href="${SITE}feed.xml"/><updated>${editions[0].publishedAt}</updated><author><name>Dispatch</name></author>
${editions.slice(0, 20).map((e) => `<entry><title>${esc(e.items[0].title)}, and ${e.items.length - 1} more</title><id>${SITE}#edition-${e.number}</id><link href="${SITE}"/><updated>${e.publishedAt}</updated>
<content type="html">${esc(e.items.map((s) => `<h3><a href="${SITE}s/${s.id}.html">${esc(s.title)}</a></h3><p>${esc(s.summary)}</p><p>${esc(s.source)}</p>`).join('\n'))}</content></entry>`).join('\n')}
</feed>
`;

/** Whether an edition can be shown. The page asks the same before it uses one (src/edition.ts). */
export const whole = (e) => e?.items?.length >= 6 && e.items.every((s) => s.id && s.title && s.summary && s.body?.length && /^https?:/.test(s.url));

/** index.html with the edition in it twice: as data for the page, and as a plain list for when the page's own code can't run. */
export async function withCopy(html, dir = 'public') {
  const edition = await json(`${dir}/edition.json`, null);
  if (!whole(edition)) throw new Error('public/edition.json is not a whole edition, so nothing is published and the last site stays up.');
  const now = open(edition);
  const list = `<div class="plain"><h1 class="plate">Dispatch</h1>${now.items.map((s) => `<article><h2 class="title"><a href="${esc(s.url)}">${esc(s.title)}</a></h2><p>${esc(s.summary)}</p><p class="from">${esc(s.source)}</p></article>`).join('')}</div>`;
  const data = `<script type="application/json" id="copy">${JSON.stringify(edition).replace(/</g, '\\u003c')}</script>`;
  return html.replace('<main class="wrap" id="edition"></main>', () => `<main class="wrap" id="edition">${list}</main>`).replace('</body>', () => `${data}\n</body>`);
}

/** What readers see right now: an edition made ahead, or the one before it. */
const open = (e) => (e?.before && new Date(e.publishedAt) > new Date() ? e.before : e);

/** Address to a function that makes the page. */
export async function pages(dir = 'public') {
  const edition = await json(`${dir}/edition.json`, null), past = await json(`${dir}/past.json`, []), out = new Map();
  if (!edition) return out;
  const now = open(edition);
  out.set('feed.xml', () => feed([now, ...past.filter((e) => e.number < now.number)]));
  for (const s of [...past.flatMap((e) => e.items), ...(edition.before?.items ?? []), ...edition.items]) {
    out.set(`s/${s.id}.html`, () => storyPage(s, s.picture ? `s/${s.id}.jpg` : 'share.jpg'));
    if (s.picture) out.set(`s/${s.id}.jpg`, () => sharp(`${dir}/${s.picture.path}-1600.webp`).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82 }).toBuffer());
  }
  return out;
}
