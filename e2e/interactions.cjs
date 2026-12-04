/**
 * Interaction tests for Revision 02 (Orbit 2.0, Open Windows, Replay, Living UI,
 * reduced motion, keyboard). Uses the realistic demo backup from film/scripts/seed-data.cjs
 * with a fixed clock (Thu 3 Dec 2026, 10:41 UTC).
 *   npm run build && npm run preview     # in one terminal
 *   npm run test:e2e:interactions        # in another (optionally: node e2e/interactions.cjs <screenshot-dir>)
 * Set ONLY=orbit|win to run part of it. Requires Playwright + Chromium.
 */
const { chromium, devices } = require('playwright');
const fs = require('fs'); const path = require('path');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const OUT = process.argv[2] || fs.mkdtempSync(path.join(require('os').tmpdir(), 'daylen-e2e-'));
const SEED = path.join(__dirname, '..', 'film', 'scripts', 'seed-data.cjs');
const BASE = process.env.BASE_URL || 'http://localhost:4173';
const results = []; const check = (ok, msg) => { results.push({ ok: !!ok, msg }); console.log((ok ? '  ✓ ' : '  ✗ ') + msg); };
const L = { tr: { more: /plan daha göster/, less: 'Daha az göster', standup: /Günlük toplantı/, only: 'Yalnızca bu', windows: 'Takvimde boş aralıklar', eventPh: 'Etkinlik adı', save: 'Kaydet', day: 'Gün', month: 'Bu ay', week: 'Bu hafta', replay: 'Haftana bir bakış', start: 'Başlangıç', end: 'Bitiş' },
           en: { more: /more plans/, less: 'Show less', standup: /Daily standup/, only: 'This event only', windows: 'Open calendar windows', eventPh: 'Event name', save: 'Save', day: 'Day', month: 'This month', week: 'This week', replay: 'A look at your week', start: 'Start', end: 'End' } };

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
  const go = async (route) => { await page.evaluate((r) => { history.pushState({}, '', r); dispatchEvent(new PopStateEvent('popstate')); scrollTo(0, 0); }, route); await sleep(1600); };
  const tap = async (loc) => (ctxOpts.hasTouch ? loc.tap() : loc.click());
  const idbCount = (store) => page.evaluate((s) => new Promise((res) => { const r = indexedDB.open('daylen'); r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).count(); q.onsuccess = () => res(q.result); }; }), store);
  return { browser, page, errors, go, tap, idbCount };
}
const orbitOf = (page) => page.locator('section', { hasText: 'Daylen Orbit' }).first();
const TODAY = '2026-12-03';

