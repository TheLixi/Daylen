/**
 * End-to-end smoke test (Playwright, mobile viewport).
 *   npm run build && npm run preview   # in one terminal
 *   npm run test:e2e                   # in another
 * Requires the `playwright` package (npm i -D playwright && npx playwright install chromium).
 */
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE_URL || 'http://localhost:4173';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (cond, msg) => {
  if (!cond) throw new Error('Assertion failed: ' + msg);
  console.log('  ✓ ' + msg);
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 13'], locale: 'tr-TR' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  const dialog = () => page.getByRole('dialog');

  await page.goto(BASE + '/app/');
  await sleep(2600);
  await page.getByRole('button', { name: 'Başlayalım' }).click();
  await page.getByPlaceholder('Sana nasıl hitap edelim?').fill('Test');
  await page.getByRole('button', { name: 'Atla' }).click();
  await sleep(1200);
  assert(await page.getByText('Test!').count(), 'onboarding completes and greets by name');
  const swRegistered = await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length > 0);
  assert(swRegistered, 'service worker is registered (offline support)');
  const orbit = page.locator('section', { hasText: 'Daylen Orbit' }).first();
  assert(await orbit.getByRole('button', { name: 'Etkinlik ekle' }).count(), 'Orbit card shows its empty state on a fresh day');

  await page.getByRole('button', { name: 'Hızlı ekle' }).first().click();
  await page.getByRole('menuitem', { name: 'Görev' }).click();
  await page.getByPlaceholder('Ne yapılması gerekiyor?').fill('Smoke görevi');
  await dialog().getByRole('button', { name: 'Yüksek', exact: true }).click();
  await page.getByLabel('Başlangıç').fill('09:00');
  await page.getByLabel('Bitiş').fill('10:00');
  await dialog().getByRole('button', { name: 'Kaydet' }).click();
  await sleep(600);
  const orbitRow = orbit.getByRole('button', { name: /Smoke görevi/ });
  assert((await orbitRow.count()) && /09:00 – 10:00/.test(await orbitRow.innerText()), 'time-blocked task appears in Daylen Orbit');
  await orbitRow.tap();
  await sleep(700);
  assert(await dialog().getByPlaceholder('Ne yapılması gerekiyor?').count(), 'tapping an Orbit row opens the task sheet');
  await page.keyboard.press('Escape');
  await sleep(600);

  await page.getByRole('button', { name: 'Hızlı ekle' }).first().click();
  await page.getByRole('menuitem', { name: 'Alışkanlık' }).click();
  await page.getByPlaceholder('ör. 10 dakika yürüyüş').fill('Su iç');
  await dialog().getByRole('button', { name: 'Kaydet' }).click();
  await sleep(600);

  await page.goto(BASE + '/app/tasks');
  await sleep(3200);
  await page.getByRole('checkbox', { name: 'Smoke görevi' }).click();
  await sleep(600);
  assert((await page.getByRole('checkbox', { name: 'Smoke görevi' }).getAttribute('aria-checked')) === 'true', 'task can be completed');

  await page.goto(BASE + '/app/habits');
  await sleep(3200);
  await page.getByRole('button', { name: 'Su iç' }).last().click();
  await sleep(400);
  assert(await page.getByText('1/1').count(), 'habit check-in updates progress');

  await page.reload();
  await sleep(3200);
  const counts = await page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open('daylen');
        r.onsuccess = () => {
          const tx = r.result.transaction(['tasks', 'habits'], 'readonly');
          const out = {};
          let n = 0;
          for (const s of ['tasks', 'habits'])
            tx.objectStore(s).count().onsuccess = (e) => {
              out[s] = e.target.result;
              if (++n === 2) res(out);
            };
        };
      }),
  );
  assert(counts.tasks === 1 && counts.habits === 1, 'data survives a reload (IndexedDB)');

  await page.goto(BASE + '/app/planner');
  await sleep(3200);
  assert(await page.getByRole('button', { name: /Smoke görevi/ }).count(), 'time-blocked task appears on the planner');

  // repeating event + resize on the timeline (touch)
  await page.getByRole('button', { name: 'Hızlı ekle' }).first().click();
  await page.getByRole('menuitem', { name: 'Etkinlik' }).click();
  await page.getByPlaceholder('Etkinlik adı').fill('Seri etkinlik');
  await dialog().locator('input[type=time]').first().fill('12:00');
  await dialog().locator('input[type=time]').nth(1).fill('12:30');
  await dialog().getByRole('button', { name: 'Günlük', exact: true }).click();
  await dialog().getByRole('button', { name: 'Kaydet' }).click();
  await sleep(600);
  await page.getByRole('button', { name: 'next' }).click();
  await sleep(700);
  assert(await page.getByRole('button', { name: /Seri etkinlik/ }).count(), 'daily event repeats on the next day');
  await page.getByRole('button', { name: /Seri etkinlik/ }).evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await sleep(400);
  const hb = await page.getByRole('slider').first().boundingBox();
  const cdp = await ctx.newCDPSession(page);
  const x = hb.x + hb.width / 2;
  const y = hb.y + hb.height / 2;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 8; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + i * 4 }] });
    await sleep(30);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await sleep(700);
  const events = await page.evaluate(
    () =>
      new Promise((res) => {
        const r = indexedDB.open('daylen');
        r.onsuccess = () => {
          const q = r.result.transaction('events').objectStore('events').getAll();
          q.onsuccess = () => res(q.result);
        };
      }),
  );
  const series = events.find((e) => e.recurrence);
  const single = events.find((e) => !e.recurrence);
  assert(series && series.end === '12:30' && series.exceptions.length === 1, 'resizing one occurrence leaves the series unchanged');
  assert(single && single.end === '13:00', 'resized occurrence becomes its own event (12:00–13:00)');

  assert(errors.length === 0, 'no runtime errors (' + errors.join(' | ') + ')');
  await browser.close();
  console.log('E2E smoke passed');
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
