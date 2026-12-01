/**
 * Renders the PNG app icons and the Open Graph image from SVG/HTML using
 * the Playwright Chromium that ships with the dev environment.
 *   node scripts/generate-icons.mjs
 */
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Playwright is resolved globally (pre-installed); install it locally with `npm i -D playwright` otherwise.
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const logo = readFileSync(root + 'public/logo.svg', 'utf8');
mkdirSync(root + 'public/icons', { recursive: true });

const iconHtml = (size, padding, radius) => `<!doctype html><html><body style="margin:0;background:transparent">
<div style="width:${size}px;height:${size}px;border-radius:${radius}px;overflow:hidden;position:relative;
 background:radial-gradient(70% 70% at 70% 20%, #0b2a52 0%, #070b14 60%, #06080d 100%);display:flex;align-items:center;justify-content:center">
 <div style="position:absolute;inset:0;background:radial-gradient(40% 40% at 50% 60%, rgba(0,200,255,.28), transparent 70%)"></div>
 <div style="width:${size - padding * 2}px;height:${size - padding * 2}px;position:relative">${logo.replace('width="64" height="64"', 'width="100%" height="100%"')}</div>
</div></body></html>`;

const ogHtml = `<!doctype html><html><head><style>
 body{margin:0;width:1200px;height:630px;background:#06080d;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#f5f9ff;overflow:hidden;position:relative}
 .glow{position:absolute;inset:0;background:radial-gradient(45% 60% at 78% 45%,rgba(0,120,255,.45),transparent 70%),radial-gradient(30% 40% at 10% 100%,rgba(0,200,255,.18),transparent 70%)}
 .ring{position:absolute;border-radius:50%;border:26px solid rgba(103,232,249,.55);box-shadow:0 0 60px rgba(0,200,255,.6), inset 0 0 40px rgba(0,200,255,.5)}
 h1{position:absolute;left:80px;top:170px;margin:0;font-weight:400;font-size:92px;line-height:.98;letter-spacing:-4px}
 h1 span{background:linear-gradient(90deg,#f5f9ff,#67e8f9,#00c8ff);-webkit-background-clip:text;color:transparent}
 .brand{position:absolute;left:80px;top:70px;display:flex;align-items:center;gap:16px;font-size:34px;font-weight:600;letter-spacing:-1.5px}
 .foot{position:absolute;left:80px;bottom:64px;font-size:22px;color:#8996aa}
 .lixi{position:absolute;right:80px;bottom:64px;font-size:15px;letter-spacing:5px;color:#8996aa;text-transform:uppercase}
 .sun{position:absolute;left:880px;top:270px;width:90px;height:90px;border-radius:50%;background:radial-gradient(circle,#fff,#9ff3ff 40%,#00c8ff 75%,transparent 76%);box-shadow:0 0 80px 20px rgba(0,200,255,.7)}
</style></head><body><div class="glow"></div>
 <div class="ring" style="left:770px;top:120px;width:260px;height:100px;transform:rotate(-14deg)"></div>
 <div class="ring" style="left:735px;top:240px;width:330px;height:120px;transform:rotate(-10deg)"></div>
 <div class="ring" style="left:760px;top:380px;width:280px;height:100px;transform:rotate(-16deg)"></div>
 <div class="sun"></div>
 <div class="brand"><div style="width:56px;height:56px">${logo.replace('width="64" height="64"', 'width="56" height="56"')}</div>Daylen</div>
 <h1>Think less.<br/><span>Live more.</span></h1>
 <div class="foot">Make every day yours.</div><div class="lixi">Lixi Development</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
const shots = [
  { file: 'icons/icon-192.png', size: 192, html: iconHtml(192, 34, 0) },
  { file: 'icons/icon-512.png', size: 512, html: iconHtml(512, 92, 0) },
  { file: 'icons/icon-maskable-512.png', size: 512, html: iconHtml(512, 128, 0) },
  { file: 'icons/apple-touch-icon.png', size: 180, html: iconHtml(180, 32, 0) },
  { file: 'icons/favicon-32.png', size: 32, html: iconHtml(32, 3, 7) },
];
for (const s of shots) {
  await page.setViewportSize({ width: s.size, height: s.size });
  await page.setContent(s.html);
  await page.screenshot({ path: root + 'public/' + s.file, omitBackground: true, clip: { x: 0, y: 0, width: s.size, height: s.size } });
}
await page.setViewportSize({ width: 1200, height: 630 });
await page.setContent(ogHtml);
await page.screenshot({ path: root + 'public/og.png' });
await browser.close();
console.log('icons + og image generated');
