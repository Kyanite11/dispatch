import { createHash } from 'node:crypto';

export const UA = 'Mozilla/5.0 (compatible; DispatchReader/1.0)';

/** Fetch with a time limit that also covers the body. */
export async function get(url, { ms = 8000, as = 'text', headers = {}, max = 12e6 } = {}) {
  const res = await fetch(url, { headers: { 'user-agent': UA, ...headers }, signal: AbortSignal.timeout(ms), redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (Number(res.headers.get('content-length') ?? 0) > max) throw new Error('too large');
  return as === 'json' ? res.json() : as === 'buffer' ? Buffer.from(await res.arrayBuffer()) : res.text();
}

/** Run `fn` over `list`, at most `n` at a time. Failures become null. */
export async function pool(list, n, fn) {
  const out = new Array(list.length).fill(null);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, async () => {
    while (i < list.length) {
      const k = i++;
      try { out[k] = await fn(list[k], k); } catch { /* one bad item never stops a run */ }
    }
  }));
  return out;
}

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
export const decode = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&([a-z]+);/gi, (m, n) => NAMED[n.toLowerCase()] ?? m);

export const plain = (html = '') => decode(decode(String(html))
  .replace(/<(script|style|pre|figure|svg)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/?[a-z!](?:"[^"]*"|'[^']*'|[^>"'])*>/gi, ' ') // attributes may hold a > of their own
  .replace(/<[^>]+>/g, ' '))
  .replace(/\s+/g, ' ').replace(/ The post .{5,200} appeared first on .{3,40}$/, '').trim();

/** Same article, same key: drops www, tracking parameters, hashes and trailing slashes. */
export function canonical(url) {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|source$|fbclid|gclid|mc_)/.test(k)) u.searchParams.delete(k);
    u.hash = '';
    return `${u.host.replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`.toLowerCase();
  } catch { return url; }
}
export const idOf = (url) => createHash('sha1').update(canonical(url)).digest('hex').slice(0, 10);

