const T = require('../src/teoria.js');
const assert = require('assert');
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
const nombres = (k, s) => T.deletrear(k, s).map(x => x.nombre).join(' ');
const acordes = (k, s, e = 'triada') => [0,1,2,3,4,5,6].map(d => T.acorde(k, s, d, e).nombre).join(' ');
const romanos = (k, s) => [0,1,2,3,4,5,6].map(d => T.acorde(k, s, d, 'triada').romano).join(' ');

// Escalas contra referencias de libro
ok(nombres(2, 'menor'), 'Re Mi Fa Sol La Si♭ Do');
ok(nombres(5, 'menor'), 'Fa Sol La♭ Si♭ Do Re♭ Mi♭');
ok(nombres(5, 'mayor'), 'Fa Sol La Si♭ Do Re Mi');
ok(nombres(6, 'armonica'), 'Fa♯ Sol♯ La Si Do♯ Re Mi♯');
ok(nombres(7, 'menor'), 'Sol La Si♭ Do Re Mi♭ Fa');
ok(nombres(2, 'armonica'), 'Re Mi Fa Sol La Si♭ Do♯');
ok(nombres(8, 'menor'), 'Sol♯ La♯ Si Do♯ Re♯ Mi Fa♯');
ok(nombres(8, 'armonica'), 'Sol♯ La♯ Si Do♯ Re♯ Mi Fa♯♯');
ok(nombres(8, 'mayor'), 'La♭ Si♭ Do Re♭ Mi♭ Fa Sol');
ok(nombres(1, 'mayor'), 'Re♭ Mi♭ Fa Sol♭ La♭ Si♭ Do');
ok(nombres(1, 'menor'), 'Do♯ Re♯ Mi Fa♯ Sol♯ La Si');
ok(nombres(6, 'mayor'), 'Fa♯ Sol♯ La♯ Si Do♯ Re♯ Mi♯');
ok(nombres(6, 'lidia'), 'Sol♭ La♭ Si♭ Do Re♭ Mi♭ Fa');
ok(nombres(3, 'frigia'), 'Re♯ Mi Fa♯ Sol♯ La♯ Si Do♯');
ok(nombres(3, 'menor'), 'Mi♭ Fa Sol♭ La♭ Si♭ Do♭ Re♭');
ok(nombres(10, 'menor'), 'Si♭ Do Re♭ Mi♭ Fa Sol♭ La♭');
ok(nombres(4, 'lidia'), 'Mi Fa♯ Sol♯ La♯ Si Do♯ Re♯');
ok(nombres(0, 'frigia'), 'Do Re♭ Mi♭ Fa Sol La♭ Si♭');

// Las 96 combinaciones: siete letras distintas, alturas correctas, a lo más doble alteración
for (let k = 0; k < 12; k++) for (const s in T.ESCALAS) {
  const e = T.deletrear(k, s);
  ok(new Set(e.map(x => x.nombre.replace(/[♯♭]/g, ''))).size, 7, `${k} ${s}`);
  ok(e.map(x => x.pc), T.ESCALAS[s].int.map(i => (i + k) % 12));
  assert(e.every(x => Math.abs(x.alt) <= 2), nombres(k, s)); n++;
}

// Acordes
ok(acordes(2, 'menor'), 'Rem Mi° Fa Solm Lam Si♭ Do');
ok(romanos(2, 'menor'), 'i ii° III iv v VI VII');
ok(acordes(2, 'armonica'), 'Rem Mi° Fa+ Solm La Si♭ Do♯°');
ok(romanos(2, 'armonica'), 'i ii° III+ iv V VI vii°');
ok(acordes(5, 'mayor', 'septima'), 'Famaj7 Solm7 Lam7 Si♭maj7 Do7 Rem7 Miø7');
ok(acordes(5, 'mayor', 'novena'), 'Famaj9 Solm9 Lam7♭9 Si♭maj9 Do9 Rem9 Miø7♭9');
ok(acordes(5, 'mayor', 'add9'), 'Fa add9 Solm add9 Lam add♭9 Si♭ add9 Do add9 Rem add9 Mi° add♭9');
ok(acordes(5, 'mayor', 'sus4'), 'Fasus4 Solsus4 Lasus4 Si♭sus♯4 Dosus4 Resus4 Misus4♭5');
ok(acordes(9, 'armonica', 'septima'), 'Lam maj7 Siø7 Domaj7♯5 Rem7 Mi7 Famaj7 Sol♯°7');
ok(acordes(9, 'armonica', 'novena'), 'Lam maj9 Siø7♭9 Domaj9♯5 Rem9 Mi7♭9 Famaj7♯9 Sol♯°7♭9');
ok(acordes(0, 'melodica', 'septima'), 'Dom maj7 Rem7 Mi♭maj7♯5 Fa7 Sol7 Laø7 Siø7');
ok(T.acorde(2, 'menor', 0, 'triada', 1).nombre, 'Rem/Fa');
ok(T.acorde(2, 'menor', 5, 'triada').notas.join(' '), 'Si♭ Re Fa');
for (let k = 0; k < 12; k++) for (const s in T.ESCALAS) for (const e in T.EXTENSIONES) for (let d = 0; d < 7; d++) for (let i = 0; i < 3; i++) {
  const a = T.acorde(k, s, d, e, i);
  assert(!/undefined|NaN/.test(a.nombre), [k, s, d, e, a.nombre].join()); n++;
}

