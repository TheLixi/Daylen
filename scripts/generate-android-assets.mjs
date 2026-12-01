/**
 * Renders Daylen's Android launcher icons (legacy, round, adaptive foreground)
 * and splash images into android/app/src/main/res using Playwright Chromium.
 *   node scripts/generate-android-assets.mjs     (after `npx cap add android`)
 */
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const res = root + 'android/app/src/main/res/';
if (!existsSync(res)) {
  console.error('android/ not found — run `npx cap add android` first.');
  process.exit(1);
}
const logo = readFileSync(root + 'public/logo.svg', 'utf8').replace('width="64" height="64"', 'width="100%" height="100%"');
const bg = 'radial-gradient(70% 70% at 70% 20%, #0b2a52 0%, #070b14 60%, #06080d 100%)';
const glow = '<div style="position:absolute;inset:0;background:radial-gradient(40% 40% at 50% 60%, rgba(0,200,255,.28), transparent 70%)"></div>';

const square = (size, inner, radius, withBg = true) => `<!doctype html><html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;border-radius:${radius};overflow:hidden;position:relative;${withBg ? `background:${bg};` : ''}display:flex;align-items:center;justify-content:center">
${withBg ? glow : ''}<div style="width:${inner}px;height:${inner}px;position:relative">${logo}</div></div></body></html>`;

const splash = (w, h) => {
  const s = Math.round(Math.min(w, h) * 0.26);
  return `<!doctype html><html><body style="margin:0;background:#06080d">
<div style="width:${w}px;height:${h}px;position:relative;display:flex;align-items:center;justify-content:center;background:radial-gradient(45% 35% at 50% 50%, rgba(0,120,255,.22), transparent 70%), #06080d">
<div style="width:${s}px;height:${s}px">${logo}</div></div></body></html>`;
};

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
const jobs = [];
for (const [d, k] of Object.entries(densities)) {
  const legacy = Math.round(48 * k);
  const fg = Math.round(108 * k);
  jobs.push({ file: `mipmap-${d}/ic_launcher.png`, w: legacy, h: legacy, html: square(legacy, Math.round(legacy * 0.66), '22%') });
  jobs.push({ file: `mipmap-${d}/ic_launcher_round.png`, w: legacy, h: legacy, html: square(legacy, Math.round(legacy * 0.62), '50%') });
  // adaptive foreground: content must stay inside the 66dp safe zone of the 108dp canvas
  jobs.push({ file: `mipmap-${d}/ic_launcher_foreground.png`, w: fg, h: fg, html: square(fg, Math.round(fg * 0.46), '0', false) });
}
const splashSizes = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] };
for (const [d, [w, h]] of Object.entries(splashSizes)) {
  jobs.push({ file: `drawable-port-${d}/splash.png`, w, h, html: splash(w, h) });
  jobs.push({ file: `drawable-land-${d}/splash.png`, w: h, h: w, html: splash(h, w) });
}
jobs.push({ file: 'drawable/splash.png', w: 480, h: 320, html: splash(480, 320) });

const browser = await chromium.launch();
const page = await browser.newPage();
for (const j of jobs) {
  await page.setViewportSize({ width: j.w, height: j.h });
  await page.setContent(j.html);
  await page.screenshot({ path: res + j.file, omitBackground: true, clip: { x: 0, y: 0, width: j.w, height: j.h } });
}
await browser.close();
console.log(`${jobs.length} Android assets generated`);
