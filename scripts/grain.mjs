// Film grain for the plain 3D artwork. It's heaviest in the shadows and where light turns into shadow, like on film,
// so the shapes look drawn on something. The glass pieces don't get any, because they have enough going on.
import sharp from 'sharp';

const random = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Always the same grain for the same name, so drawing a piece again gives the same picture. */
export async function grain(buf, name, strength = 1) {
  const { data, info: { width: w, height: h } } = await sharp(buf).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const rand = random([...name].reduce((t, c) => Math.imul(t, 31) + c.charCodeAt(0) | 0, 7)), n = w * h, noise = new Float32Array(n);
  for (let i = 0; i < n; i++) noise[i] = rand() + rand() + rand() - 1.5;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    // Each speck leans on its neighbors a little, so it's a grain and not a pixel.
    const near = (noise[x ? i - 1 : i] + noise[x < w - 1 ? i + 1 : i] + noise[y ? i - w : i] + noise[y < h - 1 ? i + w : i]) * 0.28;
    const at = i * 3, light = (0.3 * data[at] + 0.6 * data[at + 1] + 0.1 * data[at + 2]) / 255;
    const amount = (noise[i] + near) * strength * (16 + 30 * Math.exp(-(((light - 0.42) / 0.26) ** 2)));
    for (let k = 0; k < 3; k++) { const v = data[at + k] + amount * (0.55 + 0.45 * (data[at + k] / 255 + 0.35)); data[at + k] = v < 0 ? 0 : v > 255 ? 255 : v; }
  }
  return sharp(data, { raw: { width: w, height: h, channels: 3 } }).png({ compressionLevel: 1 }).toBuffer();
}
