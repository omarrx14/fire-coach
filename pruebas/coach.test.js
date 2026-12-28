const T = require('../src/teoria.js'), C = require('../src/coach.js'), assert = require('assert');
let n = 0; const si = (x, m) => { n++; assert(x, m); };
const P = g => T.preset(g);
si(Object.values(C.PESOS).reduce((a, b) => a + b) === 100);
// Tabla de transiciones del handoff
si(C.transicion(1, 4) === 100 && C.transicion(4, 0) === 100 && C.transicion(0, 4) === 95 && C.transicion(0, 3) === 90 && C.transicion(4, 5) === 88 && C.transicion(4, 3) === 35);
si(Math.round(C.analizar({ ...P('techno'), steps: Array(16).fill(0) }).sub.coherencia) === 32, 'un solo acorde = 32');
[[49, 'En bruto'], [50, 'Va tomando forma'], [64, 'Va tomando forma'], [65, 'Sólida'], [77, 'Sólida'], [78, 'Muy buena'], [89, 'Muy buena'], [90, 'Lista para producir']].forEach(([t, v]) => si(C.veredicto(t) === v));

console.log('Presets:');
for (const g in T.GENEROS) {
  const a = C.analizar(P(g)), s = C.sugerir(P(g));
  console.log(g.padEnd(8), String(a.total).padStart(3), a.veredicto.padEnd(20), JSON.stringify(a.sub), '\n   ·', a.consejos.map(c => c.texto).join('\n   · '), '\n   →', s && `${s.texto} ${s.porque} (+${s.gana})`);
}
const baja = (g, x, k) => { const a = C.analizar(P(g)), b = C.analizar({ ...P(g), ...x }); si(k ? b.sub[k] < a.sub[k] : b.total < a.total, `${g} ${JSON.stringify(x)} ${a.total}→${b.total}`); return b; };
// Casos que el handoff pide
let r = baja('techno', { drums: [P('techno').drums[0], '0'.repeat(16), P('techno').drums[2], P('techno').drums[3]] }, 'ritmo');
si(r.consejos.some(c => /Falta la caja en el 2 y el 4/.test(c.texto)), 'consejo de caja');
r = baja('techno', { melody: [0,1,2,3,4,5,6,5,4,3,2,1,0,1,2,3] }, 'melodia');
si(r.consejos.some(c => /respire/.test(c.texto)), 'melodía sin silencios');
r = baja('techno', { bpm: 90 }, 'identidad'); si(r.consejos.some(c => /tempo se salió del rango de Techno/.test(c.texto)));
r = baja('clasica', { ext: 'novena' }, 'color'); si(r.sub.color === 35);
si(C.analizar(P('lofi')).sub.color === 100, 'novenas en Lo-fi = 100');
r = baja('techno', { steps: [0,0,0,0,3,3,3,3,1,1,1,1,3,3,3,3] }, 'resolucion'); si(r.consejos.some(c => /no aparece la dominante/.test(c.texto)));
si(!C.analizar(P('clasica')).consejos.some(c => /caja/i.test(c.texto)), 'Clásica no pide caja');
si(C.analizar(P('trap')).sub.ritmo >= 90 && C.analizar(P('dnb')).sub.ritmo >= 90, 'hats densos no se castigan');
r = baja('techno', { drums: ['1000000010001000', ...P('techno').drums.slice(1)] }, 'ritmo'); si(r.consejos.some(c => /Falta el paso 5/.test(c.texto)), 'kick a negras');

