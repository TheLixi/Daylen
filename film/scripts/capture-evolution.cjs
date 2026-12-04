/**
 * "The Next Evolution" film — captures the real Daylen Revision 03 UI (Turkish, dark, 3x)
 * from the production build served at BASE (default http://localhost:4173).
 *
 *   LANG_UI=tr node scripts/capture-evolution.cjs
 *
 * Output: public/evo/*.png (+ src/evolution/ui-evo.json with layout boxes and the Orbit SVG).
 * The dataset is the fictional demo set in seed-data.cjs (Thursday 3 Dec 2026) — no real user data.
 */
process.env.LANG_UI = process.env.LANG_UI || 'tr';
const { createRequire } = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = createRequire(__filename)('playwright');
const { backup } = require('./seed-data.cjs');

const BASE = process.env.BASE || 'http://localhost:4173';
const OUT = process.env.OUT_DIR || path.join(__dirname, '..', 'public', 'evo');
// optional feature rename for the film (e.g. RENAME='Daylen Halo'): replaces the 'Daylen Orbit' card title in the DOM
const RENAME = process.env.RENAME || '';
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const layout = { viewport: { w: 390, h: 844, statusBar: 47, scale: 3 } };

// iPhone-like status bar drawn into the page so the screen texture is complete.
const statusBar = (time) => `
  (() => {
    document.getElementById('__sb')?.remove();
    const s = document.createElement('div');
    s.id = '__sb';
    s.style.cssText = 'position:fixed;inset:0 0 auto 0;height:47px;background:' + (window.scrollY > 4 ? 'linear-gradient(#06080D 78%, rgba(6,8,13,0))' : 'transparent') + ';z-index:2147483647;display:flex;align-items:center;justify-content:space-between;padding:6px 26px 0 44px;font:600 16px/1 Geist,system-ui,sans-serif;color:#F5F9FF;pointer-events:none;letter-spacing:-.01em';
    s.innerHTML = '<span>${time}</span><span style="display:flex;gap:6px;align-items:center">'
      + '<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="#F5F9FF"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#F5F9FF"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#F5F9FF"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#F5F9FF"/></svg>'
      + '<svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.2 5.6 8.6a3.4 3.4 0 0 1 4.8 0z M3.6 6.6l1.3 1.3a4.4 4.4 0 0 1 6.2 0l1.3-1.3a6.3 6.3 0 0 0-8.8 0z M1.3 4.3l1.3 1.3a7.6 7.6 0 0 1 10.8 0l1.3-1.3a9.5 9.5 0 0 0-13.4 0z" fill="#F5F9FF"/></svg>'
      + '<svg width="27" height="13" viewBox="0 0 27 13"><rect x=".5" y=".5" width="23" height="12" rx="3.5" fill="none" stroke="#F5F9FF" opacity=".4"/><rect x="2" y="2" width="17" height="9" rx="2" fill="#F5F9FF"/><rect x="24.5" y="4.5" width="1.6" height="4" rx=".8" fill="#F5F9FF" opacity=".45"/></svg></span>';
    document.body.appendChild(s);
  })();`;
// shift the app shell down by the status bar (the app uses env(safe-area-inset-top) on a real phone)
const SAFE = `[class*="safe-area-inset-top"]{padding-top:59px!important}[aria-live="polite"]:not([id]){display:none!important}`;

async function openAt(ctx, iso) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.clock.install({ time: new Date(iso) });
  await page.goto(`${BASE}/app/?gl=low`);
  await page.clock.resume();
  await sleep(2800);
  return page;
}

