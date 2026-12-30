import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { defineConfig, type Plugin } from 'vite';
import { pages, withCopy } from './scripts/pages.mjs';

/** Tells the service worker which built files make up the app. */
function offline(): Plugin {
  let out = 'dist', files: string[] = [];
  return {
    name: 'dispatch-offline',
    apply: 'build',
    configResolved(c) { out = c.build.outDir; },
    generateBundle(_, bundle) { files = Object.keys(bundle).filter((f) => f !== 'index.html' && !/latin-ext|vietnamese/.test(f)); },
    async closeBundle() {
      const path = `${out}/sw.js`;
      const html = await readFile(`${out}/index.html`, 'utf8');
      const build = createHash('sha1').update(files.join() + html).digest('hex').slice(0, 8);
      const shell = ['./', ...files.map((f) => `./${f}`), './manifest.webmanifest', './icons/icon-64.png'];
      const sw = await readFile(path, 'utf8');
      await writeFile(path, sw.replace("BUILD = 'dev'", `BUILD = '${build}'`).replace("SHELL = ['./']", `SHELL = ${JSON.stringify(shell)}`));
    },
  };
}

/** The feed, and a page for every story so links to it have a preview. */
function published(): Plugin {
  let out = 'dist', from = 'public';
  return {
    name: 'dispatch-pages',
    configResolved(c) { out = c.build.outDir; from = c.publicDir; },
    transformIndexHtml: (html) => withCopy(html, from),
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = (req.url ?? '').slice(1).split('?')[0];
        if (path !== 'feed.xml' && !path.startsWith('s/')) return next();
        const make = (await pages(from)).get(path);
        if (!make) return next();
        res.setHeader('content-type', path.endsWith('.xml') ? 'application/atom+xml' : path.endsWith('.jpg') ? 'image/jpeg' : 'text/html; charset=utf-8');
        res.end(await make());
      });
    },
    async closeBundle() {
      await mkdir(`${out}/s`, { recursive: true });
      await Promise.all([...await pages(from)].map(async ([path, make]) => writeFile(`${out}/${path}`, await make())));
    },
  };
}

export default defineConfig({ base: './', build: { target: 'es2022', assetsInlineLimit: 0 }, plugins: [offline(), published()] });
