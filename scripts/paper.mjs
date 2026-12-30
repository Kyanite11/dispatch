// Draws the paper: fibers and unevenness, lit from the top left, as a tile that repeats without a seam.
//   node scripts/paper.mjs     writes src/paper-light.webp and src/paper-dark.webp, which lie under the flecks (flecks.mjs)
// Only light and shadow are stored, so the same sheet works on any color.
import sharp from 'sharp';
const N = 512; // shown a little smaller than this, so it stays crisp on sharp screens
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const at = (x, y) => ((y + N) % N) * N + ((x + N) % N);
const height = new Float32Array(N * N);

/** Soft noise that wraps around. */
function noise(cell, amount) {
  const g = N / cell, v = Float32Array.from({ length: g * g }, rnd), s = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), u = s(fx - x0), w = s(fy - y0);
    const q = (a, b) => v[(b % g) * g + (a % g)];
    height[y * N + x] += amount * ((q(x0, y0) * (1 - u) + q(x0 + 1, y0) * u) * (1 - w) + (q(x0, y0 + 1) * (1 - u) + q(x0 + 1, y0 + 1) * u) * w - 0.5);
  }
}
noise(32, 0.5); noise(4, 0.25); noise(2, 1);

// Fibers: long, slightly bent, lying on top of each other.
for (let f = 0; f < 200; f++) {
  let x = rnd() * N, y = rnd() * N, a = rnd() * Math.PI * 2; const bend = (rnd() - 0.5) * 0.05, len = 24 + rnd() * 90, lift = 0.12 + rnd() * 0.4;
  for (let i = 0; i < len; i++) {
    x += Math.cos(a); y += Math.sin(a); a += bend + (rnd() - 0.5) * 0.06;
    const fade = Math.sin((i / len) * Math.PI) * lift;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) height[at(Math.round(x) + dx, Math.round(y) + dy)] += fade * (dx || dy ? 0.16 : 0.6);
  }
}
// Light from the top left: slopes facing it are bright, the far sides are in shade.
const light = new Float32Array(N * N);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) light[y * N + x] = (height[at(x + 1, y)] - height[at(x - 1, y)] + height[at(x, y + 1)] - height[at(x, y - 1)]);
const sd = Math.sqrt(light.reduce((n, v) => n + v * v, 0) / light.length);

// How strong the light and the shadow are. If the sheet starts to look three-dimensional, lower these.
for (const [name, up, down] of [['paper-light', 0.034, 0.009], ['paper-dark', 0.006, 0.027]]) {
  const out = Buffer.alloc(N * N * 4);
  light.forEach((v, i) => { const t = Math.max(-2.6, Math.min(2.6, v / sd)), c = t > 0 ? 255 : 0; out.set([c, c, c, Math.round(255 * Math.abs(t) * (t > 0 ? up : down))], i * 4); });
  const info = await sharp(out, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 60, alphaQuality: 45, effort: 6 }).toFile(`src/${name}.webp`);
  console.log(name, `${(info.size / 1024).toFixed(0)} KB`);
}
