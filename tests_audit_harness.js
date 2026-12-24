// Harness headless: memuat game dengan Chrome + WebGL software, menjalankan skrip uji.
const { chromium } = require('/home/claude/.npm-global/lib/node_modules/playwright');
const path = require('path');
async function launch(dir, opts = {}) {
  const q = opts.query || '';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true,
    args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const ctx = await browser.newContext({ viewport: opts.viewport || { width: 844, height: 390 }, hasTouch: true, isMobile: !!opts.mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERROR: ' + e.message + ' @ ' + String(e.stack||'').split('\n').slice(1,3).join(' | ')));
  page.on('console', m => { if (m.type() === 'error') errors.push('CONSOLE: ' + m.text()); });
  if (opts.pre) await opts.pre(page);
  await page.goto('file://' + path.resolve(dir, 'index.html') + q);
  await page.waitForFunction(() => window.JKM && JKM.rpg && JKM.Game && JKM.Game.renderer, null, { timeout: 30000 });
  return { browser, page, errors };
}
module.exports = { launch };
