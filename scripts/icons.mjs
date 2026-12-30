// Draws the app icons and the share image from the real typeface and the real page.
//   node scripts/icons.mjs            icons
//   node scripts/icons.mjs --share    public/share.jpg, needs the dev server running
import { mkdir, readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--hide-scrollbars'] });
const page = await browser.newPage();

if (process.argv.includes('--share')) {
  await page.setViewport({ width: 1376, height: 722, deviceScaleFactor: 2 });
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  await page.evaluateOnNewDocument(() => localStorage.setItem('dispatch.met', 'true'));
  await page.goto('http://localhost:5190/', { waitUntil: 'load' });
  await page.waitForSelector('.is-lead img');
  await page.evaluate(() => document.fonts.ready);
  await new Promise((r) => setTimeout(r, 1200));
  await sharp(await page.screenshot()).resize(1200, 630).jpeg({ quality: 88 }).toFile('public/share.jpg');
} else {
  const font = (await readFile('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2')).toString('base64');
  await mkdir('public/icons', { recursive: true });
  // The sheet, lifted just enough to see where it ends.
  const draw = async (k) => {
    await page.setViewport({ width: 512, height: 512 });
    await page.setContent(`<style>@font-face{font-family:N;src:url(data:font/woff2;base64,${font});font-weight:100 900;font-stretch:62% 125%}
      *{margin:0}body{width:512px;height:512px;background:#1b1b15;overflow:hidden;position:relative}
      .p{position:absolute;inset:0 0 88px;background:#cbcabe}
      b{position:absolute;left:0;right:0;top:${212 - 176 * k}px;height:${352 * k}px;display:grid;place-items:center}
      b i{font:720 ${400 * k}px/1 N;font-stretch:90%;color:#15150f;text-box:trim-both cap alphabetic;letter-spacing:-.02em}</style>
      <div class="p"></div><b><i>D</i></b>`);
    await page.evaluate(() => document.fonts.load('400px N').then(() => document.fonts.ready));
    return page.screenshot();
  };
  const [full, safe] = [await draw(1), await draw(0.8)];
  for (const s of [64, 180, 192, 512]) await sharp(full).resize(s).png().toFile(`public/icons/icon-${s}.png`);
  await sharp(safe).png().toFile('public/icons/maskable-512.png');
}
await browser.close();
