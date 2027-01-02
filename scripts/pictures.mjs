// Finds each story's picture, checks it is worth showing, and stores a light copy
// so readers never load anything from another site.
//   node scripts/pictures.mjs   refills public/pictures from public/edition.json
import { mkdir, readFile, readdir, rm, writeFile, access } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { decode, get, plain, pool } from './lib.mjs';

const DIR = 'public/pictures';
const SHOTS = 'data/shots'; // photographs we took of a site ourselves, which can't be fetched again
export const WIDTHS = [800, 1600];

// Never a picture of the story: a logo, someone's face in a circle, or a frame of a video made to be clicked on.
// What a picture shows decides about the rest, and never its name. Some of the best ones are called og-image.
const NEVER = /opengraph\.githubassets|placeholder|favicon|avatar|gravatar|ytimg\.com\/vi\/[^/]+\/(?!maxres[123]\.)|img\.youtube|vimeocdn|video-?thumb|[/_-]logos?[._/-]/i;

// Advertising companies a page names in its own code. A calm site mentions them a few times or never.
const ADS = /doubleclick|googlesyndication|googletag|adsbygoogle|amazon-adsystem|taboola|outbrain|criteo|pubmatic|rubiconproject|openx|prebid|adthrive|mediavine|raptive|ezoic|freestar|sharethrough|teads|connatix|primis|kargo|sovrn|casalemedia|hybrid-?ads|bordeaux|ad-?slot|ad-?unit/gi;
export function crowded(html) {
  const named = html.match(ADS) ?? [];
  return named.length > 80 || new Set(named.map((n) => n.toLowerCase())).size > 6;
}

