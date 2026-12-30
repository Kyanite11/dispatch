// Draws the flecks in the flat paper: short bits of fiber and dust, scattered like in construction paper.
//   node scripts/flecks.mjs     writes src/flecks-light.webp and src/flecks-dark.webp
// Only darker and lighter marks are stored, so the same tile works on any color. It repeats without a seam.
import sharp from 'sharp';
const N = 1280; // shown at 640, big enough that nobody sees it repeat
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

function flecks(count, len, width, tone, alpha) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const x = rnd() * N, y = rnd() * N, a = rnd() * Math.PI * 2, l = len[0] + rnd() ** 2 * (len[1] - len[0]), b = (rnd() - 0.5) * l * 0.7;
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l, w = width[0] + rnd() * (width[1] - width[0]), o = alpha[0] + rnd() ** 2 * (alpha[1] - alpha[0]);
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) {
      if (x + ox < -100 || x + ox > N + 100 || y + oy < -100 || y + oy > N + 100) continue;
      out.push(`<path d="M${(x + ox).toFixed(1)} ${(y + oy).toFixed(1)}q${(dx / 2 - dy / l * b).toFixed(1)} ${(dy / 2 + dx / l * b).toFixed(1)} ${dx.toFixed(1)} ${dy.toFixed(1)}" stroke="${tone}" stroke-width="${w.toFixed(2)}" opacity="${o.toFixed(2)}"/>`);
    }
  }
  return out.join('');
}
for (const [name, dark, light] of [['light', 0.34, 0.75], ['dark', 0.5, 0.16]]) {
  seed = 11;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" fill="none" stroke-linecap="round">`
    + flecks(300, [3, 15], [0.8, 1.5], '#000', [0.05, dark]) + flecks(1300, [0.4, 2], [0.8, 1.9], '#000', [0.03, dark * 0.8]) + flecks(260, [3, 18], [0.9, 1.7], '#fff', [0.1, light]) + '</svg>';
  const info = await sharp(Buffer.from(svg)).webp({ quality: 70, alphaQuality: 60, effort: 6 }).toFile(`src/flecks-${name}.webp`);
  console.log(name, `${(info.size / 1024).toFixed(0)} KB`);
}
