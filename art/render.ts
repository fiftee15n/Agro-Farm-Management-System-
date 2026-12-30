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
await Promise.all([
  draw('farm', 2800, 1600, undefined, [['web/src/assets/farm.webp', 1400, 'image/webp']]),
  draw('cow', 1200, 960, undefined, [['web/src/assets/cow.webp', 480, 'image/webp']]),
  draw('icon', 1024, 1024, '#c5e86c', [['web/public/icon-512.png', 512, 'image/png'], ['web/public/icon-192.png', 192, 'image/png'], ['web/public/apple-touch-icon.png', 180, 'image/png']]),
]);
await browser.close();
