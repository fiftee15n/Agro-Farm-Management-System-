// Renders the illustrations and app icons: node art/render.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const root = new URL('../', import.meta.url);
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const html = `<script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script>
<script type="module">import { render } from '/art/scene.js'; window.draw = render;</script>`;

async function draw(kind: string, width: number, height: number, background: string | undefined, outputs: [string, number, string][]) {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error(kind, e.message));
  await page.route('http://art.local/**', (r) => {
    const path = new URL(r.request().url()).pathname;
    if (path === '/') return r.fulfill({ contentType: 'text/html', body: html });
    return r.fulfill({ contentType: 'text/javascript', body: readFileSync(new URL('.' + path, root)) });
  });
  await page.goto('http://art.local/');
  await page.waitForFunction('window.draw');
  await page.evaluate((o) => (window as never as { draw: (o: unknown) => void }).draw(o), { kind, width, height, background });
  for (const [file, w, type] of outputs) {
    const url = await page.evaluate(([w, type]) => {
      const src = document.querySelector('canvas')!;
      const c = document.createElement('canvas');
      c.width = w as number; c.height = Math.round((src.height * c.width) / src.width);
      const ctx = c.getContext('2d')!;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(src, 0, 0, c.width, c.height);
      return c.toDataURL(type as string, 0.86);
    }, [w, type] as const);
    writeFileSync(new URL(file, root), Buffer.from(url.split(',')[1], 'base64'));
    console.log(file);
  }
  await page.close();
}
const webp = (name: string, w: number): [string, number, string][] => [[`web/src/assets/${name}.webp`, w, 'image/webp']];
// Two at a time, so the computer is not overloaded.
const jobs = [
  () => draw('farm', 2800, 1600, undefined, webp('farm', 1400)),
  () => draw('cow', 1200, 960, undefined, webp('cow', 480)),
  () => draw('icon', 1024, 1024, '#c5e86c', [['web/public/icon-512.png', 512, 'image/png'], ['web/public/icon-192.png', 192, 'image/png'], ['web/public/apple-touch-icon.png', 180, 'image/png']]),
  ...['red', 'pied', 'grey', 'black', 'white', 'brown'].map((c) => () => draw(`cow-${c}`, 800, 800, undefined, webp(`cow-${c}`, 256))),
  ...['milk', 'feed', 'health', 'money', 'staff'].map((k) => () => draw(k, 960, 800, undefined, webp(k, 360))),
];
await Promise.all([0, 1].map(async () => { for (let j; (j = jobs.shift()); ) await j(); }));
await browser.close();
