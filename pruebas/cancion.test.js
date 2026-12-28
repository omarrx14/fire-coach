const T = require('../src/teoria.js'), C = require('../src/coach.js'), K = require('../src/cancion.js'), assert = require('assert');
let n = 0; const si = (x, m) => { n++; assert(x, m); }, ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
const az = (s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296)(5), R = m => Math.floor(az() * m), LG = Object.keys(T.GENEROS), LF = Object.keys(K.FORMAS), LS = Object.keys(T.ESCALAS);
const raro = g => ({ ...T.preset(g), key: R(12), scale: LS[R(8)], ext: Object.keys(T.EXTENSIONES)[R(5)], inv: R(3), bars: [1, 2, 4][R(3)], steps: Array.from({ length: 16 }, () => R(7)), melody: Array.from({ length: 16 }, () => R(8) - 1), drums: Array.from({ length: 4 }, () => Array.from({ length: 16 }, () => R(2)).join('')), macros: Array.from({ length: 4 }, () => az()) });
const texto = x => si(x && !/undefined|NaN|null/.test(x), String(x));
const valida = (e, s, m) => {
  si(s.steps.length === 16 && s.steps.every(x => Number.isInteger(x) && x >= 0 && x < 7), m); si(s.melody.length === 16 && s.melody.every(x => Number.isInteger(x) && x >= -1 && x < 7), m + ' ' + s.melody); si(s.drums.every(x => /^[01]{16}$/.test(x)), m); si(s.macros.every(x => x >= 0 && x <= 1), m);
  si(s.capas.length === 4 && s.capas.some(Boolean), m); ok(Object.keys(s).sort(), K.CAMPOS.slice().sort(), m); const en = K.energia(K.completa(e, s)); si(en >= 0 && en <= 100, m + ' energía ' + en);
};
const piso = {};
// Los 8 presets con las 7 formas
for (const g of LG) for (const f of LF) {
  const e = T.preset(g), antes = JSON.stringify(e), { can, hechas } = K.formar(e, null, f), P = K.plan(e, can), m = g + ' ' + f, l = K.partes(f, g); ok(JSON.stringify(e), antes, 'no toca el loop');
  ok(can.orden.length, l.reduce((t, x) => t + x[1], 0)); si(can.orden.length <= K.MAX); can.orden.forEach(r => si(can.secc[r], m)); ok(can.secc[K.principal(g)], K.seccion(e), 'el loop queda igual'); for (const r of hechas) valida(e, can.secc[r], m + ' ' + r);
  ok(K.formaDe(g, can.orden), LF.find(x => String(K.partes(x, g)) === String(l)), m); ok(P.length, can.orden.length);
  P.forEach((U, i) => { si(U.pos0 % 64 === 0 && U.pos0 < U.total && U.total % 64 === 0, m); ok(U.entra, U.pos0 === 0); ok(U.rol, can.orden[i]); ok(U.ultima, i === P.length - 1 || (P[i + 1] && P[i + 1].rol === U.rol && P.slice(i).every(x => x.rol === U.rol) && i === P.length - 1)); if (i && !U.entra) ok(U.pos0, P[i - 1].pos0 + 64); });
  const A = K.analizar(e, can); si(A.total >= 88, `${m} empieza en ${A.total}`); piso[f] = Math.min(piso[f] || 100, A.total); A.consejos.forEach(c => texto(c.texto)); si(f !== K.TIPICA[g] || A.total >= 93, `${m} es la típica y empieza en ${A.total}`);
  // En estilo clásico se empieza y se acaba en la tónica, y el tema B está en un tono vecino
  if (g === 'clasica') { ok(can.secc[can.orden[can.orden.length - 1]].steps[15], 0); ok(can.secc[can.orden[can.orden.length - 1]].key, e.key); if (can.secc.coro) ok([can.secc.coro.key, can.secc.coro.scale], [(e.key + 3) % 12, 'mayor']); }
}
console.log('lo mínimo con que empieza cada forma:', JSON.stringify(piso));
// Loops de cualquier tipo: las partes son válidas, el coach siempre sube a lo que promete y termina
let pasosMax = 0, minimo = 100;
for (let v = 0; v < 90; v++) {
  const e = v % 3 ? raro(LG[v % 8]) : { ...T.preset(LG[v % 8]), key: R(12), scale: LS[R(8)] }; let can = null;
  if (v % 4 === 0) { can = K.nueva(e, K.ROLES[R(8)]); for (let i = 0; i < 4; i++) { const r = K.ROLES[R(8)]; if (!can.secc[r]) can = K.crear(K.completa(e, can.secc[can.rol]), can, r); valida(e, can.secc[r], 'crear ' + r); } can = { ...can, orden: Array.from({ length: 1 + R(16) }, () => Object.keys(can.secc)[R(Object.keys(can.secc).length)]) }; }
  else can = K.formar(e, null, LF[R(7)]).can;
  let E = K.completa(e, can.secc[can.rol]), a = K.analizar(E, can), pasos = 0;
  for (;;) {
    si(a.total >= 0 && a.total <= 100); for (const k in a.sub) si(a.sub[k] >= 0 && a.sub[k] <= 100, k + a.sub[k]); a.consejos.forEach(c => texto(c.texto));
    const s = K.sugerir(E, can); if (!s) break; texto(s.texto); texto(s.porque); texto(s.corto); const previo = a.exacto; can = s.can; Object.keys(can.secc).forEach(r => valida(e, can.secc[r], 'sugerida ' + r)); si(can.orden.every(r => can.secc[r]) && can.orden.length <= 48); E = K.completa(E, can.secc[can.rol]); a = K.analizar(E, can); ok(a.total, s.nuevoTotal, 'llega a lo prometido'); if (!s.forma) si(a.exacto > previo); si(++pasos < 80, 'no termina');
  }
  pasosMax = Math.max(pasosMax, pasos); if (can.orden.length > 1) minimo = Math.min(minimo, a.total);
}
console.log('siguiendo al coach desde canciones al azar: mínimo final', minimo, 'en', pasosMax, 'pasos como máximo');
// Mover toda la canción o solo una parte
for (const g of LG) {
  const e = T.preset(g), { can } = K.formar(e, null, K.TIPICA[g]), sube = { ...e, key: (e.key + 5) % 12, macros: e.macros.map((v, i) => (i ? v : Math.min(1, v + .2))) }, c = K.propagar(can, e, sube);
  for (const r in can.secc) { ok(c.secc[r].key, (can.secc[r].key + 5) % 12); si(Math.abs(c.secc[r].macros[0] - Math.min(1, can.secc[r].macros[0] + sube.macros[0] - e.macros[0])) < 1e-9); ok(c.secc[r].steps, can.secc[r].steps); }
  const solo = K.guardarParte(can, sube); for (const r in can.secc) r === can.rol ? ok(solo.secc[r].key, sube.key) : ok(solo.secc[r], can.secc[r]);
  si(K.firma({ ...can, rol: Object.keys(can.secc)[1] }) === K.firma(can) && K.firma(c) !== K.firma(can) && K.firma(null) === '');
  for (const r of K.ROLES) { texto(K.nombre(g, r)); texto(K.corto(g, r)); }
}
ok([K.reloj(0), K.reloj(59.6), K.reloj(61), K.reloj(125)], ['0:00', '0:59', '1:01', '2:05']);
// Cada género conserva lo suyo: en Clásica nadie trae jazz ni batería ajena, y en Acid el acorde no se mueve salvo en el break
for (const f of LF) { const e = T.preset('clasica'), { can } = K.formar(e, null, f); for (const r in can.secc) { ok(can.secc[r].ext, 'triada'); si(!/[+]/.test(can.secc[r].steps.map(d => T.acorde(can.secc[r].key, can.secc[r].scale, d, 'triada').romano).join('')), 'sin aumentados'); } const a = T.preset('acid'), k = K.formar(a, null, f).can; for (const r in k.secc) if (r !== 'puente') ok(k.secc[r].steps, a.steps); }
console.log(`canción: ${n} comprobaciones bien`);
