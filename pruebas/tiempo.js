// En tiempo real: con cuánta anticipación se programa cada paso mientras tocas todo (si baja de 0, se oye tarde)
const { chromium } = require('playwright'), path = require('path'), { chrome, APP, dir } = require('./entorno.js');
(async () => {
  const b = await chromium.launch({ ...chrome, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1280, height: 860 } });
  p.on('pageerror', e => console.log('ERROR', e.message)); await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.__pruebas = {}; }); await p.addInitScript({ path: path.join(__dirname, 'fire-falsa.js') }); await p.goto(dir(APP)); await p.waitForTimeout(300);
  for (const [g, forma] of [[0, 9], [3, 12], [5, 9], [6, 10], [7, 13]]) console.log(await p.evaluate(async ([g, forma]) => {
    const espera = ms => new Promise(r => setTimeout(r, ms)), F = __fire; document.querySelector('#conectar i') && !__pruebas.fire.lista && document.querySelector('#conectar').click(); await espera(150);
    F.boton(0x2c); F.pad(8 + g); F.pad(8 + g); await espera(1200); F.boton(0x32); F.pad(forma); F.boton(0x33); const m = __pruebas.motor(), pr = m.programar.bind(m), l = []; m.programar = (a, t, P) => { l.push(t - m.ctx.currentTime); pr(a, t, P); }; const largos = []; let t0 = performance.now(), ob = new PerformanceObserver(x => x.getEntries().forEach(e => largos.push(e.duration))); ob.observe({ entryTypes: ['longtask'] });
    await espera(2500); const quieto = [Math.min(...l), l.length]; l.length = 0;
    for (let i = 0; i < 60; i++) { F.tocar(0xb0, 0x10 + i % 4, i % 8 < 4 ? 3 : 125); if (i % 6 === 0) F.pad([1, 4, 3, 6, 0, 7, 2, 5][i / 6 % 8]); if (i % 10 === 5) F.pad(16 + i % 14); if (i % 20 === 10) F.boton([0x2c, 0x2d, 0x2e][i / 20 | 0]); if (i % 20 === 13) { F.pad(34 + i % 9); F.pad(i % 7); } if (i % 20 === 15) F.boton(0x32); if (i === 30) F.boton(0x21); if (i === 44) F.pad(8 + (forma - 7) % 7); await espera(70); }
    m.programar = pr; F.boton(0x34); ob.disconnect(); await espera(300);
    return `${__pruebas.est().genre.padEnd(12)} sin tocar nada: ${(quieto[0] * 1000).toFixed(0)} ms de margen en ${quieto[1]} pasos; tocando todo: ${(Math.min(...l) * 1000).toFixed(0)} ms en ${l.length} pasos; tarde: ${l.filter(x => x < 0).length}; tarea más larga ${Math.max(0, ...largos).toFixed(0)} ms`;
  }, [g, forma]));
  await b.close();
})();
