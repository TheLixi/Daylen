/**
 * Interaction tests for Revision 03 (Flow & Precision): open windows inside the day timeline,
 * planner scroll behaviour, date-strip keyboard, stacked sheets (Escape / focus / scroll lock),
 * drag-to-dismiss, autofocus, sheet motion and Replay grid.
 * Uses the demo backup from film/scripts/seed-data.cjs with a fixed clock (Thu 3 Dec 2026, 10:41 UTC).
 *   npm run build && npm run preview   # in one terminal
 *   npm run test:e2e:flow              # in another (optionally: node e2e/flow.cjs <screenshot-dir>)
 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = process.argv[2] || fs.mkdtempSync(path.join(require('os').tmpdir(), 'daylen-flow-'));
const SEED = path.join(__dirname, '..', 'film', 'scripts', 'seed-data.cjs');
const BASE = process.env.BASE_URL || 'http://localhost:4173';
const results = [];
const check = (ok, msg) => { results.push({ ok: !!ok, msg }); console.log((ok ? '  ✓ ' : '  ✗ ') + msg); };

function seedFile(lang, theme, mutate, name) {
  process.env.LANG_UI = lang; delete require.cache[require.resolve(SEED)];
  const { backup } = require(SEED); backup.settings.theme = theme; if (mutate) mutate(backup);
  const file = path.join(OUT, `seed-${name}.json`); fs.writeFileSync(file, JSON.stringify(backup)); return file;
}
async function boot(ctxOpts, lang, theme, { mutate, name = `${lang}-${theme}`, time = '2026-12-03T10:41:00Z', reduced = false } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...ctxOpts, locale: lang === 'tr' ? 'tr-TR' : 'en-US', timezoneId: 'UTC', reducedMotion: reduced ? 'reduce' : 'no-preference' });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.clock.install({ time: new Date(time) });
  await page.goto(BASE + '/app/?gl=low'); await page.clock.resume(); await sleep(2800);
  await page.locator('input[type=file]').setInputFiles(seedFile(lang, theme, mutate, name)); await sleep(3200);
  const nav = async (route, wait = 1600) => { await page.evaluate((r) => { history.pushState({}, '', r); dispatchEvent(new PopStateEvent('popstate')); }, route); await sleep(wait); };
  const tap = async (loc) => (ctxOpts.hasTouch ? loc.tap() : loc.click());
  const count = (store) => page.evaluate((s) => new Promise((res) => { const r = indexedDB.open('daylen'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).count(); q.onsuccess = () => res(q.result); }; }), store);
  return { browser, page, errors, nav, tap, count };
}
const dialogs = (page) => page.getByRole('dialog');
const plus30 = (hm) => { const [h, m] = hm.split(':').map(Number); const t = h * 60 + m + 30; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
const phone = devices['iPhone 13'];
const desktop = { viewport: { width: 1440, height: 900 } };
const ONLY = process.env.ONLY;
const run = (k) => !ONLY || ONLY.split(',').includes(k);

(async () => {
  // ---------- 1. Open windows in the day timeline ----------
  if (run('timeline')) {
    console.log('Timeline windows');
    const s = await boot(phone, 'tr', 'dark', { name: 'timeline' });
    await s.nav('/app/planner', 2200);
    const tl = s.page.locator('[data-window-start]');
    const starts = await tl.evaluateAll((bs) => bs.map((b) => b.getAttribute('data-window-start')));
    const card = (await s.page.locator('section', { hasText: 'Takvimde boş aralıklar' }).getByRole('button').allInnerTexts()).map((x) => x.split(' – ')[0]);
    check(starts.join(',') === '12:00,13:30,15:30' && card.join(',') === starts.join(','), `today: timeline and card show the same 3 windows (${starts.join(', ')})`);
    const geo = await s.page.evaluate(() => {
      const w = document.querySelector('[data-window-start="12:00"]').getBoundingClientRect();
      const now = [...document.querySelectorAll('span')].find((e) => e.textContent === '10:41')?.getBoundingClientRect();
      return { wTop: w.top, wBottom: w.bottom, nowTop: now && now.top, vh: innerHeight };
    });
    check(geo.wTop > 0 && geo.wBottom < geo.vh - 90 && geo.nowTop > 0 && geo.nowTop < geo.vh, `today opens near now: the 10:41 line and the 12:00 window are both on screen (${Math.round(geo.nowTop)}px / ${Math.round(geo.wTop)}px)`);
    const layering = await s.page.evaluate(() => {
      const wins = [...document.querySelectorAll('[data-window-start]')].map((b) => b.parentElement.getBoundingClientRect());
      const evs = [...document.querySelectorAll('button')].filter((b) => /Ürün ekibiyle toplantı|Elif ile öğle yemeği|Lansman sunumunu tamamla/.test(b.textContent) && b.closest('[style]'));
      const overlap = wins.some((w) => evs.some((e) => { const r = e.getBoundingClientRect(); return r.top < w.bottom - 1 && r.bottom > w.top + 1 && r.left < w.right && r.right > w.left; }));
      const ev = evs[0].getBoundingClientRect();
      const hit = document.elementFromPoint(ev.left + ev.width / 2, ev.top + ev.height / 2);
      return { overlap, hitIsEvent: evs[0].contains(hit) || hit.contains(evs[0]) };
    });
    check(!layering.overlap && layering.hitIsEvent, 'windows never overlap real events and events stay on top for taps');
    const before = await s.count('events');
    await s.tap(tl.first()); await sleep(800);
    const st = await dialogs(s.page).getByLabel('Başlangıç').inputValue(); const en = await dialogs(s.page).getByLabel('Bitiş').inputValue();
    check(st === '12:00' && en === '12:30', `timeline window opens a 30-minute draft (${st}–${en})`);
    await s.page.keyboard.press('Escape'); await sleep(700);
    check((await dialogs(s.page).count()) === 0 && (await s.count('events')) === before, 'Escape closes the draft and writes nothing');
    await s.tap(tl.first()); await sleep(800);
    await s.page.getByPlaceholder('Etkinlik adı').fill('Çizelge taslağı');
    await dialogs(s.page).getByRole('button', { name: 'Kaydet' }).click(); await sleep(1000);
    const after = await tl.evaluateAll((bs) => bs.map((b) => b.getAttribute('data-window-start')));
    check((await s.count('events')) === before + 1 && after[0] === '13:30', `saving creates the event; windows recompute (${after.join(', ')})`);
    // future date: page starts at the top, card visible; grid taps inside a window still work
    await s.tap(s.page.locator('[data-date="2026-12-05"]')); await sleep(1200);
    const fut = await s.page.evaluate(() => ({ y: Math.round(scrollY), card: !!document.querySelector('.daylen-window'), first: document.querySelector('[data-window-start]')?.getAttribute('data-window-start') }));
    check(fut.y === 0 && fut.card && fut.first === '08:00', `future date opens at the top with the card (scrollY ${fut.y}, first window ${fut.first})`);
    const win = s.page.locator('[data-window-start="08:00"]');
    await win.scrollIntoViewIfNeeded();
    const box = await win.locator('..').boundingBox();
    await s.page.touchscreen.tap(box.x + box.width / 2, box.y + 28 + 64 * 1.5); await sleep(800);
    const gst = (await dialogs(s.page).count()) ? await dialogs(s.page).getByLabel('Başlangıç').inputValue() : 'no sheet';
    check(/^09:/.test(gst), `tapping below the window button keeps the normal empty-grid behaviour (draft at ${gst})`);
    await s.page.keyboard.press('Escape'); await sleep(600);
    await s.page.evaluate(() => scrollTo(0, 0));
    await s.tap(s.page.locator('[data-date="2026-12-01"]')); await sleep(1200);
    check((await tl.count()) === 0 && (await s.page.locator('.daylen-window').count()) === 0, 'past date: no windows in the card or timeline');
    check(s.errors.length === 0, `no runtime errors (${s.errors.join(' | ')})`);
    await s.page.screenshot({ path: path.join(OUT, 'timeline-past.png') });
    await s.browser.close();
  }

  // ---------- 2. Planner scroll + reduced motion ----------
  if (run('scroll')) {
    console.log('Planner auto-scroll');
    for (const [label, motion, expectSmooth] of [['full motion', 'full', true], ['reduced motion (app setting)', 'reduced', false]]) {
      const s = await boot(phone, 'en', 'dark', { name: `scroll-${motion}`, mutate: (b) => { b.settings.motion = motion; } });
      const samples = await s.page.evaluate(() => new Promise((res) => {
        history.pushState({}, '', '/app/planner'); dispatchEvent(new PopStateEvent('popstate'));
        const out = []; const t0 = performance.now();
        const tick = () => { out.push(Math.round(scrollY)); if (performance.now() - t0 < 1500) requestAnimationFrame(tick); else res(out); };
        requestAnimationFrame(tick);
      }));
      const final = samples.at(-1); const firstMoved = samples.findIndex((y) => y > 0);
      const intermediate = samples.filter((y) => y > 0 && y < final).length;
      if (expectSmooth) check(final > 300 && intermediate > 3, `${label}: today scrolls smoothly to now (${intermediate} intermediate frames, final ${final}px)`);
      else check(final > 300 && intermediate === 0 && firstMoved >= 0, `${label}: today jumps to now instantly (0 intermediate frames, final ${final}px)`);
      await s.browser.close();
    }
  }

  // ---------- 3. Date strip keyboard ----------
  if (run('datestrip')) {
    console.log('Date strip keyboard');
    for (const lang of ['tr', 'en']) {
      const s = await boot(desktop, lang, 'light', { name: `strip-${lang}` });
      await s.nav('/app/planner'); await s.page.evaluate(() => scrollTo(0, 0)); await sleep(300);
      const strip = s.page.getByRole('listbox');
      const name = await strip.getAttribute('aria-label');
      check(name === (lang === 'tr' ? 'Tarih seç' : 'Choose a date'), `[${lang}] date strip has a localised name ("${name}")`);
      const tabbable = await strip.locator('[tabindex="0"]').evaluateAll((b) => b.map((x) => x.dataset.date));
      check(tabbable.length === 1 && tabbable[0] === '2026-12-03', `[${lang}] only the selected day is in the Tab order (${tabbable})`);
      check((await strip.locator('[aria-current="date"]').getAttribute('data-date')) === '2026-12-03', `[${lang}] today has aria-current="date"`);
      await strip.locator('[tabindex="0"]').focus();
      const seq = [];
      for (const key of ['ArrowRight', 'ArrowRight', 'PageDown', 'PageUp', 'ArrowLeft', 'Home']) {
        await s.page.keyboard.press(key); await sleep(350);
        seq.push(await s.page.evaluate(() => [document.activeElement?.dataset.date, document.querySelector('[role=option][aria-selected=true]')?.dataset.date].join('|')));
      }
      const exp = ['2026-12-04', '2026-12-05', '2026-12-12', '2026-12-05', '2026-12-04', '2026-12-03'].map((d) => d + '|' + d);
      check(seq.join() === exp.join(), `[${lang}] ←/→ day, PageUp/PageDown week, Home today; focus follows selection`);
      const label = await s.page.evaluate(() => document.activeElement.getAttribute('aria-label'));
      check(/2026/.test(label), `[${lang}] each day has a full accessible date ("${label}")`);
      check(s.errors.length === 0, `[${lang}] no runtime errors (${s.errors.join(' | ')})`);
      await s.browser.close();
    }
  }

  // ---------- 4. Stacked sheets: keyboard, Escape, focus, scroll lock ----------
  if (run('sheets')) {
    console.log('Sheets');
    const s = await boot(desktop, 'en', 'dark', { name: 'sheets' });
    const row = s.page.locator('.orbit-card').getByRole('button', { name: /Finalize launch keynote/ });
    await row.focus(); await s.page.keyboard.press('Enter'); await sleep(800);
    check((await dialogs(s.page).count()) === 1, 'Enter on an Orbit row opens the task editor');
    const inside = () => s.page.evaluate(() => !!document.activeElement?.closest('[role=dialog]'));
    check(await inside(), 'focus moves into the editor');
    const lbl = await s.page.evaluate(() => { const d = document.querySelector('[role=dialog]'); return document.getElementById(d.getAttribute('aria-labelledby'))?.textContent; });
    check(!!lbl, `dialog is labelled by its visible title ("${lbl}")`);
    let trapped = true;
    for (let i = 0; i < 25; i++) { await s.page.keyboard.press('Tab'); trapped = trapped && (await inside()); }
    for (let i = 0; i < 25; i++) { await s.page.keyboard.press('Shift+Tab'); trapped = trapped && (await inside()); }
    check(trapped, 'Tab and Shift+Tab stay inside the editor (50 presses)');
    const tasksBefore = await s.count('tasks');
    await dialogs(s.page).getByRole('button', { name: 'Delete', exact: true }).last().click(); await sleep(700);
    const lock = () => s.page.evaluate(() => document.body.style.overflow);
    check((await dialogs(s.page).count()) === 2 && (await lock()) === 'hidden', 'delete confirmation opens on top of the editor; scroll locked');
    await s.page.keyboard.press('Escape'); await sleep(700);
    check((await dialogs(s.page).count()) === 1 && (await lock()) === 'hidden' && (await s.count('tasks')) === tasksBefore, 'first Escape closes only the confirmation; editor open, scroll still locked, nothing deleted');
    check(await inside(), 'focus returns into the editor');
    await s.page.keyboard.press('Escape'); await sleep(700);
    const back = await s.page.evaluate(() => document.activeElement?.textContent || '');
    check((await dialogs(s.page).count()) === 0 && (await lock()) === '', 'second Escape closes the editor and releases the scroll lock');
    check(/Finalize launch keynote/.test(back), 'focus is restored to the Orbit row that opened the editor');
    // opener removed: delete for real
    await row.focus(); await s.page.keyboard.press('Enter'); await sleep(800);
    await dialogs(s.page).getByRole('button', { name: 'Delete', exact: true }).last().click(); await sleep(700);
    await dialogs(s.page).last().getByRole('button', { name: 'Delete', exact: true }).click(); await sleep(900);
    const ae = await s.page.evaluate(() => document.activeElement?.tagName);
    check((await dialogs(s.page).count()) === 0 && (await s.count('tasks')) === tasksBefore - 1 && (await lock()) === '' && !!ae, `confirming deletes the task, both sheets close, focus falls back safely (${ae})`);
    // new-record autofocus + typed confirmation
    await s.page.getByRole('button', { name: 'Quick add' }).first().click(); await sleep(400);
    await s.page.getByRole('menuitem', { name: 'Task' }).click(); await sleep(800);
    check(await s.page.evaluate(() => document.activeElement?.getAttribute('placeholder') === 'What needs to be done?'), 'new task: title field is focused');
    await s.page.keyboard.press('Escape'); await sleep(600);
    await s.nav('/app/profile');
    const tasks = await s.count('tasks');
    await s.page.getByRole('button', { name: /Reset all data/ }).click(); await sleep(800);
    check(await s.page.evaluate(() => document.activeElement?.getAttribute('placeholder') === 'RESET'), 'typed confirmation: the RESET field is focused');
    await s.page.keyboard.press('Escape'); await sleep(600);
    check((await dialogs(s.page).count()) === 0 && (await s.count('tasks')) === tasks, 'Escape on the reset confirmation keeps all data');
    check(s.errors.length === 0, `no runtime errors (${s.errors.join(' | ')})`);
    await s.browser.close();
  }

  // ---------- 5. Mobile sheet: close target, drag handle, motion ----------
  if (run('mobile')) {
    console.log('Mobile sheet');
    for (const motion of ['full', 'reduced']) {
      const s = await boot(phone, 'tr', 'dark', { name: `msheet-${motion}`, mutate: (b) => { b.settings.motion = motion; } });
      const row = s.page.locator('.orbit-card').getByRole('button', { name: /Lansman sunumunu tamamla/ });
      await row.scrollIntoViewIfNeeded();
      const frames = await s.page.evaluate(async (label) => {
        const btn = [...document.querySelectorAll('.orbit-card button')].find((b) => b.textContent.includes(label));
        btn.click();
        const out = []; const t0 = performance.now();
        await new Promise((res) => { const tick = () => { const d = document.querySelector('[role=dialog]'); if (d) out.push([getComputedStyle(d).transform, +getComputedStyle(d).opacity]); if (performance.now() - t0 < 600) requestAnimationFrame(tick); else res(); }; requestAnimationFrame(tick); });
        return out;
      }, 'Lansman sunumunu tamamla');
      const moved = frames.filter(([t]) => t !== 'none' && !/matrix\(1, 0, 0, 1, 0, 0\)/.test(t)).length;
      const faded = frames.filter(([, o]) => o > 0 && o < 1).length;
      if (motion === 'full') check(moved > 3, `full motion: sheet slides up (${moved} moving frames)`);
      else check(moved === 0 && faded > 0, `reduced motion: no slide, short fade only (${faded} fade frames)`);
      if (motion === 'full') {
        const close = await dialogs(s.page).getByRole('button', { name: 'Kapat' }).boundingBox();
        check(close.width >= 44 && close.height >= 44, `close button is ${close.width}×${close.height}px`);
        const title = await dialogs(s.page).locator('h2').boundingBox();
        await s.page.mouse.move(title.x + 20, title.y + title.height / 2); await s.page.mouse.down();
        await s.page.mouse.move(title.x + 20, title.y + 260, { steps: 12 }); await s.page.mouse.up(); await sleep(800);
        check((await dialogs(s.page).count()) === 1, 'dragging the title area does not dismiss the sheet');
        const handle = await dialogs(s.page).locator('span.rounded-full').first().boundingBox();
        await s.page.mouse.move(handle.x + handle.width / 2, handle.y + 3); await s.page.mouse.down();
        await s.page.mouse.move(handle.x + handle.width / 2, handle.y + 300, { steps: 12 }); await s.page.mouse.up(); await sleep(900);
        check((await dialogs(s.page).count()) === 0, 'dragging the handle down dismisses the sheet');
      }
      check(s.errors.length === 0, `${motion}: no runtime errors (${s.errors.join(' | ')})`);
      await s.browser.close();
    }
  }

  // ---------- 6. Replay grid ----------
  if (run('replay')) {
    console.log('Replay grid');
    const s = await boot(desktop, 'en', 'dark', { name: 'replay' });
    await s.nav('/app/insights');
    const cols = await s.page.locator('.replay-card [role=group]').evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length);
    const btns = await s.page.locator('.replay-card [role=group] button').count();
    check(cols === btns && btns === 4, `Replay grid has one column per shown day (${cols} columns, ${btns} days)`);
    await s.browser.close();
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} flow checks passed`);
  fs.writeFileSync(path.join(OUT, 'flow-results.json'), JSON.stringify(results, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
