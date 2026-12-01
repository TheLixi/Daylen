/**
 * Captures Daylen's real UI (screens + individual components, 3x, transparent where useful)
 * from the production build served at BASE (default http://localhost:4173).
 *   node scripts/capture-ui.cjs
 */
const { createRequire } = require('node:module');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = createRequire(__filename)('playwright');
const { backup, TR, L } = require('./seed-data.cjs');

const BASE = process.env.BASE || 'http://localhost:4173';
const OUT = path.join(__dirname, '..', 'public', TR ? 'ui-tr' : 'ui');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const layout = {};

const HIDE_CHROME = `[aria-live="polite"]{display:none!important}`;
const BARE = `html,body{background:transparent!important}.ambient{display:none!important}`;
// components are captured without the floating nav on top of them
const TRANSPARENT = BARE + `nav[aria-label="Primary"], nav[aria-label="Primary"] + button{visibility:hidden!important}`;

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 797 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true,
    locale: TR ? 'tr-TR' : 'en-US', timezoneId: 'UTC', colorScheme: 'dark',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', e.message));
  await page.clock.install({ time: new Date('2026-12-03T10:41:00Z') });
  await page.goto(`${BASE}/app/?gl=low`);
  await page.clock.resume();
  await sleep(3000);
  const file = path.join(OUT, '..', 'seed-backup.json');
  fs.writeFileSync(file, JSON.stringify(backup));
  await page.locator('input[type=file]').setInputFiles(file);
  await sleep(2500);
  fs.unlinkSync(file);
  await page.addStyleTag({ content: HIDE_CHROME });

  const style = async (css) => page.evaluate((c) => {
    let el = document.getElementById('__cap');
    if (!el) { el = document.createElement('style'); el.id = '__cap'; document.head.appendChild(el); }
    el.textContent = c;
  }, css).then(() => sleep(450)); // let CSS transitions (visibility/opacity) finish
  const shot = async (name, opts = {}) => {
    await page.screenshot({ path: path.join(OUT, name + '.png'), ...opts });
    console.log('screen', name);
  };
  // page coordinates (viewport box + scroll), so positions survive scrolling
  const box = async (loc) => {
    const b = await loc.boundingBox();
    const sy = await page.evaluate(() => window.scrollY);
    return b && { x: +b.x.toFixed(1), y: +(b.y + sy).toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) };
  };
  const el = async (screen, name, loc) => {
    loc = loc.first();
    await loc.screenshot({ path: path.join(OUT, `${screen}-${name}.png`), omitBackground: true });
    layout[screen] ??= {};
    layout[screen][name] = await box(loc);
    console.log('  el', screen, name, JSON.stringify(layout[screen][name]));
  };
  const go = async (route, wait = 2600) => {
    await page.evaluate((r) => { window.history.pushState({}, '', r); window.dispatchEvent(new PopStateEvent('popstate')); }, route);
    await sleep(wait);
  };

  // ---------- TODAY ----------
  await go('/app/');
  await style('');
  await shot('today');
  await style(TRANSPARENT);
  await el('today', 'header', page.locator('main header'));
  await el('today', 'focus', page.locator('.neon-card'));
  await el('today', 'current', page.locator('button.card', { hasText: L('Current tasks', 'Bugünkü görevler') }));
  await el('today', 'progress', page.locator('button.card', { hasText: L('In progress', 'Devam eden') }));
  await el('today', 'completed', page.locator('button.card', { hasText: L('This week', 'Bu hafta') }));
  await el('today', 'next', page.locator('main section', { hasText: L('Next', 'Sıradaki') }));
  await el('today', 'habits', page.locator('button.card', { hasText: L('Habits', 'Alışkanlıklar') }));
  await style(BARE);
  await el('today', 'nav', page.locator('nav[aria-label="Primary"]').locator('xpath=..'));
  await style(TRANSPARENT);
  await page.mouse.wheel(0, 700);
  await sleep(900);
  await el('today', 'goals', page.locator('section.card', { hasText: L('Goals', 'Hedefler') }));
  await el('today', 'weekly', page.locator('section.card', { hasText: L('Weekly progress', 'Haftalık ilerleme') }));
  await page.mouse.wheel(0, -2000);
  await sleep(600);
  // full-length page (nav hidden; it is overlaid separately) and the same page without its cards
  const NAV_HIDDEN = `nav[aria-label="Primary"], nav[aria-label="Primary"] + button{visibility:hidden!important}`;
  await style(NAV_HIDDEN);
  await shot('today-full', { fullPage: true });
  await style(NAV_HIDDEN + `main header, main .neon-card, main button.card, main section{visibility:hidden!important}`);
  await shot('today-full-base', { fullPage: true });
  await style('');

  // ---------- PLANNER ----------
  await go('/app/planner', 3200);
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(500);
  await shot('planner-top');
  await style(`[aria-label="dates"]{visibility:hidden!important}`);
  await shot('planner-top-nostrip');
  await style('');
  // scroll so 09:00–17:00 is in view
  await page.evaluate(() => window.scrollTo(0, 64 * 9 - 40 + 280));
  await sleep(900);
  await shot('planner');
  layout.plannerScroll = await page.evaluate(() => window.scrollY);
  await style(TRANSPARENT);
  const EVENTS = [
    ['daily-standup', L('Daily standup', 'Günlük toplantı')],
    ['meeting-with-product-team', L('Meeting with product team', 'Ürün ekibiyle toplantı')],
    ['lunch-with-elif', L('Lunch with Elif', 'Elif ile öğle yemeği')],
    ['finalize-launch-keynote', L('Finalize launch keynote', 'Lansman sunumunu tamamla')],
    ['design-review', L('Design review', 'Tasarım incelemesi')],
  ];
  for (const [key, t] of EVENTS) {
    await el('planner', key, page.getByRole('button', { name: new RegExp(t) }).locator('xpath=..'));
  }
  await style(`main [role="slider"]{visibility:hidden!important} main .absolute.z-10.flex{visibility:hidden!important} main .pointer-events-none.absolute.right-0.z-20{visibility:hidden!important}`);
  await shot('planner-base');
  await style('');
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(400);
  await style(TRANSPARENT);
  await el('planner', 'datestrip', page.locator('[aria-label="dates"]'));
  await el('planner', 'tabs', page.locator('[role="tablist"]'));
  await style('');

  // ---------- FOCUS ----------
  await go('/app/focus');
  await shot('focus');
  await style(TRANSPARENT);
  await el('focus', 'card', page.locator('main section.card').first());
  await el('focus', 'ring', page.locator('main .my-7'));
  await style(`main svg.absolute.-rotate-90, main .num.text-\\[clamp\\(48px\\,14vw\\,76px\\)\\]{visibility:hidden!important}`);
  await shot('focus-base');
  await style('');

  // ---------- HABITS ----------
  await go('/app/habits');
  await shot('habits');
  await style(TRANSPARENT);
  await el('habits', 'summary', page.locator('main section.card').first());
  for (const [key, h] of [['morning-walk', L('Morning walk', 'Sabah yürüyüşü')], ['read-minutes', L('Read 20 minutes', '20 dakika okuma')], ['meditate', L('Meditate', 'Meditasyon')], ['drink-water', L('Drink water', 'Su iç')]]) {
    await el('habits', key, page.locator('main li', { hasText: h }));
  }
  await style('');

  // ---------- PROJECT ----------
  await go('/app/projects/g_launch', 3000);
  await shot('project');
  await style(TRANSPARENT);
  await el('project', 'progress', page.locator('main section.card').first());
  await el('project', 'milestones', page.locator('main section.card', { hasText: L('Milestones', 'Kilometre taşları') }));
  await style('');
  await go('/app/projects', 2600);
  await shot('projects');

  // ---------- INSIGHTS ----------
  await go('/app/insights', 3200);
  await shot('insights');
  await style(TRANSPARENT);
  await el('insights', 'activity', page.locator('main section.card', { hasText: L('Activity', 'Aktivite') }));
  await el('insights', 'kpis', page.locator('main .grid').first());
  await style('');

  // ---------- TASKS / NOTES ----------
  await go('/app/tasks');
  await shot('tasks');
  await style(TRANSPARENT);
  for (const [key, t] of [['finalize-launch-keynote', L('Finalize launch keynote', 'Lansman sunumunu tamamla')], ['review-design-system-tokens', L('Review design system tokens', 'Tasarım sistemini gözden geçir')], ['pay-electricity-bill', L('Pay electricity bill', 'Elektrik faturasını öde')]]) {
    await el('tasks', key, page.locator('main li', { hasText: t }));
  }
  await style('');
  await go('/app/notes/n1', 2600);
  await shot('note');

  fs.writeFileSync(path.join(__dirname, '..', 'src', TR ? 'ui-layout-tr.json' : 'ui-layout.json'), JSON.stringify({ viewport: { w: 390, h: 797, statusBar: 47, scale: 3 }, ...layout }, null, 2));
  await browser.close();
  console.log('done');
})().catch((e) => { console.error(e); process.exit(1); });