/** Every address worth trying for a page: its share image first, then the large images in the article. */
async function readPage(pageUrl) {
  const html = (await get(pageUrl, { ms: 8000 })).slice(0, 900_000);
  const abs = (s) => { try { return new URL(decode(s.trim()), pageUrl).href; } catch { return null; } };
  const metas = [...html.matchAll(/<meta\s[^>]*>/gi)].map((m) => m[0]);
  const found = [];
  for (const name of ['og:image:secure_url', 'og:image', 'twitter:image', 'twitter:image:src']) {
    const tag = metas.find((t) => new RegExp(`(property|name)=["']?${name}["'\\s>]`, 'i').test(t));
    const src = tag?.match(/content=(["'])(.*?)\1/i)?.[2];
    if (src) found.push(abs(src));
  }
  // The article starts at the first <article> or <main>. On some sites those are only the related posts at the end,
  // and then what's between the headline and them is the article.
  const words = (part) => plain(part.replace(/<(nav|header|footer|aside|form|button)[\s\S]*?<\/\1>/gi, ' '));
  const at = Math.max(0, html.search(/<(article|main)[\s>]/i)), h1 = html.search(/<h1[\s>]/i);
  const above = h1 >= 0 && at > h1 ? html.slice(h1, at) : '';
  const whole = words(above).length > words(html.slice(at)).length ? above : html.slice(at);
  // What's under "Related articles" belongs to other stories, and so do its pictures.
  const end = whole.search(/<h[2-5][^>]*>(\s|<[^>]+>)*(related|more (from|articles|stories|posts|reading)|read (next|more)|keep reading|you (may|might) also|up next|latest (posts|articles|stories))/i);
  const body = end > 0 && words(whole.slice(0, end)).length > 600 ? whole.slice(0, end) : whole;
  for (const [tag] of body.matchAll(/<img\s[^>]*>/gi)) {
    const at = (n) => tag.match(new RegExp(`\\s${n}=(["'])(.*?)\\1`, 'i'))?.[2];
    if (/^\d+(px)?$/.test(at('width') ?? '') && parseInt(at('width')) < 400) continue;
    const set = (at('srcset') ?? at('data-srcset'))?.split(/,\s+/).map((s) => s.trim().split(/\s+/)).sort((a, b) => parseFloat(b[1]) - parseFloat(a[1]));
    const large = at('data-lightbox-src') ?? at('data-zoom-src') ?? at('data-full-src') ?? at('data-original'); // what opens when you click it
    const src = large ?? set?.find(([, w]) => parseFloat(w) <= 2400)?.[0] ?? at('data-src') ?? at('src');
    if (src && !/^data:|\.svg(\?|$)/i.test(src)) found.push(abs(src));
    if (found.length > 15) break;
  }
  const about = metas.find((t) => /(property|name)=["']?(og:description|description)["'\s>]/i.test(t))?.match(/content=(["'])([\s\S]*?)\1/i)?.[2];
  const text = words(body).slice(0, 12_000);
  const by = metas.find((t) => /(property|name)=["']?(article:author|author)["'\s>]/i.test(t))?.match(/content=(["'])([\s\S]*?)\1/i)?.[2];
  return { found: [...new Set(found.filter(Boolean))].slice(0, 12), about: about ? plain(about) : '', by: by && !/^https?:|@/.test(by) ? plain(by).slice(0, 80) : '', text, crowded: crowded(html) };
}

/** How much of the picture is one flat color, and how detailed it is. Title cards are flat. */
async function look(buf) {
  const img = sharp(buf, { limitInputPixels: 80e6 });
  const { width, height } = await img.metadata();
  const { data, info } = await sharp(buf).resize(160, 160, { fit: 'fill' }).flatten({ background: '#fff' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bins = new Map();
  for (let i = 0; i < data.length; i += info.channels) {
    const k = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4);
    bins.set(k, (bins.get(k) ?? 0) + 1);
  }
  const [main, most] = [...bins].reduce((a, b) => (b[1] > a[1] ? b : a));
  const dark = Math.max(main >> 8, (main >> 4) & 15, main & 15) < 3; // something photographed on black is fine
  return { width, height, flat: most / (160 * 160), dark, colors: bins.size };
}

/**
 * The first of three checks a picture has to pass (the other two are in curate.mjs, by eye).
 * It only stops what can't be printed at all: too small, a banner or a sliver, or an empty sheet with a few words on it.
 * It used to be much stricter, and threw out drawn portraits, studio photographs and covers designers had set.
 */
const good = (p) => p.width >= 720 && p.height >= 400 && p.width / p.height > 0.55 && p.width / p.height < 2.8 && p.flat < (p.dark ? 0.96 : 0.86) && p.colors > (p.dark ? 24 : 36) && !NEVER.test(p.src);

/**
 * What a reader would notice before they know what it is, measured on the picture as they'll see it. A white sheet, small
 * print on a plain ground and soft edges make a page look unfinished, whatever the editor thinks of the picture.
 */
export async function measure(buf) {
  const { width, height } = await sharp(buf).metadata(), W = 480, H = 320, shape = width / height;
  const trim = shape > 1.53 && !(await grounds(await flatten(buf))) ? 1 - 1.5 / shape : 0; // how much of its width is cut off to fit the page
  const [{ data: d }, { data: big, info }] = await Promise.all([(await frame(buf, W)).removeAlpha().raw().toBuffer({ resolveWithObject: true }), (await frame(buf, 1200)).greyscale().raw().toBuffer({ resolveWithObject: true })]);
  const n = W * H, g = new Float32Array(n), bins = new Map(), sum = [0, 0, 0]; let white = 0, print = 0;
  for (let i = 0; i < n; i++) {
    const [r, G, b] = [d[i * 3], d[i * 3 + 1], d[i * 3 + 2]], k = ((r >> 5) << 6) | ((G >> 5) << 3) | (b >> 5);
    if (Math.min(r, G, b) > 228) white++;
    g[i] = 0.3 * r + 0.6 * G + 0.1 * b; bins.set(k, (bins.get(k) ?? 0) + 1); sum[0] += r; sum[1] += G; sum[2] += b;
  }
  // Letters: a stroke that is darker or lighter than both its sides, two pixels away.
  for (let y = 0; y < H; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x, l = g[i] - g[i - 2], r = g[i] - g[i + 2]; if (l * r > 0 && Math.min(Math.abs(l), Math.abs(r)) > 28) print++; }
  // How much of an edge happens within one pixel. An enlarged picture spreads its edges over several.
  const w = info.width, c = info.channels, edges = [];
  for (let y = 4; y < info.height - 4; y += 2) for (let x = 6; x < w - 6; x++) { const at = (k) => big[(y * w + x + k) * c], far = Math.abs(at(4) - at(-3)); if (far > 50) edges.push(Math.max(...[-3, -2, -1, 0, 1, 2, 3].map((k) => Math.abs(at(k + 1) - at(k)))) / far); }
  edges.sort((a, b) => a - b);
  // A headline that runs into the edge: something bright or dark there, on a plain ground, where the picture was cut.
  const top = [...bins].reduce((a, b) => (b[1] > a[1] ? b : a))[0], ground = 0.3 * (((top >> 6) << 5) + 16) + 0.6 * ((((top >> 3) & 7) << 5) + 16) + 0.1 * (((top & 7) << 5) + 16);
  const strip = (from) => { let rows = 0; for (let y = 0; y < H; y++) for (let x = from; x < from + 14; x++) if (Math.abs(g[y * W + x] - ground) > 90) { rows++; break; } return rows / H; };
  const cut = width / height > 1.6 && bins.get(top) / n > 0.4 ? Math.min(strip(0), strip(W - 14)) : 0;
  return { cut, trim, white: white / n, print: print / n, plain: Math.max(...bins.values()) / n, crisp: edges.length > 200 ? edges[Math.floor(edges.length * 0.75)] : 1, across: Math.round(Math.min(width, height * 1.5)), tone: sum.map((v) => Math.round(v / n)) };
}

/** Whether a picture with these measurements could go on the page, before anyone has said what's on it. */
export const stands = (m, still = false) =>
  !(m.cut > 0.05) // words that run off both sides
  && m.white <= 0.45 && !(m.plain > 0.3 && m.print > 0.016) // a white sheet, or small print on a plain ground
  && m.across >= 860 && m.crisp > (still ? 0.25 : 0.35);

/** A picture shrunk to a thumbnail, to compare it with others. */
export async function small(buf) {
  const { data, info } = await sharp(buf).flatten({ background: '#fff' }).toColourspace('srgb').resize(192, 192, { fit: 'inside' }).raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height, c: info.channels };
}

/** How alike two pictures are, from 0 to 1. Sites use one picture twice, at another address, size or crop, so they are compared at both shapes. */
export function alike(a, b) {
  const N = 24;
  const cut = ({ data, w, h, c }, shape) => {
    const cw = Math.min(w, h * shape), ch = Math.min(h, w / shape), out = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const at = (Math.floor((h - ch) / 2 + ((y + 0.5) * ch) / N) * w + Math.floor((w - cw) / 2 + ((x + 0.5) * cw) / N)) * c;
      out.push(data[at], data[at + 1], data[at + 2]);
    }
    const mean = out.reduce((s, v) => s + v, 0) / out.length;
    return out.map((v) => v - mean);
  };
  const dot = (p, q) => p.reduce((s, v, i) => s + v * q[i], 0);
  return Math.max(...[a.w / a.h, b.w / b.h].map((shape) => { const p = cut(a, shape), q = cut(b, shape); return dot(p, q) / (Math.sqrt(dot(p, p) * dot(q, q)) || 1); }));
}

