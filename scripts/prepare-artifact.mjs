/**
 * Turns `vite build --mode artifact` output into a page for a claude.ai Artifact:
 * the host supplies <html>/<head>/<body>, so this writes just the page content
 * (title, styles, root element, module script) with ./assets/* relative URLs.
 *   npm run build:artifact
 */
import { readFileSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../dist-artifact/', import.meta.url));
const html = readFileSync(out + 'app/index.html', 'utf8');
const pick = (re) => [...html.matchAll(re)].map((m) => m[0].replace(/\.\.\/assets\//g, './assets/'));
const scripts = pick(/<script type="module"[^>]*><\/script>/g);
const styles = pick(/<link rel="stylesheet"[^>]*>/g);
const preloads = pick(/<link rel="modulepreload"[^>]*>/g);
const themeInit = html.match(/<script>\s*\/\/ Apply the saved theme[\s\S]*?<\/script>/)?.[0] ?? '';

const page = `<title>Daylen</title>
<meta name="theme-color" content="#06080D" />
<meta name="description" content="Daylen — görevler, planlayıcı, alışkanlıklar, hedefler ve odak. Make every day yours." />
${themeInit}
<style>
  html, body { background: #06080d; color: #f5f9ff; }
  html[data-theme='light'], html[data-theme='light'] body { background: #f3f6fa; color: #0a1220; }
</style>
${styles.join('\n')}
${preloads.join('\n')}
<div id="root"></div>
${scripts.join('\n')}
`;
writeFileSync(out + 'index.html', page);
// Only the page and its assets are published; drop web-hosting leftovers.
for (const f of ['app', 'icons', '_headers', '_redirects', 'robots.txt', 'sitemap.xml', 'og.png', 'favicon.svg', 'logo.svg']) {
  rmSync(out + f, { recursive: true, force: true });
}
const assets = readdirSync(out + 'assets');
writeFileSync(out + 'files.json', JSON.stringify(Object.fromEntries(assets.map((a) => [`assets/${a}`, `dist-artifact/assets/${a}`])), null, 2));
console.log(`dist-artifact ready: index.html + ${assets.length} assets`);
