const O = require('../src/oled.js'), M = require('../src/fire-midi.js'), assert = require('assert'), fs = require('fs');
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
// Decodificador independiente: del SysEx de vuelta a la imagen
function decodificar(b) {
  const fb = new Uint8Array(8192), d = b.slice(11, -1);
  for (let bloque = 0; bloque * 7 < 1024; bloque++) for (let f = 0; f < 8; f++) for (let c = 0; c < 7; c++) {
    const X = bloque * 7 + c; if (X >= 1024) continue;
    const r = M.MAPA[f][c]; if (d[bloque * 8 + (r / 7 | 0)] >> r % 7 & 1) fb[((X >> 7) * 8 + f) * 128 + (X & 127)] = 1;
  }
  return fb;
}
ok(new Set(M.MAPA.flat()).size, 56, 'el mapa usa cada bit una vez');
const vacio = M.sysexOled(new Uint8Array(8192));
ok([...vacio.slice(0, 11)], [0xf0, 0x47, 0x7f, 0x43, 0x0e, 0x09, 0x17, 0, 7, 0, 0x7f]); ok(vacio.length, 1183); ok(vacio[1182], 0xf7);
for (let k = 0; k < 200; k++) { const fb = new Uint8Array(8192).map(() => Math.random() < .3 ? 1 : 0), s = M.sysexOled(fb); assert(s.slice(1, -1).every(x => x < 128)); ok(decodificar(s), fb); }
for (const [x, y] of [[0, 0], [127, 0], [0, 63], [127, 63], [64, 31]]) { const fb = new Uint8Array(8192); fb[y * 128 + x] = 1; ok(decodificar(M.sysexOled(fb)), fb); }
// Ejemplo de SEGGER: fila 2, columna 3, azul completo
ok([...M.sysexPads([[0x23, 0, 0, 0x7f]])], [0xf0, 0x47, 0x7f, 0x43, 0x65, 0, 4, 0x23, 0, 0, 0x7f, 0xf7]);
ok([...M.sysexPads(Array.from({ length: 64 }, (_, i) => [i, 1, 2, 3])).slice(4, 7)], [0x65, 2, 0]);
ok(Object.keys(M.BOTON).length, 20, 'los 20 botones');
// Entradas
const log = []; const f = new M.Fire({ alPad: (...a) => log.push(['pad', ...a]), alBoton: (...a) => log.push(['boton', ...a]), alPerilla: (...a) => log.push(['perilla', ...a]), alSelect: d => log.push(['select', d]) });
[[0x90, 0x36, 90], [0x80, 0x36, 0], [0x90, 0x75, 20], [0x90, 0x33, 127], [0x80, 0x33, 0], [0x90, 0x19, 127], [0xb0, 0x10, 1], [0xb0, 0x13, 0x7e], [0xb0, 0x76, 0x7f], [0xb0, 0x76, 1]].forEach(m => f.recibir(m));
ok(log, [['pad', 0, true, 90], ['pad', 0, false, 0], ['pad', 63, true, 20], ['boton', 'play', true], ['boton', 'play', false], ['boton', 'select', true], ['perilla', 0, 1], ['perilla', 3, -2], ['select', -1], ['select', 1]]);
// Todas las letras que la app escribe existen en la fuente
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789áéíóúñÉ♭♯°ø+-/%.,:→ª()') { n++; assert(O.F[c], 'falta ' + c); }
console.log(`fire: ${n} comprobaciones bien`);
// Muestra para ver la fuente
const p = new O.Pantalla(); p.texto('Fa♯ menor armónica', 0, 0); p.texto('140', 128, 0, 1, 1); p.rect(0, 9, 128, 1); p.texto('vii°', 0, 13, 3); p.texto('Si♭maj7', 0, 38, 2); p.texto('96', 128, 13, 3, 1); p.texto('Melodía ñ É ø', 60, 56);
let s = `P5 128 64 255\n`; fs.writeFileSync(require('path').join(require('./entorno.js').carpeta('oled'), 'oled.pgm'), Buffer.concat([Buffer.from(s), Buffer.from(p.fb.map(v => v * 255))]));
