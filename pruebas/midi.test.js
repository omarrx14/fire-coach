// Escribe el loop y la canción de cada género, con cada opción, y los revisa por dentro. Después midi_check.py los lee con otra librería
const T = require('../src/teoria.js'), K = require('../src/cancion.js'), M = require('../src/midi.js'), fs = require('fs'), assert = require('assert');
const SAL = require('./entorno.js').carpeta('mid');
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); }, si = (x, m) => { n++; assert(x, m); };
const revisa = (P, fin, id) => { const canales = P.map(p => p.canal); ok(new Set(canales).size, canales.length, id); si(P.length <= 16, id + ' caben en 16 canales'); for (const p of P) for (const x of p.notas) si(x.a >= 0 && x.b > x.a && x.b <= fin && x.n >= 0 && x.n <= 127 && x.v >= 1 && x.v <= 127 && Number.isInteger(x.a) && Number.isInteger(x.b) && Number.isInteger(x.n), `${id} ${p.nombre} ${JSON.stringify(x)}`); };
for (const g in T.GENEROS) {
  const e = T.preset(g);
  for (const bateria of ['fpc', 'canales']) for (const acordes of ['suena', 'sostenidos']) for (const tiempo of ['suena', 'rejilla']) {
    const op = { bateria, acordes, tiempo }, id = `${g}-${bateria}-${acordes}-${tiempo}`, { pistas, fin } = M.pistas(e, op); revisa(pistas, fin, id); ok(fin, T.largo(e) * 120); fs.writeFileSync(`${SAL}/loop-${id}.mid`, M.archivo(e, op));
    // A la rejilla: todo cae en un dieciseisavo exacto (menos los redobles de hats, que lo parten)
    if (tiempo === 'rejilla') for (const p of pistas) for (const x of p.notas) if (!/Hats|Bater/.test(p.nombre)) ok(x.a % 120, 0, id + ' ' + p.nombre + ' ' + x.a);
  }
  // Capas apagadas no salen
  ok(M.pistas({ ...e, capas: [false, true, false, true] }).pistas.map(p => p.nombre), [g === 'x' ? '' : 'Bajo', g === 'acid' ? 'Línea 303' : 'Melodía']);
  for (const f in K.FORMAS) {
    const { can } = K.formar(e, null, f), plan = K.plan(e, can).map(u => ({ ...u, nombre: K.nombre(g, u.rol) }));
    for (const op of [{ plan }, { plan, tiempo: 'rejilla', acordes: 'sostenidos', bateria: 'canales' }]) {
      const { pistas, fin } = M.pistas(e, op), id = `${g} ${f}`; revisa(pistas, fin, id); ok(fin, (can.orden.length * 64 + 16) * 120, id);
      // Cada parte suena solo con sus capas
      const en = (nombre, u) => pistas.filter(p => p.nombre === nombre).flatMap(p => p.notas).some(x => x.a >= u * 7680 + 240 && x.a < (u + 1) * 7680 - 240);
      plan.forEach((U, u) => { if (g !== 'acid' || U.e.steps.some(d => d)) ok(en('Acordes', u), U.e.capas[2], `${id} pad ${u} acordes`); ok(en('Bajo', u), U.e.capas[1] && (g !== 'trap' || U.e.drums[0].includes('1') || true), `${id} pad ${u} bajo`); ok(en(g === 'acid' ? 'Línea 303' : 'Melodía', u), U.e.capas[3], `${id} pad ${u} melodía`); });
      // Termina en la tónica
      const bajo = pistas.find(p => p.nombre === 'Bajo'), ult = plan[plan.length - 1].e; if (bajo && ult.capas[1]) ok(bajo.notas[bajo.notas.length - 1].n % 12, ult.key, id + ' cierra en la tónica');
      fs.writeFileSync(`${SAL}/cancion-${g}-${f}${op.tiempo ? '-rejilla' : ''}.mid`, M.archivo(e, op));
    }
  }
}
console.log('midi:', n, 'comprobaciones bien,', fs.readdirSync(SAL).length, 'archivos');