/** Each picture once. The same one again scored 0.83 to 1 when this was measured, and two different ones 0.62 at most. The larger copy stays, in the place of the first. */
export function once(pictures) {
  const kept = [];
  for (const p of pictures) {
    const at = kept.findIndex((k) => alike(k.small, p.small) > 0.75);
    if (at < 0) kept.push(p); else if (p.width > kept[at].width) kept[at] = p;
  }
  return kept;
}

/** A story's page: its text, and the pictures worth a closer look. */
export async function readStory(story, most = 10, keep = 5) {
  if (story.video) return readVideo(story, keep);
  // Some sites refuse automated reads but put the picture in their feed.
  const page = await readPage(story.url).catch(() => ({ found: [], about: '', text: '' }));
  const tried = await pool([...new Set([...page.found, ...(story.feedPictures ?? [])])].slice(0, most), 4, async (src) => {
    const buf = await get(src, { ms: 8000, as: 'buffer' });
    return { src, buf, ...(await look(buf)), small: await small(buf) };
  });
  // The ones that could stand on the page come first, so the editor sees those.
  const all = await Promise.all((await pairs(once(tried.filter((p) => p && good(p))))).map(async (p) => { return { ...p, fit: stands(await measure(p.buf)) }; }));
  return { about: page.about, by: page.by, text: page.text.length > 500 ? page.text : story.content ?? page.text, crowded: page.crowded, pictures: all.sort((a, b) => b.fit - a.fit).slice(0, keep).map(({ small, ...p }) => p) };
}

/** Two tall pictures side by side fill the page's shape without cutting anything off. A tall one on its own stays as it is, and is cropped later. */
async function pairs(all) {
  const tall = all.filter((p) => p.width / p.height < 0.95), out = [];
  for (const p of all) {
    const at = tall.indexOf(p);
    if (at < 0 || (at % 2 === 0 && !tall[at + 1])) out.push(p);
    else if (at % 2 === 0) { const src = `${p.src}${BESIDE}${tall[at + 1].src}`; out.push({ ...p, src, buf: await beside([p.buf, tall[at + 1].buf]), width: 1600, height: 1067 }); }
  }
  return out;
}
const BESIDE = ' + ';
const beside = async (bufs) => sharp({ create: { width: 1600, height: 1067, channels: 3, background: '#fff' } })
  .composite(await Promise.all(bufs.map(async (b, i) => ({ input: await sharp(b).rotate().flatten({ background: '#fff' }).resize(800, 1067, { fit: 'cover', position: 'top' }).png().toBuffer(), left: i * 800, top: 0 })))).png().toBuffer();