(async () => {
  const phone = devices['iPhone 13'];
  // ---------- 1. Orbit 2.0 ----------
  const ONLY = process.env.ONLY;
  if (!ONLY || ONLY.includes('orbit')) {
  console.log('Orbit 2.0');
  for (const lang of ['tr', 'en']) {
    const s = await boot(phone, lang, 'dark', { name: `orbit-${lang}` });
    const o = orbitOf(s.page); await o.scrollIntoViewIfNeeded();
    const more = o.getByRole('button', { name: L[lang].more });
    check((await o.locator('li').count()) === 5 && (await more.count()) === 1, `[${lang}] 6 plans: first 5 shown + "show more"`);
    check((await more.getAttribute('aria-expanded')) === 'false' && (await more.getAttribute('aria-controls')), `[${lang}] show-more has aria-expanded=false + aria-controls`);
    await s.tap(more); await sleep(500);
    const less = o.getByRole('button', { name: L[lang].less });
    check((await o.locator('li').count()) === 6 && (await less.getAttribute('aria-expanded')) === 'true', `[${lang}] expand shows all 6, aria-expanded=true`);
    const ul = o.locator('ul').first();
    check(await ul.evaluate((el) => el.scrollHeight <= el.clientHeight + 1 && getComputedStyle(el).overflowY !== 'auto'), `[${lang}] no nested scroll in the expanded list`);
    await s.tap(less); await sleep(400);
    check((await o.locator('li').count()) === 5, `[${lang}] collapse returns to 5`);
    await s.tap(o.getByRole('button', { name: L[lang].standup })); await sleep(800);
    check(await s.page.getByRole('tab', { name: L[lang].only }).count(), `[${lang}] recurring row opens editor with "only this" scope`);
    await s.page.keyboard.press('Escape'); await sleep(500);
    check(s.errors.length === 0, `[${lang}] no runtime errors (${s.errors.join(' | ')})`);
    await s.browser.close();
  }
  // item counts 0 / 1 / 5 / 20
  const base = (b) => b.data.events.find((e) => e.date === TODAY);
  const setDay = (n) => (b) => {
    const tpl = base(b); b.data.events = b.data.events.filter((e) => e.date !== TODAY && !e.recurrence);
    b.data.tasks = b.data.tasks.map((t) => (t.dueDate === TODAY ? { ...t, startTime: null, endTime: null } : t));
    for (let i = 0; i < n; i++) { const st = 360 + i * 45; const hh = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); b.data.events.push({ ...tpl, id: 'ev_n' + i, title: 'Plan ' + (i + 1), start: hh(st), end: hh(st + 30) }); }
  };
  for (const n of [0, 1, 5, 20]) {
    const s = await boot(phone, 'en', 'dark', { mutate: setDay(n), name: `orbit-n${n}` });
    const o = orbitOf(s.page); await o.scrollIntoViewIfNeeded();
    const rows = await o.locator('li').count(); const moreBtn = await o.getByRole('button', { name: L.en.more }).count();
    const label = moreBtn ? await o.getByRole('button', { name: L.en.more }).innerText() : '';
    if (n === 0) check(rows === 0 && (await o.getByRole('button', { name: 'Add event' }).count()), '0 plans: empty state with Add event');
    else if (n <= 5) check(rows === n && !moreBtn, `${n} plan(s): all shown, no toggle`);
    else {
      check(rows === 5 && /15/.test(label), `20 plans: 5 shown, toggle says "${label.trim()}"`);
      await s.tap(o.getByRole('button', { name: L.en.more })); await sleep(500);
      check((await o.locator('li').count()) === 20, '20 plans: expand shows all 20');
      check(await s.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '20 plans: no horizontal overflow');
      await o.screenshot({ path: path.join(OUT, 'orbit-20-expanded.png') });
    }
    await s.browser.close();
  }
  // reduced motion: sample the first arc while the Orbit mounts
  for (const [label, os, pref, expectAnim] of [['app=system, OS=no-preference', false, 'system', true], ['app=system, OS=reduce', true, 'system', false], ['app=reduced, OS=no-preference', false, 'reduced', false]]) {
    const reduced = !expectAnim;
    const s = await boot(phone, 'en', 'dark', { reduced: os, name: `rm-${pref}-${os}`, mutate: (b) => { b.settings.motion = pref; } });
    await s.go('/app/insights');
    const samples = await s.page.evaluate(() => new Promise((res) => {
      const out = []; const t0 = performance.now();
      history.pushState({}, '', '/app/'); dispatchEvent(new PopStateEvent('popstate'));
      const tick = () => {
        const p = [...document.querySelectorAll('section svg path[stroke-linecap="round"]')][0];
        if (p) out.push(Math.round(performance.now() - t0) + 'ms:' + (p.getAttribute('stroke-dasharray') || '-'));
        if (performance.now() - t0 < 900) requestAnimationFrame(tick); else res(out);
      };
      requestAnimationFrame(tick);
    }));
    const partial = samples.filter((x) => { const v = parseFloat(x.split(':')[1]); return !isNaN(v) && v > 0 && v < 0.99; });
    console.log('    ', label, samples.slice(0, 3).join(' '), '...', samples.slice(-1)[0], `(${partial.length} partial frames)`);
    if (reduced) check(partial.length === 0, `${label}: arcs appear fully drawn, no draw-in animation`);
    else check(partial.length > 3, `${label}: arcs draw in over several frames`);
    await s.browser.close();
  }

  }
  if (!ONLY || ONLY.includes('rm')) {
  }
  if (!ONLY || ONLY.includes('win')) {
  // ---------- 2. Open windows ----------
  console.log('Open windows');
  {
    const s = await boot(phone, 'tr', 'dark', { name: 'windows' });
    await s.go('/app/planner');
    const card = s.page.locator('section', { hasText: L.tr.windows });
    const btns = card.getByRole('button');
    const labels = await btns.allInnerTexts();
    console.log('    today windows:', labels.map((x) => x.split('\n')[0]));
    check((await btns.count()) === 3, 'today: max 3 windows');
    check(labels.every((x) => x.split('\n')[0].split(' – ')[0] >= '10:45'), 'today: no window starts in the past (now 10:41)');
    const before = await s.idbCount('events');
    await s.tap(btns.first()); await sleep(800);
    const dlg = s.page.getByRole('dialog');
    const st = await dlg.getByLabel(L.tr.start).inputValue().catch(() => '?'); const en = await dlg.getByLabel(L.tr.end).inputValue().catch(() => '?');
    const first = labels[0].split('\n')[0].split(' – ')[0];
    check(st === first && en === (() => { const [h, m] = first.split(':').map(Number); const t = h * 60 + m + 30; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); })(), `draft prefilled ${st}–${en} (30 min from ${first})`);
    await s.page.keyboard.press('Escape'); await sleep(700);
    check((await s.idbCount('events')) === before, 'cancelling the draft writes nothing');
    await s.tap(btns.first()); await sleep(800);
    await s.page.getByPlaceholder(L.tr.eventPh).fill('Boşluk testi');
    await s.page.getByRole('dialog').getByRole('button', { name: L.tr.save }).click(); await sleep(900);
    check((await s.idbCount('events')) === before + 1 && (await s.page.getByRole('button', { name: /Boşluk testi/ }).count()), 'saving the draft creates a real event on the planner');
    const after = (await card.getByRole('button').allInnerTexts()).map((x) => x.split('\n')[0]);
    check(after[0] !== labels[0], `windows recompute after saving (${after[0]})`);
    await s.page.screenshot({ path: path.join(OUT, 'windows-tr-dark.png') });
    // past + future dates via the date strip
    await s.page.evaluate(() => { history.pushState({}, '', '/app/planner?d=2026-12-01'); dispatchEvent(new PopStateEvent('popstate')); }); await sleep(800);
    const strip = s.page.getByRole('button', { name: /^(1|Sal|Salı)/ });
    const prev = s.page.getByRole('button', { name: /Önceki|Geri|previous/i });
    console.log('    nav buttons:', await prev.count());
    if (await prev.count()) { await s.tap(prev.first()); await sleep(700); await s.tap(prev.first()); await sleep(700);
      check((await card.count()) === 0, 'past date: no windows card'); }
    const next = s.page.getByRole('button', { name: /Sonraki|İleri|next/i });
    if (await next.count()) { for (let i = 0; i < 4; i++) { await s.tap(next.first()); await sleep(500); }
      const fl = (await card.getByRole('button').allInnerTexts()).map((x) => x.split('\n')[0]);
      console.log('    future windows:', fl); check(fl.length > 0 && fl[0].startsWith('08:00'), 'future empty-ish date: windows start at 08:00'); }
    check(s.errors.length === 0, `no runtime errors (${s.errors.join(' | ')})`);
    await s.browser.close();
  }
  // late evening: after 21:30 -> no window; full day -> none
  {
    const s = await boot(phone, 'en', 'dark', { time: '2026-12-03T21:40:00Z', name: 'late' });
    await s.go('/app/planner');
    check((await s.page.locator('section', { hasText: L.en.windows }).count()) === 0, 'at 21:40 (less than 30 min to 22:00): no windows card');
    await s.browser.close();
  }

  }
  // ---------- 3. Replay ----------
  console.log('Replay');
  for (const lang of ['tr', 'en']) {
    const s = await boot(phone, lang, 'light', { name: `replay-${lang}` });
    await s.go('/app/insights');
    const r = s.page.locator('section', { hasText: L[lang].replay });
    check(await r.count(), `[${lang}] Replay card on weekly insights`);
    const days = r.getByRole('group').getByRole('button');
    const n = await days.count(); console.log('    day buttons:', n);
    check(n >= 1 && n <= 7, `[${lang}] ${n} day buttons`);
    const pressed = await days.evaluateAll((bs) => bs.map((b) => b.getAttribute('aria-pressed')));
    check(pressed[pressed.length - 1] === 'true', `[${lang}] last day selected by default`);
    await s.tap(days.first()); await sleep(400);
    const detail = await r.locator('[aria-live]').innerText();
    check((await days.first().getAttribute('aria-pressed')) === 'true', `[${lang}] tapping a day selects it ("${detail.replace(/\n/g, ' · ')}")`);
    await s.page.screenshot({ path: path.join(OUT, `replay-${lang}-light.png`), fullPage: false });
    await s.tap(s.page.getByRole('tab', { name: L[lang].month }).first()); await sleep(900);
    check((await r.count()) === 0, `[${lang}] monthly view has no Replay`);
    check(s.errors.length === 0, `[${lang}] no runtime errors (${s.errors.join(' | ')})`);
    await s.browser.close();
  }
  { // empty week
    const s = await boot(phone, 'en', 'dark', { name: 'replay-empty', mutate: (b) => { b.data.sessions = []; b.data.tasks = b.data.tasks.map((t) => ({ ...t, status: 'todo', completedAt: null })); } });
    await s.go('/app/insights');
    const r = s.page.locator('section', { hasText: L.en.replay });
    const txt = (await r.count()) ? await r.innerText() : '(no card)';
    check(/No task completions or focus time/.test(txt) || (await r.count()) === 0, `empty week: honest empty state (${(await r.count()) ? 'card shows quiet text' : 'card hidden'})`);
    check(s.errors.length === 0, `empty week: no runtime errors (${s.errors.join(' | ')})`);
    await s.browser.close();
  }

  // ---------- 4. Living UI ----------
  console.log('Living UI');
  for (const [t, phase] of [['04:59', 'night'], ['05:00', 'morning'], ['11:59', 'morning'], ['12:00', 'day'], ['17:59', 'day'], ['18:00', 'evening'], ['22:00', 'night']]) {
    const s = await boot(phone, 'en', 'dark', { time: `2026-12-03T${t}:00Z`, name: 'phase' });
    const got = await s.page.locator('.living-ambient').getAttribute('data-phase');
    check(got === phase, `${t} -> ${got}`);
    if (t === '11:59') {
      await s.page.clock.setSystemTime(new Date('2026-12-03T19:30:00Z'));
      await s.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await sleep(300);
      check((await s.page.locator('.living-ambient').getAttribute('data-phase')) === 'evening', 'returning to the app updates the phase immediately (11:59 -> 19:30 = evening)');
    }
    await s.browser.close();
  }

  // ---------- 5. Keyboard ----------
  {
    const s = await boot({ viewport: { width: 1440, height: 900 } }, 'en', 'dark', { name: 'kbd' });
    const more = orbitOf(s.page).getByRole('button', { name: L.en.more });
    await more.focus(); await s.page.keyboard.press('Enter'); await sleep(400);
    check((await orbitOf(s.page).locator('li').count()) === 6, 'keyboard: Enter on "show more" expands');
    const focusVisible = await s.page.evaluate(() => document.activeElement && getComputedStyle(document.activeElement).outlineStyle);
    check(focusVisible && focusVisible !== 'none', `keyboard: focused toggle shows an outline (${focusVisible})`);
    await s.browser.close();
  }

  const failed = results.filter((r) => !r.info && !r.ok);
  console.log(`\n${results.filter((r) => !r.info).length - failed.length}/${results.filter((r) => !r.info).length} interaction checks passed`);
  fs.writeFileSync(path.join(OUT, 'interaction-results.json'), JSON.stringify(results, null, 1));
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
