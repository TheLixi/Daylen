// Render selected frames of one or more compositions to PNGs with one bundle (QC helper).
//   node scripts/stills.mjs <outDir> <scale> <compId>=<frame,frame,...> [<compId>=<frames> ...]
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition, openBrowser } from '@remotion/renderer';
import path from 'node:path';
import fs from 'node:fs';
const [outDir, scaleArg, ...jobs] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const serveUrl = process.env.SERVE_URL || (await bundle({ entryPoint: path.resolve('src/index.ts'), webpackOverride: (c) => c }));
const browser = await openBrowser('chrome', { chromiumOptions: { gl: 'swangle' } });
for (const job of jobs) {
  const [id, framesArg] = job.split('=');
  const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, chromiumOptions: { gl: 'swangle' } });
  for (const frame of framesArg.split(',').map(Number)) {
    const t0 = Date.now();
    await renderStill({ composition, serveUrl, frame, output: path.join(outDir, `${id}-${String(frame).padStart(4, '0')}.png`), puppeteerInstance: browser, scale: Number(scaleArg || 1), chromiumOptions: { gl: 'swangle' }, timeoutInMilliseconds: 240000 });
    console.log(id, frame, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
}
await browser.close({ silent: true });
