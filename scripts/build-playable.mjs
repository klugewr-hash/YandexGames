import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const assetsDir = path.join(distDir, 'assets');

const MIME_BY_EXT = {
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml'
};

function findSingleAsset(ext) {
  if (!fs.existsSync(assetsDir)) {
    throw new Error(`Missing ${assetsDir}. Run "npm run build" first.`);
  }
  const matches = fs
    .readdirSync(assetsDir)
    .filter((name) => name.endsWith(ext))
    .sort();
  if (matches.length !== 1) {
    throw new Error(`Expected exactly 1 ${ext} bundle in dist/assets, found ${matches.length}: ${matches.join(', ')}`);
  }
  return path.join(assetsDir, matches[0]);
}

function inlineCssAssets(cssText) {
  return cssText.replace(/url\((['"]?)([^)'"]+)\1\)/g, (full, _quote, rawUrl) => {
    if (
      rawUrl.startsWith('data:') ||
      rawUrl.startsWith('http://') ||
      rawUrl.startsWith('https://') ||
      rawUrl.startsWith('#')
    ) {
      return full;
    }
    const cleanRel = rawUrl.split('?')[0].split('#')[0];
    const resolved = path.resolve(assetsDir, cleanRel);
    if (!fs.existsSync(resolved)) {
      return full;
    }
    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME_BY_EXT[ext];
    if (!mime) {
      return full;
    }
    const b64 = fs.readFileSync(resolved).toString('base64');
    return `url("data:${mime};base64,${b64}")`;
  });
}

function buildStandaloneHtml() {
  const cssPath = findSingleAsset('.css');
  const jsPath = findSingleAsset('.js');

  const rawCss = fs.readFileSync(cssPath, 'utf8');
  const inlinedCss = inlineCssAssets(rawCss).replace(/<\/style/gi, '<\\/style');

  let js = fs.readFileSync(jsPath, 'utf8');
  // Strip Vite's modulepreload polyfill so classic <script> works cleanly on file:// and strict HTML viewers
  js = js.replace(/^\(function\(\)\{const [a-zA-Z0-9_$]+=document\.createElement\("link"\)\.relList;[\s\S]*?\}\)\(\);\s*/, '');
  // Escape closing script tags and HTML comment openers inside JS string literals
  js = js.replace(/<\/script/gi, '<\\/script');
  js = js.replace(/<!--/g, '\\x3c!--');

  const html = `<!doctype html>
<html lang="ru">
  <head>
    <meta charset="UTF-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
    />
    <meta name="theme-color" content="#1c221e" />
    <link
      rel="icon"
      type="image/svg+xml"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='12' fill='%2316120e'/%3E%3Ccircle cx='32' cy='32' r='22' fill='none' stroke='%23f0a43b' stroke-width='5'/%3E%3Ctext x='32' y='40' text-anchor='middle' font-family='sans-serif' font-size='22' font-weight='800' fill='%23ffd07a'%3E9%3C/text%3E%3C/svg%3E"
    />
    <title>Ночная смена: КПП-9</title>
    <style>${inlinedCss}</style>
  </head>
  <body>
    <div id="app"></div>
    <script>
      (function () {
        function showFatalError(err) {
          var app = document.getElementById('app');
          if (!app) return;
          var msg = err && (err.stack || err.message || String(err));
          app.innerHTML =
            '<div style="padding:24px;color:#ffd37a;background:#1c221e;font-family:monospace;white-space:pre-wrap">' +
            'Ошибка запуска КПП-9:\\n' +
            String(msg).replace(/</g, '&lt;') +
            '</div>';
        }
        function boot() {
          try {
${js}
          } catch (err) {
            showFatalError(err);
          }
        }
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', boot, { once: true });
        } else {
          boot();
        }
      })();
    </script>
  </body>
</html>
`;

  return html;
}

const html = buildStandaloneHtml();
const extraTargets = process.argv.slice(2).map((p) => path.resolve(p));
const targets = [path.join(rootDir, 'play.html'), ...extraTargets];

for (const target of targets) {
  fs.writeFileSync(target, html, 'utf8');
  const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`Built standalone playable HTML -> ${target} (${kb} KB)`);
}
