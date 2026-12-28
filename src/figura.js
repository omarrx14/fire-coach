/* ───────────────────────────────────────────────────────────
   FIGURA: lo que el coach ve, dibujado. La frase por dentro (tensión,
   voces y melodía sobre los mismos 16 pasos) y la canción de lado a lado.
   Solo arma HTML; app.js decide cuándo pintarlo.
   ─────────────────────────────────────────────────────────── */
const Figura = ((T, Coach, Cancion, Temas) => {
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), pct = x => +(x * 100).toFixed(2) + '%';
  const tinta = c => `--c:${c};--f:${Temas.tintaPara(c)}`;

  // Los acordes de la frase, cada uno tan ancho como dura
  const acordes = (est, tema) => T.tramos(est.steps).map(t => { const a = T.acordeDe(est, t.d); return `<button type="button" data-ini="${t.ini}" style="grid-column:${t.ini + 1}/${t.fin + 2};${tinta(tema.grados[t.d])}" aria-label="Oír ${esc(a.nombre)}, grado ${a.romano}"><b>${a.romano}</b><span>${esc(a.nombre)}</span></button>`; }).join('');

  // Una columna por paso, el promedio de cada compás y el punto más alto
  function tension(est, tema, F) {
    const { pasos, compases, pico } = F.ten, n = compases.length, alto = Math.max(...pasos.slice(pico.ini, pico.fin + 1)), en = pasos.indexOf(alto, pico.ini);
    return pasos.map((v, i) => `<i style="--v:${pct(v / 100)};--c:${tema.grados[est.steps[i]]}"></i>`).join('')
      + (n > 1 ? compases.map((v, k) => `<u style="left:${pct(k / n)};width:${pct(1 / n)};bottom:${pct(v / 100)}"><b>${Math.round(v)}</b></u>`).join('') : '') + `<em style="left:${pct((en + .5) / 16)};bottom:${pct(alto / 100)}">${Math.round(alto)}</em>`;
  }

  /* Las voces como un piano roll de la escala: una nota que se queda es un solo bloque largo; la que se mueve
     empieza otro bloque, con la flecha de para dónde va. El bajo va aparte. */
  function voces(est, F) {
    const tr = T.tramos(est.steps), V = T.voces(est), e = T.deletrear(est.key, est.scale), nota = m => e.findIndex(x => x.pc === T.mod(m, 12)), dia = m => Math.floor((m - e[0].pc) / 12) * 7 + nota(m);
    const linea = de => { const r = []; tr.forEach(t => { const m = de(V[t.ini]), u = r[r.length - 1]; if (u && u.m === m) { u.fin = t.fin; u.n++; } else r.push({ m, ini: t.ini, fin: t.fin, n: 1, va: u ? Math.sign(m - u.m) : 0 }); }); return r; };
    const arriba = V[0].notas.map((_, k) => linea(v => v.notas[k])), todas = arriba.flat().map(b => dia(b.m)), alto = Math.max(...todas), bajo = Math.min(...todas);
    // La sensible que resuelve en la tónica, marcada en las dos notas
    const sens = new Set(); F.voz.cambios.forEach(c => { if (c.sensible) for (const v of c.voces) if (nota(v.de) === 6 && v.semis === 1) { sens.add(`${c.de.fin} ${v.de}`); sens.add(`${c.a.ini} ${v.a}`); } });
    const bloque = (b, fila) => `<i class="${b.n > 1 ? 'queda' : ''}${sens.has(`${b.fin} ${b.m}`) || sens.has(`${b.ini} ${b.m}`) ? ' sens' : ''}" style="grid-column:${b.ini + 1}/${b.fin + 2};grid-row:${fila}">${b.va ? `<s>${b.va > 0 ? '↑' : '↓'}</s>` : ''}${e[nota(b.m)].nombre}</i>`;
    const avisos = est.genre === 'clasica' ? F.voz.cambios.filter(c => c.paralelas.length && c.a.ini > c.de.fin).map(c => `<em style="grid-column:${c.a.ini + 1}/span 3;grid-row:1">${c.paralelas.includes('quintas') ? '5ªs' : '8ªs'} paralelas</em>`).join('') : '';
    return { filas: alto - bajo + 1, manos: arriba.flat().map(b => bloque(b, alto - dia(b.m) + 1)).join('') + avisos, bajo: linea(v => v.bajo).map((b, k) => bloque(b, 1).replace(/>(?=[^<>]+<\/i>$)/, k ? '>' : '>Bajo ')).join('') };
  }

  const INTERVALO = ['', 'una 2ª', 'una 3ª', 'una 4ª', 'una 5ª', 'una 6ª', 'una 7ª'];
  const vuelve = m => ({ repite: 'Igual', respuesta: 'Con otro final', secuencia: `${INTERVALO[Math.abs(m.k || 0)]} ${m.k > 0 ? 'arriba' : 'abajo'}`.replace(/^u/, 'U'), espejo: 'De cabeza', contorno: 'Misma forma', ritmo: 'Mismo ritmo' }[m.tipo]);
  function melodia(est, tema, F) {
    const m = F.mot, en = i => m.tipo && ((i >= m.a && i < m.a + m.L) || (i >= m.b && i < m.b + m.L)), nom = T.deletrear(est.key, est.scale);
    const llave = (ini, t) => `<u style="grid-column:${ini + 1}/${ini + m.L + 1}">${t}</u>`;
    return (m.tipo ? llave(m.a, 'La idea') + llave(m.b, vuelve(m)) : '') + est.melody.map((g, i) => (g < 0 ? '' : `<i class="${en(i) || !m.tipo ? '' : 'suelta'}${Coach.encuentro(est, i, g).choque ? ' choca' : ''}" style="grid-column:${i + 1};grid-row:${8 - g};${tinta(tema.grados[g])}">${nom[g].nombre}</i>`)).join('');
  }

  /* ── La canción de lado a lado: cada bloque es una parte; su altura es la energía y sus franjas, las capas que suenan ── */
  function cielo(est, can, color, cursor) {
    const E = {}; let n = 0;
    return Cancion.grupos(can.orden).map(x => {
      const s = can.secc[x.rol], e = E[x.rol] || (E[x.rol] = Cancion.energia(Cancion.completa(est, s))), c = color[x.rol], nom = Cancion.nombre(est.genre, x.rol), cc = x.n * Cancion.UNIDAD, ini = n; n += x.n;
      return `<button type="button" data-i="${ini}" class="${x.rol === can.rol ? 'elegida' : ''}${cursor >= ini && cursor < ini + x.n ? ' aqui' : ''}" style="grid-column:span ${x.n};--e:${pct(Math.max(.1, e / 100))};${tinta(c)}" aria-label="${nom}, compás ${ini * Cancion.UNIDAD + 1}, dura ${cc}, energía ${e}"><span class="torre">${s.capas.map((v, i) => (v ? `<i title="${T.nombreCapas(est.genre)[i]}"></i>` : '')).reverse().join('')}</span><b>${Cancion.corto(est.genre, x.rol)}</b><small>${cc}</small></button>`;
    }).join('');
  }
  // Versión de bolsillo para la tarjeta de un preset
  const mini = (est, can, color) => { const E = {}; return can.orden.map(r => `<i style="height:${pct(Math.max(.15, (E[r] ??= Cancion.energia(Cancion.completa(est, can.secc[r]))) / 100))};background:${color[r]}"></i>`).join(''); };

  return { acordes, tension, voces, melodia, cielo, mini };
})(typeof Teoria !== 'undefined' ? Teoria : require('./teoria.js'), typeof Coach !== 'undefined' ? Coach : require('./coach.js'), typeof Cancion !== 'undefined' ? Cancion : require('./cancion.js'), typeof Temas !== 'undefined' ? Temas : require('./temas.js'));
if (typeof module !== 'undefined') module.exports = Figura;
