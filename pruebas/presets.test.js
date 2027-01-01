const T = require('../src/teoria.js'), B = require('../src/presets.js'), assert = require('assert');
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
const mk = (g, lugar, x = {}) => B.sanear({ id: 'a' + lugar, lugar, musica: T.preset(g), mod: 10 + lugar, ...x });
// Nombres
ok(mk('techno', 0).nombre, 'Techno en Re menor'); ok(B.nombreAuto(T.preset('techno'), [mk('techno', 0)]), 'Techno en Re menor 2'); ok(B.etiqueta(mk('trap', 0)), 'Fa♯m'); ok(B.etiqueta(mk('lofi', 0)), 'Fa'); ok(B.etiqueta(mk('lofi', 0, { nombre: 'Amanecer en el mar' })), 'Amane.'); ok(B.etiqueta(mk('lofi', 0, { nombre: 'Luna 2' })), 'Luna 2'); ok(B.unico('Luna', [{ nombre: 'Luna' }]), 'Luna 2'); ok(B.unico('Luna 2', [{ nombre: 'Luna' }, { nombre: 'Luna 2' }]), 'Luna 3');
// Datos rotos
ok(B.sanear(null), null); ok(B.sanear({ musica: { genre: 'polka' } }), null); const r = B.sanear({ id: '<x>', lugar: 99, nombre: '  a\n b  ', musica: { genre: 'house', bpm: 9999, steps: [1], macros: [5, -1, 'x', .2] }, tema: '__proto__', mezcla: 'no', puntaje: 400 });
ok([r.lugar, r.nombre, r.musica.bpm, r.musica.steps.length, r.musica.macros, r.tema, r.puntaje], [-1, 'a b', 124, 16, [1, 0, 0, .2], 'auto', 100]); assert(/^s\w+$/.test(r.id));
// Ida y vuelta por archivo
const temas = [B.sanearTema({ id: 'p1', nombre: 'Mío', campo: '#112233', casco: '#000000', acento: '#ff0000' })], l = [mk('techno', 0), mk('acid', 5, { nombre: 'Ácido ñ', tema: 'p1', temaPropio: temas[0] })], v = B.desempacar(B.empacar(l, temas)); ok(v.presets, l); ok(v.temas, temas);
for (const m of ['no json', '{}', '[]', '{"app":"otra","presets":[]}']) { n++; assert.throws(() => B.desempacar(m), /Akai Fire Composer/); }
// Fusionar y acomodar
let f = B.fusionar(l, [l[0], { ...l[1], mod: 99, lugar: 40, nombre: 'Nuevo' }, mk('dnb', 0, { id: 'z', mod: 1 }), mk('dnb', 1, { id: 'y' })]); ok([[...f.cambiaron].sort(), f.fuera], [['a5', 'y', 'z'], 0]); ok(f.lista.map(p => [p.id, p.lugar, p.nombre]), [['a0', 0, 'Techno en Re menor'], ['y', 1, 'Drum & Bass en Sol menor'], ['z', 2, 'Drum & Bass en Sol menor'], ['a5', 5, 'Nuevo']]);
let a = B.acomodar([mk('dnb', 0, { id: 'z', mod: 99 }), ...l]); ok(a.map(p => [p.id, p.lugar]), [['a0', 0], ['z', 1], ['a5', 5]]);
const lleno = Array.from({ length: 64 }, (_, i) => mk('techno', i)); ok(B.libre(lleno), -1); ok(B.libre(lleno.slice(1)), 0); ok(B.acomodar([...lleno, mk('acid', 3, { id: 'extra', mod: 999 })]).length, 64);
// Importar una copia vieja con la biblioteca llena no saca nada de lo mío
f = B.fusionar(lleno.slice(0, 63), [mk('acid', 3, { id: 'v1', mod: 1 }), mk('acid', 4, { id: 'v2', mod: 1 })]); ok([f.lista.length, f.fuera, lleno.slice(0, 63).every(p => f.lista.find(x => x.id === p.id).lugar === p.lugar), f.lista[63].id], [64, 1, true, 'v1']);
// Cuenta: qué sube, qué baja y qué se borra
const M = o => new Map(Object.entries(o).map(([k, mod]) => [k, { mod }]));
ok(B.comparar(M({ a: 1, b: 5, c: 2, d: 1 }), M({ b: 3, c: 9, e: 1, f: 1 }), new Set(['d']), new Set(['f'])), { subir: ['a', 'b'], bajar: ['c', 'e'], quitarAqui: ['d'], quitarAlla: ['f'] });
ok(B.comparar(M({ a: 1 }), M({ a: 1 }), new Set(['a']), new Set()), { subir: [], bajar: [], quitarAqui: [], quitarAlla: [] });
console.log(`presets: ${n} comprobaciones bien`);