/** A picture from its address: one, two that go side by side, or a photograph we keep ourselves. */
export async function load(source) {
  if (source.startsWith('shot:')) return readFile(`${SHOTS}/${source.slice(5)}.webp`);
  const bufs = await Promise.all(source.split(BESIDE).map(async (u) => { const buf = await get(u, { ms: 15000, as: 'buffer' }); return /ytimg\.com/.test(u) ? unbar(buf) : buf; }));
  return bufs.length > 1 ? beside(bufs) : bufs[0];
}

/** A film often comes with black bars around it, and so do some share images. They're the same on both sides, which is how they differ from a dark room. */
export async function unbar(buf) {
  const { data: d, info: { width: w, height: h, channels: c } } = await sharp(buf).greyscale().raw().toBuffer({ resolveWithObject: true });
  const black = (n, at) => { let bright = 0; for (let i = 0; i < n; i++) if (d[at(i) * c] > 20) bright++; return bright < n * 0.004; };
  const row = (y) => black(w, (x) => y * w + x), col = (x) => black(h, (y) => y * w + x);
  const bar = (line, n) => { let a = 0, b = 0; while (a < n / 4 && line(a)) a++; while (b < n / 4 && line(n - 1 - b)) b++; return Math.min(a, b); };
  const y = bar(row, h), x = bar(col, w);
  // A line more on each side, where the edge of the film is blurred.
  const [top, left] = [y > 3 ? y + 2 : 0, x > 3 ? x + 2 : 0];
  return top || left ? sharp(buf).extract({ left, top, width: w - 2 * left, height: h - 2 * top }).jpeg({ quality: 95 }).toBuffer() : buf;
}

/** A video has no pictures we'd use: what YouTube shows is made to be clicked on. Its length is only on its page, which doesn't always answer. */
async function readVideo({ url, excerpt }, keep) {
  const page = await get(url, { ms: 8000 }).catch(() => ''), seconds = Number(page.match(/"lengthSeconds":"(\d+)"/)?.[1] ?? 0);
  // Three stills from the film itself. The cover its makers chose is never looked at, because covers are made to be clicked on.
  const id = url.match(/[?&]v=([\w-]{11})/)?.[1], stills = await pool(id ? [1, 2, 3] : [], 3, async (n) => {
    const src = `https://i.ytimg.com/vi/${id}/maxres${n}.jpg`, buf = await unbar(await get(src, { ms: 8000, as: 'buffer' }));
    return { src, buf, ...(await look(buf)), small: await small(buf) };
  });
  const all = await Promise.all(once(stills.filter((p) => p && good(p))).map(async (p) => ({ ...p, fit: stands(await measure(p.buf), true) })));
  return { about: '', by: '', text: excerpt, pictures: all.sort((a, b) => b.fit - a.fit).slice(0, keep).map(({ small, ...p }) => p), ...(seconds && { minutes: Math.max(1, Math.round(seconds / 60)) }) };
}

const flatten = async (raw) => sharp(await unbar(raw)).rotate().flatten({ background: '#fff' }).toColourspace('srgb').png({ compressionLevel: 1 }).toBuffer();
/** The colors along the two sides that would be cut, when both are plain. Null when there's something there. */
async function grounds(buf) {
  const { width, height } = await sharp(buf).metadata(), wide = width / height > 1.5, deep = Math.max(2, Math.round((wide ? height : width) * 0.012));
  const edge = async (box) => { const { channels } = await sharp(await sharp(buf).extract(box).toBuffer()).stats(); return { color: channels.slice(0, 3).map((c) => Math.round(c.mean)), rough: Math.max(...channels.slice(0, 3).map((c) => c.stdev)) }; };
  const [a, b] = await Promise.all(wide ? [edge({ left: 0, top: 0, width, height: deep }), edge({ left: 0, top: height - deep, width, height: deep })] : [edge({ left: 0, top: 0, width: deep, height }), edge({ left: width - deep, top: 0, width: deep, height })]);
  return a.rough < 5 && b.rough < 5 ? [a.color, b.color] : null;
}