(async () => {
  const browser = await chromium.launch({ args: ['--lang=tr-TR'], env: { ...process.env, LANG: 'tr_TR.UTF-8', LANGUAGE: 'tr' } });
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    locale: 'tr-TR', timezoneId: 'UTC', colorScheme: 'dark',
  });
  if (RENAME) {
    await ctx.addInitScript((name) => {
      const fix = (root) => {
        const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeValue.includes('Daylen Orbit')) n.nodeValue = n.nodeValue.replace('Daylen Orbit', name);
      };
      new MutationObserver(() => document.body && fix(document.body)).observe(document, { subtree: true, childList: true, characterData: true });
    }, RENAME);
  }
  let page = await openAt(ctx, '2026-12-03T10:41:00Z');
  const file = path.join(OUT, '..', 'seed-backup.json');
  fs.writeFileSync(file, JSON.stringify(backup));
  await page.locator('input[type=file]').setInputFiles(file);
  await sleep(2500);
  fs.unlinkSync(file);

  const prep = async (p, time) => {
    await p.addStyleTag({ content: SAFE });
    await p.evaluate(statusBar(time));
    await sleep(500);
  };
  const shot = async (p, name, opts = {}) => {
    const t = await p.evaluate(() => document.getElementById('__sb')?.firstChild?.textContent);
    if (t) await p.evaluate(statusBar(t));
    await p.screenshot({ path: path.join(OUT, name + '.png'), ...opts });
    console.log('screen', name);
  };
  const box = async (p, loc) => {
    const b = await loc.first().boundingBox();
    return b && { x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) };
  };
  const go = async (p, route, wait = 2600) => {
    await p.evaluate((r) => { window.history.pushState({}, '', r); window.dispatchEvent(new PopStateEvent('popstate')); }, route);
    await sleep(wait);
  };

  // ---------- TODAY 10:41 + ORBIT ----------
  // one page for everything: re-opening the app under a fake clock stalls on the splash,
  // so time is moved with setSystemTime and screens are re-mounted with in-app navigation.
  const setTime = async (hhmm) => {
    await page.clock.setSystemTime(new Date(`2026-12-03T${hhmm}:00Z`));
    await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pageshow')); });
    await go(page, '/app/settings', 900);
    await go(page, '/app/', 2400);
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(400);
  };
  await setTime('10:41');
  await prep(page, '10:41');
  await shot(page, 'today-1041');
  const orbit = page.locator('section.orbit-card');
  await orbit.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const el = document.querySelector('section.orbit-card');
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70);
  });
  await sleep(900);
  await shot(page, 'today-orbit');
  layout.orbitCard = await box(page, orbit);
  layout.orbitRing = await box(page, orbit.locator('svg[viewBox="0 0 280 280"]'));
  layout.orbitSvg = await orbit.locator('svg[viewBox="0 0 280 280"]').first().evaluate((s) => s.outerHTML);
  layout.orbitRows = await orbit.locator('ul li').evaluateAll((li) => li.map((l) => l.innerText.replace(/\n/g, ' | ')));
  await orbit.screenshot({ path: path.join(OUT, 'orbit-card.png'), omitBackground: true });
  console.log('orbit', JSON.stringify(layout.orbitCard), JSON.stringify(layout.orbitRing));

  // ---------- LIVING UI: the same Today screen at four moments of the day ----------
  for (const [phase, hhmm] of [['morning', '08:05'], ['day', '13:20'], ['evening', '19:30'], ['night', '23:15']]) {
    await setTime(hhmm);
    await page.evaluate(statusBar(hhmm));
    layout[`phase_${phase}`] = await page.locator('.living-ambient').getAttribute('data-phase', { timeout: 5000 }).catch(() => 'missing');
    layout[`greeting_${phase}`] = await page.locator('main h1').first().innerText().catch(() => '');
    await shot(page, `today-${phase}`);
  }
  await setTime('10:41');
  await page.evaluate(statusBar('10:41'));

  // ---------- OPEN WINDOWS: real planner flow at 10:41 ----------
  await go(page, '/app/planner', 3400);
  await shot(page, 'planner-now');
  layout.plannerScroll = await page.evaluate(() => window.scrollY);
  const win = page.locator('[data-window-start]').first();
  layout.windowButton = await box(page, win);
  layout.windowRegion = await box(page, win.locator('xpath=..'));
  layout.windowLabel = await win.getAttribute('data-window-start');
  layout.windows = await page.locator('[data-window-start]').evaluateAll((b) => b.map((x) => x.getAttribute('data-window-start')));
  layout.events = await page.locator('main [style*="top"] button').evaluateAll((bs) => bs.map((b) => {
    const r = b.getBoundingClientRect();
    return { t: b.innerText.split('\n')[0], x: r.x, y: r.y, w: r.width, h: r.height };
  }).filter((e) => e.h > 20));
  // the planner without its events and windows: the bare timeline the 3D blocks land on
  await page.evaluate(() => {
    document.querySelectorAll('main [style*="top"] button').forEach((b) => {
      if (b.getBoundingClientRect().height > 20 || b.hasAttribute('data-window-start')) (b.closest('[style*="top"]') || b).setAttribute('data-hide-cap', '1');
    });
  });
  await page.addStyleTag({ content: '[data-hide-cap]{visibility:hidden!important}' }).then((h) => h.evaluate((s) => { s.id = '__empty'; }));
  await sleep(300);
  await shot(page, 'planner-empty');
  await page.evaluate(() => { document.getElementById('__empty')?.remove(); document.querySelectorAll('[data-hide-cap]').forEach((e) => e.removeAttribute('data-hide-cap')); });
  await sleep(300);
  // the same view without the window highlight (the "before" state for the 3D timeline match)
  await page.addStyleTag({ content: '[data-window-start]{visibility:hidden!important}.border-dashed.border-neon\\/25{visibility:hidden!important}' }).then((h) => h.evaluate((s) => { s.id = '__nowin'; }));
  await sleep(300);
  await shot(page, 'planner-nowindows');
  await page.evaluate(() => document.getElementById('__nowin')?.remove());
  await sleep(300);
  await win.click();
  await sleep(1300);
  await shot(page, 'planner-sheet');
  const dialog = page.locator('[role="dialog"]').last();
  layout.sheet = await box(page, dialog);
  await page.keyboard.type('Kitap molası', { delay: 40 });
  await sleep(400);
  await shot(page, 'planner-sheet-typed');
  await dialog.screenshot({ path: path.join(OUT, 'sheet-panel.png'), omitBackground: true });
  const save = dialog.getByRole('button', { name: /Kaydet|Ekle|Oluştur/ }).last();
  layout.saveButton = await box(page, save);
  await save.click();
  await sleep(1600);
  await shot(page, 'planner-saved');
  layout.windowsAfter = await page.locator('[data-window-start]').evaluateAll((b) => b.map((x) => x.getAttribute('data-window-start')));
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(700);
  await shot(page, 'planner-top');

  // ---------- REPLAY ----------
  await go(page, '/app/insights', 3200);
  await shot(page, 'insights');
  const replay = page.locator('section.replay-card');
  await page.evaluate(() => {
    const el = document.querySelector('section.replay-card');
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 70);
  });
  await sleep(900);
  await shot(page, 'insights-replay');
  layout.replayCard = await box(page, replay);
  layout.replayDays = await replay.locator('[role="group"] button').evaluateAll((bs) => bs.map((b) => {
    const r = b.getBoundingClientRect();
    return { label: b.getAttribute('aria-label'), x: r.x, y: r.y, w: r.width, h: r.height, active: b.className.includes('border-neon') };
  }));
  layout.replayText = await replay.innerText();
  await replay.screenshot({ path: path.join(OUT, 'replay-card.png'), omitBackground: true });
  const days = replay.locator('[role="group"] button');
  const n = await days.count();
  layout.replayDetail = [];
  for (let i = 0; i < n; i++) {
    await days.nth(i).click();
    await sleep(500);
    layout.replayDetail.push(await replay.locator('[aria-live="polite"]').innerText());
    await replay.screenshot({ path: path.join(OUT, `replay-card-d${i}.png`), omitBackground: true });
  }
  layout.replayParts = {
    stats: await box(page, replay.locator('.grid.grid-cols-2')),
    group: await box(page, replay.locator('[role="group"]')),
    detail: await box(page, replay.locator('[aria-live="polite"]')),
  };

  fs.writeFileSync(process.env.OUT_DIR ? path.join(OUT, 'ui-evo.json') : path.join(__dirname, '..', 'src', 'evolution', 'ui-evo.json'), JSON.stringify(layout, null, 2));
  await browser.close();
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