// Progresiones y patrones del handoff
ok(T.expandir('epica'), [0,0,0,0,5,5,5,5,2,2,2,2,6,6,6,6]);
ok(T.expandir('canon'), [0,0,4,4,5,5,2,2,3,3,0,0,3,3,4,4]);
for (const g in T.GENEROS) { const p = T.preset(g); ok(p.melody.length, 16); ok(p.drums.map(x => x.length), [16,16,16,16]); }

// Frase de 1, 2 y 4 compases: acordes y melodía avanzan juntos
for (const bars of [1, 2, 4]) { const e = { ...T.preset('techno'), bars };
  ok(T.largo(e), 16 * bars); ok(T.pasoFrase(e, 0), 0); ok(T.pasoFrase(e, bars), 1); ok(T.pasoFrase(e, 16 * bars - 1), 15); ok(T.pasoFrase(e, 16 * bars), 0);
  ok(T.pasosHastaCambio(e, 0), 4 * bars); ok(T.pasosHastaCambio(e, 4 * bars - 1), 1); }
ok(T.pasosHastaCambio({ ...T.preset('techno'), steps: Array(16).fill(0) }, 5), 32);

// Voces: contienen el acorde, el bajo marca la inversión, sin quintas ni octavas paralelas en Clásica
let paralelas = 0, cambios = 0;
for (const g in T.GENEROS) for (let k = 0; k < 12; k++) for (const pr in T.PROGRESIONES) for (let inv = 0; inv < 3; inv++) for (const e in T.EXTENSIONES) {
  const est = { ...T.preset(g), key: k, prog: pr, steps: T.expandir(pr), inv, ext: e };
  const v = T.voces(est);
  v.forEach((x, i) => {
    const a = T.acordeDe(est, est.steps[i]);
    assert.strictEqual(T.mod(x.bajo, 12), T.deletrear(k, est.scale)[a.bajo].pc);
    const suena = new Set([x.bajo, ...x.notas].map(m => T.mod(m, 12)));
    assert(a.pcs.every(p => suena.has(p)), `${g} ${k} ${pr} ${e} inv${inv}: falta nota en ${a.nombre}`);
    assert(x.notas.every((m, j) => !j || m > x.notas[j - 1]) && x.notas[0] > x.bajo);
    n += 3;
    const p = v[(i + 15) % 16];
    if (g === 'clasica' && e === 'triada' && inv === 0 && est.steps[(i + 15) % 16] !== est.steps[i]) {
      cambios++;
      const A = [p.bajo, ...p.notas], B = [x.bajo, ...x.notas];
      for (let a1 = 0; a1 < 4; a1++) for (let b1 = a1 + 1; b1 < 4; b1++) {
        const ia = T.mod(A[b1] - A[a1], 12), ib = T.mod(B[b1] - B[a1], 12);
        if (ia === ib && (ia === 0 || ia === 7) && A[a1] !== B[a1]) paralelas++;
      }
    }
  });
}
console.log(`teoría: ${n} comprobaciones bien. Clásica: ${paralelas} paralelas en ${cambios} cambios de acorde`);
const ej = T.preset('clasica'); console.log('Cadencia en Re menor armónica:', [0,4,8,12].map(i => { const v = T.voces(ej)[i]; return `${T.acordeDe(ej, ej.steps[i]).nombre} [${v.bajo} | ${v.notas}]`; }).join('  '));
