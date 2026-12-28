// Capturas de la app: node pruebas/ver.js ancho alto archivo [guion JS] [full]
// Sin internet, FUENTE=/ruta/archivo.woff2 pone la tipografía Archivo desde el disco
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { chrome, APP, dir } = require('./entorno.js');
(async () => {
  const [w, h, out, guion, full] = process.argv.slice(2), b = await chromium.launch({ ...chrome, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  const vistos = new Set(), una = (...a) => { const t = a.join(' '); if (!vistos.has(t) && vistos.size < 12) { vistos.add(t); console.log(t); } };
  p.on('pageerror', e => una('ERROR', e.message, (e.stack || '').split('\n')[1])); p.on('console', m => ['error', 'warning'].includes(m.type()) && !/ERR_|Failed to load/.test(m.text()) && una('consola', m.text()));
  const f = process.env.FUENTE; if (f) {
    await p.route(/fonts\.googleapis\.com/, r => r.fulfill({ contentType: 'text/css', body: `@font-face{font-family:Archivo;src:url(https://fonts.gstatic.com/a.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%}` }));
    await p.route(/fonts\.gstatic\.com/, r => r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(f) }));
  }
  await p.addInitScript(() => { window.__pruebas = {}; });
  await p.addInitScript({ path: path.join(__dirname, 'fire-falsa.js') });
  await p.goto(dir(APP)); await p.waitForTimeout(350);
  if (guion) { const r = await p.evaluate(`(async()=>{const espera=ms=>new Promise(r=>setTimeout(r,ms));${guion}})()`); if (r !== undefined) console.log(JSON.stringify(r)); await p.waitForTimeout(250); }
  console.log('desborde horizontal', await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'fuente', await p.evaluate(() => document.fonts.check('700 20px Archivo')), 'alto', await p.evaluate(() => document.documentElement.scrollHeight));
  await p.screenshot({ path: out, fullPage: full === 'full' }); await b.close();
})();