// Aplicar sugerencias siempre sube y termina arriba, desde cualquier estado
const az = (() => { let s = 7; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; })(), R = m => Math.floor(az() * m);
let minFin = 100, maxPasos = 0; const textos = new Set();
for (let k = 0; k < 160; k++) {
  const g = Object.keys(T.GENEROS)[k % 6];
  let e = { ...P(g), key: R(12), scale: Object.keys(T.ESCALAS)[R(8)], ext: Object.keys(T.EXTENSIONES)[R(5)], inv: R(3), bpm: 60 + R(130), bars: [1, 2, 4][R(3)],
    steps: Array.from({ length: 16 }, () => R(7)), melody: Array.from({ length: 16 }, () => R(8) - 1), drums: Array.from({ length: 4 }, () => Array.from({ length: 16 }, () => R(2)).join('')) };
  if (k % 5 === 0) { e.steps = Array(16).fill(R(7)); e.melody = Array(16).fill(-1); e.drums = Array(4).fill('0'.repeat(16)); }
  let a = C.analizar(e), pasos = 0;
  for (;;) {
    si(a.total >= 0 && a.total <= 100 && a.consejos.length <= 4);
    a.consejos.forEach(c => { textos.add(c.texto); si(!/undefined|NaN/.test(c.texto), c.texto); });
    const s = C.sugerir(e, undefined); if (!s) break;
    si(!/undefined|NaN/.test(s.texto + s.porque + s.corto), JSON.stringify(s)); textos.add(s.texto + ' ' + s.porque);
    const antes = a.exacto; e = { ...e, ...s.cambio }; a = C.analizar(e); si(a.exacto > antes); pasos++; si(pasos < 200);
  }
  minFin = Math.min(minFin, a.total); maxPasos = Math.max(maxPasos, pasos);
}
// La frase por dentro: casos que se saben de memoria
{
  const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); }, ex = g => Array.from({ length: 16 }, (_, i) => g[Math.floor(i * g.length / 16)]), E = (key, scale, g, x) => ({ ...P('clasica'), key, scale, steps: ex(g), ...x });
  const cad = (k, s, g) => (C.cadencia(E(k, s, g)) || {}).nombre;
  ok([cad(0, 'mayor', [0, 3, 4, 0]), cad(0, 'mayor', [3, 0, 3, 0]), cad(0, 'mayor', [0, 3, 4, 5]), cad(2, 'menor', [0, 3, 4, 0]), cad(2, 'armonica', [0, 3, 4, 0]), cad(4, 'frigia', [0, 1, 0, 1]), cad(2, 'armonica', [0, 5, 6, 0])], ['auténtica', 'plagal', 'rota', 'modal', 'auténtica', 'frigia', 'auténtica con vii°']);
  // Do, Fa, Sol, Do: de Do a Fa se queda Do; de Sol a Do se queda Sol, y Si resuelve en Do
  const v = C.conduccion(E(0, 'mayor', [0, 3, 4, 0])).cambios; ok(v.map(x => [...new Set(x.quedan.map(q => q.nomA))]), [['Do'], [], ['Sol']]); ok(v[2].sensible, true); ok(v[2].voces.filter(q => q.nomDe === 'Si').map(q => [q.nomA, q.semis]), [['Do', 1]]); ok(v.map(x => x.paralelas.length), [0, 0, 0]);
  // Fa menor se escribe con bemoles
  si(C.conduccion(E(5, 'menor', [0, 3, 5, 6])).cambios.every(x => x.voces.every(q => !/♯/.test(q.nomDe + q.nomA))), 'bemoles en Fa menor');
  const t = C.tension(E(0, 'mayor', [0, 3, 4, 0], { melody: Array(16).fill(-1) })).pasos; si(t[8] > t[4] && t[4] > t[0] && t[0] === t[15], 'V aprieta más que IV, y IV más que I'); si(C.tension(E(2, 'armonica', [0, 4])).pasos[8] > C.tension(E(2, 'menor', [0, 4])).pasos[8], 'con sensible aprieta más'); ok(C.tension(E(0, 'mayor', [0, 3, 4, 0], { bars: 4 })).compases.length, 4); ok(C.tension(E(0, 'mayor', [0, 3, 4, 0])).pico.d, 4);
  const m = x => { const r = C.motivo({ ...P('techno'), melody: x }); return [r.tipo, r.a, r.b, r.L, r.k ?? null]; }, _ = -1;
  ok(m([0, 1, 2, _, _, _, _, _, 1, 2, 3, _, _, _, _, _]).filter((x, i) => i !== 3), ['secuencia', 0, 8, 1]); ok(m([4, 3, 2, _, _, _, _, _, 2, 3, 4, _, _, _, _, _]).filter((x, i) => i < 3), ['espejo', 0, 8]);
  ok(m([0, 2, 4, _, 3, _, _, _, 0, 2, 4, _, 1, _, 0, _]).slice(0, 3), ['respuesta', 0, 8]); ok(m([0, _, 2, _, 4, _, 3, _, 0, _, 2, _, 4, _, 3, _]).slice(0, 4), ['repite', 0, 8, 8]); ok(m([0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, 4])[0], null);
  // Los textos salen completos para cualquier frase, y opciones de una parte sin melodía no la reclaman
  for (let k = 0; k < 400; k++) { const g = Object.keys(T.GENEROS)[k % 8], e = { ...P(g), key: R(12), scale: Object.keys(T.ESCALAS)[R(8)], ext: Object.keys(T.EXTENSIONES)[R(5)], inv: R(3), bars: [1, 2, 4][R(3)], steps: k % 7 ? Array.from({ length: 16 }, () => R(7)) : Array(16).fill(R(7)), melody: Array.from({ length: 16 }, () => (R(3) ? R(8) - 1 : -1)) }, f = C.frase(e, R(16)); for (const x of ['tension', 'voces', 'motivo']) si(f[x] && !/undefined|NaN|null/.test(f[x]), g + ' ' + f[x]); si(f.ten.pasos.every(x => x >= 0 && x <= 100) && f.ten.compases.length === e.bars); }
  const s = C.analizar({ ...P('techno'), melody: Array(16).fill(-1) }, { sin: ['melodia'] }); ok([s.sub.melodia, s.area.melodia], [null, null]); si(s.total > 90 && !s.consejos.some(c => /melod/i.test(c.texto)), 'no pide melodía'); ok(C.sugerir({ ...P('techno'), melody: Array(16).fill(-1) }, 'melodia', { sin: ['melodia'] }), null);
}
console.log(`coach: ${n} comprobaciones bien. Siguiendo sugerencias: mínimo final ${minFin}, máximo ${maxPasos} pasos`);
let t = performance.now(); for (let i = 0; i < 60; i++) { const e = P(Object.keys(T.GENEROS)[i % 6]); C.analizar(e); C.sugerir(e); } console.log('ms por análisis + sugerencia:', ((performance.now() - t) / 60).toFixed(1));
const m = [...textos]; console.log('textos distintos:', m.length, 'más largo:', Math.max(...m.map(x => x.length))); for (let i = 0; i < 40; i++) console.log(' ', m[Math.floor(i * m.length / 40)]);
