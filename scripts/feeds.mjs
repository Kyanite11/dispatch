import { XMLParser } from 'fast-xml-parser';
import { SOURCES, TALK } from './sources.mjs';
import { canonical, decode, get, idOf, plain, pool } from './lib.mjs';

const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: false, cdataPropName: '#cdata' });
const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
const text = (v) => (v == null ? '' : typeof v === 'object' ? String(v['#cdata'] ?? v['#text'] ?? '') : String(v));

function parseFeed(body) {
  const doc = xml.parse(body);
  const entries = list(doc.rss?.channel?.item ?? doc.feed?.entry);
  return entries.map((e) => {
    const links = list(e.link);
    const link = typeof links[0] === 'object' && links[0]['@href']
      ? (links.find((l) => !l['@rel'] || l['@rel'] === 'alternate') ?? links[0])['@href']
      : text(links[0]) || text(e.guid);
    const html = decode([e.description, e.summary, e['content:encoded'], e.content].map(text).join(' '));
    const feedPictures = [
      ...list(e['media:content']).concat(list(e['media:thumbnail']), list(e.enclosure)).map((m) => m['@url']),
      ...[...html.matchAll(/<img\s[^>]*?src=["']([^"']+)/gi)].map((m) => m[1]),
    ].filter((u) => /^https?:/.test(u ?? '') && !/\.(mp4|mp3|svg|gif)(\?|$)/i.test(u)).slice(0, 3).map((u) => decode(u).replace(/-\d{2,4}x\d{2,4}(?=\.\w+$)/, ''));
    const full = plain(text(e['content:encoded']) || text(e.content)); // some sites don't let robots in, and put the whole piece in their feed
    return {
      ...(full.length > 1200 && { content: full.slice(0, 12_000) }),
      feedPictures,
      title: plain(text(e.title)),
      topics: list(e.category).map((t) => plain(text(t) || t?.['@term'] || '')),
      url: decode(link).trim(),
      excerpt: e['media:group'] ? decode(text(e['media:group']['media:description'])).trim().slice(0, 4000) : plain(text(e.description) || text(e.summary) || text(e['content:encoded']) || text(e.content)).slice(0, 700),
      publishedAt: new Date(text(e.pubDate) || text(e.published) || text(e.updated) || text(e['dc:date'])),
    };
  });
}

/** Some companies have a blog and no feed. Read the links on its front page, then each article for its title and date. */
export async function readIndex(s) {
  const html = await get(s.index);
  const root = new URL(s.under ?? new URL(s.index).pathname.replace(/\/?$/, '/'), s.index), under = root.pathname;
  const links = [...html.matchAll(/href=["']([^"'#?]+)/g)].map((m) => { try { return new URL(decode(m[1]), s.index); } catch { return null; } })
    .filter((u) => u && u.host.replace('www.', '') === root.host.replace('www.', '') && u.pathname.startsWith(under) && u.pathname.length > under.length + 3 && !/\/(category|tag|author|page|topic)s?\/|\/_next\/|\.(?!html?$)[a-z\d]{2,5}$/i.test(u.pathname));
  const urls = [...new Set(links.map((u) => u.href.replace(/\/$/, '')))].slice(0, 7);
  const items = await pool(urls, 4, async (url) => {
    const page = await get(url);
    const meta = (n) => page.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, 'i'))?.[0].match(/content=(["'])([\s\S]*?)\1/i)?.[2];
    const date = meta('article:published_time') ?? page.match(/"(?:datePublished|publishedAt|published_at|publishDate)\\?"\s*:\s*\\?"([^"\\]+)/)?.[1] ?? page.match(/<time[^>]+datetime=["']([^"']+)/i)?.[1]
      ?? page.match(/<time[^>]*>\s*(\d[^<]{6,24})</i)?.[1] ?? plain(page).match(/\b20\d\d-\d\d-\d\d\b/)?.[0] ?? plain(page).match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\.? \d{1,2},? 20\d\d\b/)?.[0];
    const title = plain(meta('og:title') ?? page.match(/<title[^>]*>([^<]+)/i)?.[1] ?? '').replace(/\s[|·•–—-]\s[^|·•–—-]{2,30}$/, '');
    return { title, url, excerpt: plain(meta('og:description') ?? meta('description') ?? '').slice(0, 700), publishedAt: new Date(date) };
  });
  return items.filter((i) => i?.title && !isNaN(i.publishedAt));
}

/** What people are talking about on Hacker News: address to points. It only moves stories we already have. */
async function readTalk() {
  const base = 'https://hacker-news.firebaseio.com/v0', talk = new Map();
  try {
    const ids = (await get(`${base}/${TALK.hn}.json`, { as: 'json' })).slice(0, TALK.take);
    for (const i of await pool(ids, 20, (id) => get(`${base}/item/${id}.json`, { as: 'json' }))) if (i?.url && i.score >= TALK.minPoints) talk.set(canonical(i.url), i.score);
  } catch { /* an edition is fine without it */ }
  return talk;
}

/** Someone passing on another person's article, with a line of it as the title. The article itself is what we want. */
const LINKED = /^(["“‘]|Quoting |Links? (for|from) |\[?Sponsor)/;
/** Never in Dispatch, whoever writes about it. */
const NEVER = /\bAdobe\b|gift guide|black friday/i;
/** A channel mixes talks with clips. */
const CLIP = /\/shorts\/|#shorts/i;

/** Read every source at once. Returns the recent items and a short report per source. */
export async function readAll(now = new Date()) {
  const talk = readTalk();
  const report = await Promise.all(SOURCES.map(async (s) => {
    try {
      const all = s.index ? await readIndex(s) : parseFeed(await get(s.video ? `https://www.youtube.com/feeds/videos.xml?channel_id=${s.video}` : s.url));
      const since = now - s.days * 864e5;
      const found = all
        .filter((i) => i.title && /^https?:/.test(i.url) && !LINKED.test(i.title) && !NEVER.test(i.title) && !s.skip?.test(i.title) && (!s.only || s.only.test(i.title)) && (!s.topic || i.topics?.some((t) => s.topic.test(t))) && !CLIP.test(i.url + i.title) && (s.index || !s.under || i.url.startsWith(s.under)) && +i.publishedAt > since && +i.publishedAt <= +now + 36e5);
      const items = found.map(({ topics, ...i }) => ({ ...i, id: idOf(i.url), key: canonical(i.url), source: s.name, ...(s.person && { person: true }), ...(s.top && { top: true }), ...(s.never && { never: s.never }), ...(s.video && { video: true, feedPictures: [] }), from: s.name, section: s.section, weight: s.weight, days: s.days, ...(s.least && { least: s.least }) }));
      return { name: s.name, ok: true, items };
    } catch (e) {
      return { name: s.name, ok: false, items: [], error: e.message };
    }
  }));
  const points = await talk;
  for (const r of report) for (const i of r.items) if (points.has(i.key)) i.points = points.get(i.key);
  return report;
}