/**
 * The picture at 3 by 2, which is what readers see. A picture on a plain ground gets more of that ground instead of
 * being cut, so a cover with a title on it stays whole. Everything else is cropped, tall ones to where there's most to see.
 */
export async function frame(raw, w) {
  const buf = await flatten(raw);
  const { width, height } = await sharp(buf).metadata(), h = Math.round(w / 1.5), shape = width / height;
  if (Math.abs(shape - 1.5) > 0.03) {
    const plain = await grounds(buf), wide = shape > 1.5;
    if (plain) {
      const more = Math.round(wide ? width / 1.5 - height : height * 1.5 - width), one = Math.floor(more / 2), two = more - one, [a, b] = plain.map(([r, g, b]) => ({ r, g, b }));
      const first = await sharp(buf).extend({ ...(wide ? { top: one } : { left: one }), background: a }).toBuffer();
      return sharp(await sharp(first).extend({ ...(wide ? { bottom: two } : { right: two }), background: b }).toBuffer()).resize({ width: w, height: h, fit: 'fill' });
    }
  }
  if (shape < 1.15) { const tall = Math.round(width / 1.5); return sharp(await sharp(buf).extract({ left: 0, top: Math.round((height - tall) * 0.3), width, height: tall }).toBuffer()).resize(w, h, { fit: 'fill' }); } // what a tall picture is about sits above the middle
  return sharp(buf).resize({ width: w, height: h, fit: 'cover' });
}
/** Exactly what readers would see, at the size of a column. */
export const crop = async (buf, w = 480) => (await frame(buf, w)).jpeg({ quality: 78 }).toBuffer();

/** Share images are sometimes padded with black bars above and below. */
/** Every picture a story uses from its article, the main one first. Our own artwork is in public/art and always there. */
export const picturesOf = (item) => [item.picture, ...(item.more ?? [])].filter((p) => p && !p.path.startsWith('art/'));
const nameOf = (p) => p.path.split('/').pop();

/** Keep a photograph of a site with the edition, so a fresh copy of the project has it too. */
export async function keepShot(id, buf) {
  await mkdir(SHOTS, { recursive: true });
  await sharp(buf).resize({ width: 1600, height: 1067, fit: 'cover' }).webp({ quality: 82, effort: 6 }).toFile(`${SHOTS}/${id}.webp`);
  return `shot:${id}`;
}

export async function store(id, raw) {
  await mkdir(DIR, { recursive: true });
  await Promise.all(WIDTHS.map(async (w) => (await frame(raw, w)).webp({ quality: w > 1000 ? 76 : 80, effort: 5 }).toFile(`${DIR}/${id}-${w}.webp`)));
}

export async function prune(items) {
  const keep = new Set(items.flatMap(picturesOf).map(nameOf));
  for (const dir of [DIR, SHOTS]) {
    const files = await readdir(dir).catch(() => []);
    await Promise.all(files.filter((f) => !keep.has(f.replace(/(-\d+)?\.webp$/, ''))).map((f) => rm(`${dir}/${f}`)));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const path = 'public/edition.json';
  const edition = JSON.parse(await readFile(path, 'utf8'));
  // Until the new edition opens, the one before it is what readers see, and it has pictures too.
  const items = [...edition.items, ...(edition.before?.items ?? [])], missing = [];
  for (const p of items.flatMap(picturesOf)) await access(`${DIR}/${nameOf(p)}-800.webp`).catch(() => missing.push(p));
  const done = await pool(missing, 6, async (p) => { await store(nameOf(p), await load(p.source)); return true; });
  // A picture that has since disappeared is dropped, and the story runs without one.
  const gone = new Set(missing.filter((_, i) => !done[i]));
  for (const it of items) { if (gone.has(it.picture)) it.picture = null; it.more = it.more?.filter((p) => !gone.has(p)); }
  // Editions made before pictures were compared can have one twice.
  let twice = 0;
  for (const it of items) {
    const all = await Promise.all(picturesOf(it).map(async (p) => ({ p, width: 0, small: await small(await readFile(`${DIR}/${nameOf(p)}-800.webp`)) })));
    const stay = new Set(once(all).map((x) => x.p)), before = it.more?.length ?? 0;
    it.more = it.more?.filter((p) => stay.has(p));
    twice += before - (it.more?.length ?? 0);
  }
  if (gone.size || twice) await writeFile(path, `${JSON.stringify(edition, null, 2)}\n`);
  console.log(`Pictures: ${missing.length - gone.size} restored, ${gone.size} gone, ${twice} shown twice and taken out.`);
}
