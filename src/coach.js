/* ───────────────────────────────────────────────────────────
   COACH: 7 medidores (pesos del handoff), consejos y sugerencia, y la
   frase por dentro: tensión, conducción de voces, cadencia y motivo.
   Califica estructura, no gusto, y no castiga lo que el género pide.
   ─────────────────────────────────────────────────────────── */
const Coach = ((T) => {
  const PESOS = { coherencia: 16, movimiento: 10, resolucion: 14, melodia: 24, ritmo: 22, color: 6, identidad: 8 };
  const NOMBRES = {
    coherencia: 'Coherencia', movimiento: 'Movimiento', resolucion: 'Resolución',
    melodia: 'Melodía', ritmo: 'Ritmo', color: 'Color', identidad: 'Identidad',
  };
  const AREAS = { armonia: ['coherencia', 'movimiento', 'resolucion'], melodia: ['melodia'], ritmo: ['ritmo'], genero: ['color', 'identidad'] };
  const NOMBRE_AREA = { armonia: 'Armonía', melodia: 'Melodía', ritmo: 'Ritmo', genero: 'Género' };

  /* Lo típico de cada género. Los rangos de "golpes" van en el orden de las 4 filas. */
  const GENERO = {
    techno:  { golpes: [[4, 6], [1, 3], [3, 10], [2, 7]], notas: [5, 11], negras: true,
      escala: { menor: 100, frigia: 95, dorica: 88, armonica: 76, melodica: 60, mixolidia: 50, lidia: 45, mayor: 42 },
      color: { triada: 95, septima: 88, novena: 70, add9: 82, sus4: 92 } },
    // Acid vive sobre un acorde: ahí la tensión la lleva la línea, no los cambios
    acid:    { golpes: [[4, 5], [1, 3], [3, 12], [2, 8]], notas: [8, 15], negras: true, estatico: true,
      escala: { menor: 100, frigia: 100, dorica: 90, mixolidia: 82, armonica: 74, melodica: 62, mayor: 55, lidia: 50 },
      color: { triada: 97, septima: 96, novena: 72, add9: 80, sus4: 90 } },
    house:   { golpes: [[4, 5], [2, 3], [3, 9], [2, 7]], notas: [5, 11], negras: true,
      escala: { menor: 100, dorica: 96, mixolidia: 82, mayor: 80, melodica: 66, armonica: 64, lidia: 64, frigia: 58 },
      color: { triada: 80, septima: 100, novena: 96, add9: 88, sus4: 82 } },
    lofi:    { golpes: [[2, 5], [2, 4], [5, 11], [0, 4]], notas: [5, 11],
      escala: { mayor: 100, dorica: 96, lidia: 92, menor: 90, mixolidia: 86, melodica: 82, armonica: 66, frigia: 52 },
      color: { triada: 54, septima: 90, novena: 100, add9: 90, sus4: 70 } },
    invernadero: { golpes: [[1, 4], [0, 4], [4, 16], [1, 8]], notas: [7, 14], sinCaja: true,
      escala: { mayor: 100, lidia: 100, mixolidia: 86, dorica: 78, melodica: 70, menor: 66, armonica: 58, frigia: 42 },
      color: { triada: 88, septima: 100, novena: 95, add9: 98, sus4: 84 } },
    trap:    { golpes: [[2, 5], [1, 3], [8, 16], [0, 5]], notas: [5, 11], medio: true,
      escala: { armonica: 100, menor: 98, frigia: 95, dorica: 70, melodica: 68, mayor: 45, mixolidia: 45, lidia: 42 },
      color: { triada: 100, septima: 82, novena: 64, add9: 76, sus4: 74 } },
    dnb:     { golpes: [[2, 4], [2, 4], [8, 16], [0, 6]], notas: [5, 11],
      escala: { menor: 100, dorica: 94, frigia: 88, armonica: 80, melodica: 72, mayor: 68, lidia: 68, mixolidia: 66 },
      color: { triada: 80, septima: 98, novena: 96, add9: 90, sus4: 82 } },
    clasica: { golpes: [[1, 4], [0, 4], [6, 16], [0, 6]], notas: [6, 13], sinCaja: true,
      escala: { mayor: 100, armonica: 100, melodica: 92, menor: 88, dorica: 58, mixolidia: 54, lidia: 54, frigia: 54 },
      color: { triada: 100, septima: 72, novena: 35, add9: 38, sus4: 62 } },
  };

  const tope = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
  const F = T.FUNCION;
  // Lo que el handoff no definía (plagal, tónica→tónica, etc.) está marcado con *
  const TRANS = { SD: 100, DT: 100, TD: 95, TS: 90, ST: 82 /* * */, TT: 78 /* * */, SS: 75 /* * */, DD: 70 /* * */, DS: 35 };
  const transicion = (a, b) => (F[a] === 'D' && b === 5 ? 88 : TRANS[F[a] + F[b]]);

  const tramosDe = T.tramos;

  /* ── Tensión: cuánto pide resolver cada paso, de 0 a 100 ──
     Sale de la función del acorde (tónica descansa, dominante con sensible
     aprieta), de sus propias disonancias, de la inversión y de la melodía. */
  const conSensible = est => T.ESCALAS[est.scale].int[6] === 11;
  const cacheTension = new Map();
  function tensionAcorde(est, d) {
    const id = [est.key, est.scale, est.ext, est.inv, d].join(); if (cacheTension.has(id)) return cacheTension.get(id);
    const int = T.ESCALAS[est.scale].int, a = T.acordeDe(est, d); let base = [8, 54, 30, 46, 60, 26, 62][d], dis = 0;
    if (d === 4 && !T.acorde(est.key, est.scale, 4, 'triada').menor) base = 80;     // V mayor: trae la sensible
    if (d === 6 && conSensible(est)) base = 84;                                     // vii°: sensible y tritono
    if (d === 1 && int[1] === 1) base = 68;                                         // ♭II frigio: cae a la tónica por medio tono
    a.pcs.forEach((x, i) => a.pcs.slice(i + 1).forEach(y => { const k = T.mod(x - y, 12), ic = Math.min(k, 12 - k); dis += [0, 7, 2, 0, 0, 0, 6][ic]; }));
    const r = base + Math.min(10, dis * .5) + [0, 3, 8][est.inv]; cacheTension.set(id, r); return r;
  }
  const META_TENSION = { techno: 34, house: 34, dnb: 34, lofi: 34, invernadero: 36, trap: 40, clasica: 45 };
  function tension(est) {
    const m = est.melody, tr = tramosDe(est.steps), quieta = GENERO[est.genre].estatico && tr.length === 1; let mel = 0;
    const pasos = est.steps.map((d, i) => {
      const g = m[i];
      if (quieta) mel = g < 0 ? mel * .55 : [0, 34, 14, 26, 12, 30, 40][g] + (g === 1 && T.ESCALAS[est.scale].int[1] === 1 ? 14 : 0);
      else if (g < 0) mel *= .5;
      else { const e = encuentro(est, i, g); mel = (e.dentro ? 0 : (i % 4 ? 5 : 12) + (e.choque ? 5 : 0)) + g * .7; }
      return tope(tensionAcorde(est, d) + mel);
    });
    const porCompas = 16 / est.bars, media = (a, b) => pasos.slice(a, b).reduce((x, y) => x + y, 0) / (b - a);
    const compases = Array.from({ length: est.bars }, (_, k) => media(k * porCompas, (k + 1) * porCompas));
    if (quieta) {
      const alto = Math.max(...pasos), bajo = Math.min(...pasos), p = pasos.indexOf(alto);
      return { pasos, compases, quieta: true, alto, bajo, pico: { ini: p, fin: p, d: est.steps[0] }, curva: tope((alto - bajo) / 34 * 100) };
    }
    const v = tr.map(t => ({ ...t, v: media(t.ini, t.fin + 1) })), alto = Math.max(...v.map(x => x.v)), bajo = Math.min(...v.map(x => x.v));
    // Si dos acordes empatan arriba, el pico es el que va antes de descansar más
    const baja = k => v[k].v - v[(k + 1) % v.length].v, k = v.map((x, i) => i).filter(i => v[i].v >= alto - 3).sort((a, b) => baja(b) - baja(a))[0], pico = v[k], sig = v[(k + 1) % v.length];
    const contraste = tope((alto - bajo) / (META_TENSION[est.genre] || 34) * 100), descanso = v.length < 2 ? 0 : tope(baja(k) >= 25 ? 100 : 40 + baja(k) * 2.4), lugar = pico.fin >= 7 ? 100 : 80;
    return { pasos, compases, alto, bajo, pico, sig, curva: .45 * contraste + .4 * descanso + .15 * lugar };
  }

  /* ── Conducción de voces: qué se queda y qué se mueve en cada cambio ── */
  function conduccion(est) {
    const tr = tramosDe(est.steps), V = T.voces(est), clasica = est.genre === 'clasica', esc = T.deletrear(est.key, est.scale), nom = m => (esc.find(x => x.pc === T.mod(m, 12)) || {}).nombre;
    const cambios = tr.map((a, k) => {
      const b = tr[(k + 1) % tr.length], p = V[a.ini], q = V[b.ini]; if (tr.length < 2 || a.d === b.d) return null;
      const voces = q.notas.map((n, i) => ({ de: p.notas[i], a: n, semis: n - p.notas[i], nomDe: nom(p.notas[i]), nomA: nom(n) })), A = [p.bajo, ...p.notas], B = [q.bajo, ...q.notas], paralelas = [];
      for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const x = T.mod(A[j] - A[i], 12); if ((x === 0 || x === 7) && x === T.mod(B[j] - B[i], 12) && A[i] !== B[i] && A[j] !== B[j]) paralelas.push(x ? 'quintas' : 'octavas'); }
      const s = conSensible(est) && b.d === 0 && F[a.d] === 'D' ? voces.find(v => T.mod(v.de, 12) === esc[6].pc) : null;
      return { de: a, a: b, voces, bajo: { de: p.bajo, a: q.bajo, semis: q.bajo - p.bajo, nomDe: nom(p.bajo), nomA: nom(q.bajo) }, quedan: voces.filter(v => !v.semis), paralelas, sensible: s ? s.semis === 1 : null };
    }).filter(Boolean);
    if (!cambios.length) return { cambios, nota: 100 };
    const nota = cambios.reduce((t, c) => {
      const mov = c.voces.reduce((x, v) => x + Math.abs(v.semis), 0) / c.voces.length, salto = Math.max(...c.voces.map(v => Math.abs(v.semis)));
      return t + tope(100 - 9 * Math.max(0, mov - 2.3) - 5 * Math.max(0, salto - 5) - (clasica ? 14 * c.paralelas.length + (c.sensible === false ? 10 : 0) : 0), 40);
    }, 0) / cambios.length;
    return { cambios, nota };
  }

  /* ── Cadencia: el cambio que más cierra en la frase ─────── */
  function cadencia(est) {
    const tr = tramosDe(est.steps), N = tr.length; if (N < 2) return null;
    const mayor = !T.acorde(est.key, est.scale, 4, 'triada').menor, sens = conSensible(est), r = [];
    tr.forEach((a, k) => {
      const b = tr[(k + 1) % N], x = a.d, y = b.d; let c = null;
      if (y === 0) c = x === 4 ? (mayor ? ['auténtica', 9] : ['modal', 6]) : x === 6 ? (sens ? ['auténtica con vii°', 7] : ['modal', 6.5]) : x === 3 ? ['plagal', 5] : x === 1 && T.ESCALAS[est.scale].int[1] === 1 ? ['frigia', 6] : null;
      else if (x === 4 && y === 5) c = ['rota', 4];
      if (c) r.push({ nombre: c[0], de: a, a: b, vuelta: k === N - 1, v: c[1] + (k === N - 1 ? .5 : 0) });
    });
    return r.sort((x, y) => y.v - x.v)[0] || null;
  }

  /* ── Motivo: la idea corta que vuelve. Igual, movida (secuencia),
     de cabeza (espejo), con otro final (respuesta) o solo su ritmo ── */
  function motivo(est) {
    const m = est.melody, notas = x => x.filter(g => g >= 0).length; if (notas(m) < 3) return { tipo: null, nota: 25 };
    let mejor = null;
    const pon = (a, b, L, tipo, nota, n, extra) => {                       // pesa más lo que se oye fácil: empieza en tiempo y vuelve a la mitad
      const v = nota * ((b - a) % 4 ? .82 : 1) + Math.min(n, 6) * 1.5 + L * .3 + (a % 4 ? 0 : 7) + (b - a === 8 ? 6 : 0);
      if (!mejor || v > mejor.v) mejor = { v, a, b, L, tipo, nota: nota * ((b - a) % 4 ? .92 : 1), ...extra };
    };
    for (const h of [8, 4]) for (let a = 0; a + 2 * h <= 16; a += h) {
      const b = a + h; let P = 0; while (P < h && m[a + P] === m[b + P]) P++;
      const n = notas(m.slice(a, a + P));
      if (n >= 2 && P >= h / 2) { if (P === h) pon(a, b, h, 'repite', h === 8 ? 88 : 96, n); else pon(a, b, P, 'respuesta', 100, n + 1); }
      let R = 0; while (R < h && (m[a + R] >= 0) === (m[b + R] >= 0)) R++;
      const nr = notas(m.slice(a, a + R)); if (h === 8 && nr >= 2 && R >= 4 && m[a] >= 0) pon(a, b, R, 'ritmo', 62 + 2.6 * R, nr);
    }
    const doble = String(m.slice(0, 8)) === String(m.slice(8));              // la segunda mitad es la primera tal cual, aunque acabe en silencio
    for (let L = 8; L >= 3; L--) for (let a = 0; a + 2 * L <= 16; a++) if (m[a] >= 0) for (let b = a + L; b + L <= 16; b++) if (m[b] >= 0) {
      let r = 0; const x = [], y = [];
      for (let k = 0; k < L; k++) { const p = m[a + k] >= 0, q = m[b + k] >= 0; if (p === q) r++; if (p && q) { x.push(m[a + k]); y.push(m[b + k]); } }
      if (x.length < 3 || r < L - (L > 5 ? 1 : 0) || new Set(x).size < 2) continue;
      const k0 = y[0] - x[0], dx = x.slice(1).map((v, i) => v - x[i]), dy = y.slice(1).map((v, i) => v - y[i]), pura = r / L;
      if (dx.every((v, i) => v === dy[i])) pon(a, b, !k0 && doble && !a && b === 8 ? 8 : L, k0 ? 'secuencia' : 'repite', (k0 ? 100 : L === 8 || (doble && !a && b === 8) ? 88 : 96) * pura, x.length, { k: k0 });
      else if (dx.every((v, i) => v === -dy[i])) pon(a, b, L, 'espejo', 97 * pura, x.length);
      else if (dx.every((v, i) => Math.sign(v) === Math.sign(dy[i]))) pon(a, b, L, 'contorno', 92 * pura, x.length, { k: k0 });
      else pon(a, b, L, 'ritmo', 78 * pura, x.length);
    }
    if (mejor) return mejor;
    let r = 0; for (let k = 0; k < 8; k++) if ((m[k] >= 0) === (m[k + 8] >= 0)) r++;
    return { tipo: null, nota: tope(12 + 62 * r / 8) };
  }

  /* ── Armonía ────────────────────────────────────────────── */
  // abierta: un precoro o un puente viven de no llegar a casa; la tónica la trae la parte que sigue
  function armonia(est, abierta) {
    const s = est.steps, pasos = [];
    for (let i = 0; i < 16; i++) { const a = s[i], b = s[(i + 1) % 16]; if (a !== b) pasos.push([a, b, i]); }
    const quieta = GENERO[est.genre].estatico && pasos.length === 0;
    if (quieta) {                                                         // armonía implícita: se lee en la línea
      const g = est.melody.filter(x => x >= 0), tensa = x => x === 1 || x === 4 || x === 6, u = g[g.length - 1];
      const cae = g.some((x, i) => tensa(x) && g[(i + 1) % g.length] === 0);
      return { coherencia: 94, movimiento: [30, 45, 66, 84, 95, 100, 97, 92][new Set(g).size],
        resolucion: !g.length ? 30 : (g.includes(0) ? 20 : 0) + (g.some(tensa) ? 20 : 0) + (cae ? 30 : 0) + (g[0] === 0 ? (tensa(u) ? 20 : 14) : 6) + (tensa(u) || u === 0 ? 10 : 4),
        pasos, cuenta: s.reduce((c, d) => (c[d]++, c), [0, 0, 0, 0, 0, 0, 0]), mayor: 1, variedad: 1, quieta: true, ten: tension(est), voz: { cambios: [], nota: 100 } };
    }
    const coherencia = pasos.length ? pasos.reduce((t, [a, b]) => t + transicion(a, b), 0) / pasos.length : 32;

    const cuenta = [0, 0, 0, 0, 0, 0, 0]; s.forEach(d => cuenta[d]++);
    const variedad = cuenta.filter(Boolean).length, mayor = Math.max(...cuenta) / 16, c = pasos.length;
    const voz = conduccion(est), ten = tension(est);
    const movimiento = .88 * (.4 * [0, 15, 60, 86, 100, 93, 84, 74][variedad]
      + .35 * (c === 0 ? 10 : c === 2 ? 66 : c === 3 ? 88 : c === 4 ? 100 : c <= 8 ? 90 : c <= 11 ? 62 : 36)
      + .25 * (mayor <= .5 ? 100 : 100 - (mayor - .5) * 160)) + .12 * (c ? voz.nota : 0);

    const tonica = cuenta[0] ? 20 : cuenta[2] || cuenta[5] ? 10 : 0;
    const dominante = cuenta[4] || cuenta[6] ? 20 : 0;
    const dt = pasos.filter(([a, b]) => F[a] === 'D' && F[b] === 'T');
    const resuelve = dt.some(([, b]) => b !== 5) ? 30 : dt.length ? 18 : 0;
    const fin = s[15], ini = s[0];
    let vuelta;
    if (fin === ini) {
      const tr = tramosDe(s), previo = tr.length > 1 ? tr[tr.length - 2].d : null;
      vuelta = F[fin] !== 'T' ? 5 : previo !== null && F[previo] === 'D' ? 20 : 12;
    } else vuelta = { DT: 20, ST: 12, TT: 10, TS: 14, TD: 12, SD: 14, DD: 8, SS: 6, DS: 0 }[F[fin] + F[ini]];
    const cierre = F[fin] === 'S' ? 0 : 10, empuja = abierta && F[fin] === 'D';
    return { coherencia, movimiento, resolucion: .82 * ((abierta ? 20 : tonica) + dominante + (empuja ? 30 : resuelve) + (empuja ? 20 : vuelta) + cierre) + .18 * ten.curva, pasos, cuenta, mayor, variedad, voz, ten };
  }

  /* ── Melodía contra el acorde de su mismo paso ──────────── */
  function encuentro(est, i, g) {
    const d = est.steps[i], a = T.acordeDe(est, d);
    if (a.grados.includes(g)) return { dentro: true, choque: null };
    const nota = T.deletrear(est.key, est.scale)[g].pc;
    const k = a.pcs.findIndex(p => T.mod(nota - p, 12) === 1);      // medio tono arriba de una nota del acorde
    return { dentro: false, choque: k < 0 ? null : { d, contra: a.notas[k] } };
  }
  function melodia(est) {
    const m = est.melody, [a, b] = GENERO[est.genre].notas;
    const idx = []; m.forEach((g, i) => { if (g >= 0) idx.push(i); });
    const n = idx.length;
    if (!n) return { total: 4, dens: 0, ajuste: 0, contorno: 0, motivo: 0, mot: { tipo: null, nota: 0 }, cierre: 0, n, idx, choques: [], r: 0 };

    const opt = Math.round((a + b) / 2), borde = x => 100 - 5.5 * Math.max(0, Math.abs(x - opt) - .5);
    const dens = tope(n < a ? borde(a) - 17 * (a - n) : n > b ? borde(b) - 12 * (n - b) : borde(n), 4);

    let peso = 0, suma = 0; const choques = [];
    idx.forEach(i => {
      const w = i % 4 ? 1 : 2, e = encuentro(est, i, m[i]);
      peso += w; if (e.dentro) suma += w;
      if (e.choque && w === 2) choques.push({ i, g: m[i], ...e.choque });
    });
    const r = suma / peso;
    // 55 a 92% es lo ideal, con el punto dulce alrededor de 3 de cada 4 notas
    const ajuste = tope((r < .55 ? 92 * (r / .55) ** 1.1 : r <= .92 ? 100 - Math.max(0, Math.abs(r - .74) - .08) * 80 : 92 - (r - .92) / .08 * 10)
      - Math.min(18, choques.length * 7));

    const g = idx.map(i => m[i]), dif = g.slice(1).map((x, i) => x - g[i]);
    let contorno = 20, saltos = 0, repite = 0;
    if (dif.length) {
      saltos = dif.filter(x => Math.abs(x) >= 4).length / dif.length;
      repite = dif.filter(x => !x).length / dif.length;
      const suaves = dif.filter(x => Math.abs(x) === 1 || Math.abs(x) === 2).length / dif.length;
      const acida = GENERO[est.genre].estatico ? .25 : 0;
      const linea = tope(100 - 140 * Math.max(0, saltos - .2 - acida) - 90 * Math.max(0, repite - .3 - acida) - 60 * Math.max(0, .45 - suaves));
      const vari = [0, 12, 48, 78, 96, 100, 96, 90][new Set(g).size];
      const mov = dif.filter(Boolean);
      const giros = mov.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(mov[i])).length / Math.max(1, mov.length - 1);
      contorno = .45 * linea + .35 * vari + .2 * (mov.length < 2 ? 40 : giros === 0 ? 70 : giros > .85 ? 72 : 100);
    }

    const mot = motivo(est);

    const u = idx[n - 1], ult = m[u], sensible = T.ESCALAS[est.scale].int[6] === 11;
    const enAcorde = encuentro(est, u, ult).dentro || (GENERO[est.genre].estatico && g[0] === 0 && (ult === 1 || ult === 6));
    const cierre = tope((ult === 0 ? 100 : ult === 6 && sensible && g[0] === 0 ? 92 : enAcorde ? 90 : ult === 2 || ult === 4 ? 82 : 50) + (u < 15 ? 6 : 0));

    return { total: .25 * dens + .35 * ajuste + .2 * contorno + .1 * mot.nota + .1 * cierre,
      dens, ajuste, contorno, motivo: mot.nota, mot, cierre, n, idx, choques, r, saltos, repite, ult, u };
  }

  /* ── Ritmo ──────────────────────────────────────────────── */
  // "suave" es para las partes que a propósito traen menos: intro, subida, puente y final
  function ritmo(est, suave) {
    const G0 = GENERO[est.genre], f = est.drums, G = suave ? { ...G0, golpes: G0.golpes.map(([, b]) => [0, b]), negras: false, sinCaja: true } : G0, hit = (x, i) => f[x][i] === '1';
    const n = f.map(x => x.split('1').length - 1), todo = n[0] + n[1] + n[2] + n[3];
    const tipico = T.GENEROS[est.genre].drums.map(x => x.split('1').length - 1);
    const filas = n.map((c, x) => {
      const [a, b] = G.golpes[x]; if (suave && c <= b) return 100;
      const cerca = 100 - 4 * Math.max(0, Math.abs(c - tipico[x]) - 1);
      return c < a ? tope(88 - (88 / a) * (a - c) * (a > 5 ? 1.15 : 1), 0) : tope(cerca - 20 * Math.max(0, c - b), 0);
    });
    // Una fila que el género necesita y está vacía pesa más que el promedio
    const dens = .6 * filas.reduce((t, x) => t + x, 0) / 4 + .4 * Math.min(...filas);

    let base;
    if (G.negras) base = (hit(0, 0) ? 30 : 0) + 17.5 * [0, 4, 8, 12].filter(i => hit(0, i)).length;
    else base = (hit(0, 0) ? 45 : 0) + (n[0] >= G.golpes[0][0] && n[0] <= G.golpes[0][1] ? 30 : n[0] ? 12 : 0)
      + ([7, 8, 9, 10, 11].some(i => hit(0, i)) ? 25 : 0);
    if (suave && !n[0]) base = 100;

    let caja = (hit(1, 4) ? 50 : 0) + (hit(1, 12) ? 50 : 0);
    if (G.medio && hit(1, 8)) caja = Math.max(caja, 92);                 // Trap a medio tiempo: caja en el 3
    caja = tope(caja - 9 * Math.max(0, n[1] - G.golpes[1][1]));

    let igual = 0, conAlgo = 0, fuera = 0;
    f.forEach((x, k) => {
      if (!n[k]) return;
      conAlgo++;
      for (let i = 0; i < 8; i++) if (x[i] === x[i + 8]) igual++;
      for (let i = 0; i < 16; i++) if (x[i] === '1' && i % 4) fuera++;
    });
    const rep = conAlgo ? igual / (conAlgo * 8) : 0, contra = todo ? fuera / todo : 0;
    let groove = .55 * (rep > .97 ? 94 : rep >= .7 ? 100 : tope(100 * rep / .7, 10))
      + .45 * (contra < .22 ? 40 + 60 * contra / .22 : contra <= .76 ? 100 : tope(100 - (contra - .76) * 260, 30));
    groove = suave ? Math.max(groove, 80) : Math.min(groove, todo * 12); // con dos o tres golpes todavía no hay groove

    const total = G.sinCaja ? (.35 * dens + .25 * base + .2 * groove) / .8 : .35 * dens + .25 * base + .2 * caja + .2 * groove;
    return { total, dens, base, caja: G.sinCaja ? null : caja, groove, n, filas, rep, contra };
  }

  /* ── Género ─────────────────────────────────────────────── */
  function genero(est) {
    const G = GENERO[est.genre], [a, b] = T.GENEROS[est.genre].rango;
    const bono = est.inv === 1 ? 6 : est.inv === 2 ? (est.genre === 'clasica' ? -14 : 6) : 0;   // el 6/4 es inestable en Clásica
    const color = tope(G.color[est.ext] + bono);
    const lejos = est.bpm < a ? a - est.bpm : est.bpm > b ? est.bpm - b : 0;
    const tempo = tope(100 - lejos * 4.5);
    return { color, identidad: .4 * G.escala[est.scale] + .35 * tempo + .25 * color, tempo, lejos, escala: G.escala[est.scale] };
  }

  // op.sin: áreas que esta parte de la canción no trae a propósito, y entonces no cuentan. op.suave: ver ritmo(). op.abierta: ver armonia()
  const areaDe = k => Object.keys(AREAS).find(a => AREAS[a].includes(k));
  function medir(est, op = {}) {
    const sin = op.sin || [], ar = armonia(est, op.abierta), me = melodia(est), ri = ritmo(est, op.suave), ge = genero(est);
    const sub = { coherencia: ar.coherencia, movimiento: ar.movimiento, resolucion: ar.resolucion,
      melodia: me.total, ritmo: ri.total, color: ge.color, identidad: ge.identidad };
    let exacto = 0, peso = 0; for (const k in PESOS) if (!sin.includes(areaDe(k))) { exacto += PESOS[k] * sub[k]; peso += PESOS[k]; }
    return { exacto: exacto / peso, sub, ar, me, ri, ge };
  }
  const veredicto = t => (t < 50 ? 'En bruto' : t < 65 ? 'Va tomando forma' : t < 78 ? 'Sólida' : t < 90 ? 'Muy buena' : 'Lista para producir');

  /* ── Consejos ───────────────────────────────────────────── */
  const lista = xs => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + (/^[iI]/.test(xs[xs.length - 1]) ? ' e ' : ' y ') + xs[xs.length - 1]);
  function consejos(est, M, op = {}) {
    const { ar, me, ri, ge } = M, r = [];
    const G = GENERO[est.genre], g = T.GENEROS[est.genre], filas = T.nombreFilas(est.genre);
    const ac = d => T.acordeDe(est, d), esc = T.deletrear(est.key, est.scale), nota = d => esc[d].nombre;
    const sin = op.sin || [], pon = (area, peso, valor, texto) => { if (!sin.includes(area)) r.push({ area, g: peso * (100 - valor) / 100, texto }); };
    const romana = d => `${ac(d).romano} (${ac(d).base})`;

    // Armonía
    if (ar.quieta) {
      if (me.n && !est.melody.some(x => x === 1 || x === 4 || x === 6)) pon('armonia', 14, 40, `La línea no tiene tensión. Mete ${nota(6)}, ${nota(1)} o ${nota(4)} y regresa a ${nota(0)}.`);
      else if (me.n && !est.melody.includes(0)) pon('armonia', 14, 50, `La línea nunca toca ${nota(0)}, que es la raíz.`);
    } else if (ar.variedad === 1) pon('armonia', 40, 0, `Un solo acorde en todo el loop. Lleva los pasos 9 a 16 a ${romana(ar.cuenta[4] ? 0 : 4)} para que haya camino.`);
    else {
      if (!ar.cuenta[4] && !ar.cuenta[6]) pon('armonia', 14, 20, `Falta tensión: no aparece la dominante. ${romana(4)} es la que pide volver a ${ac(0).base}.`);
      if (!ar.cuenta[0] && !op.abierta) pon('armonia', 14, 45, `No aparece la tónica, ${romana(0)}. Sin ella el loop no llega a casa.`);
      if (ar.mayor > .5) { const d = ar.cuenta.indexOf(Math.max(...ar.cuenta)); pon('armonia', 10, 100 - (ar.mayor - .5) * 160, `${romana(d)} ocupa el ${Math.round(ar.mayor * 100)}% del loop. Cámbialo en algún tramo.`); }
      const atras = ar.pasos.find(([a, b]) => F[a] === 'D' && F[b] === 'S');
      if (atras) pon('armonia', 16, 60, `Del paso ${atras[2] + 1} al ${(atras[2] + 1) % 16 + 1}, ${ac(atras[0]).romano} va a ${ac(atras[1]).romano} y la tensión se desinfla. De la dominante se espera ${ac(0).romano} o ${ac(5).romano}.`);
      if (F[est.steps[15]] === 'S' && ar.cuenta[4] + ar.cuenta[6]) pon('armonia', 14, 66, `El loop termina en ${romana(est.steps[15])}. Si el final es ${ac(4).romano}, la vuelta jala más.`);
      if (ar.ten.curva < 62 && ar.cuenta[0]) pon('armonia', 14 * .18, ar.ten.curva, `La tensión casi no se mueve: va de ${Math.round(ar.ten.bajo)} a ${Math.round(ar.ten.alto)}. Pon ${romana(ar.cuenta[4] ? 6 : 4)} antes de volver y se va a sentir el regreso.`);
      if (est.genre === 'clasica') { const q = ar.voz.cambios.find(x => x.paralelas.length); if (q) pon('armonia', 10 * .4, 55, `De ${ac(q.de.d).base} a ${ac(q.a.d).base} hay ${q.paralelas[0]} paralelas. En estilo clásico se evitan: prueba otra inversión o un acorde en medio.`); }
      if (ar.pasos.length > 8) pon('armonia', 10, 45, `Son ${ar.pasos.length} cambios de acorde. Con 4 a 8 se entiende mejor hacia dónde va.`);
      if (est.genre === 'clasica' && ar.cuenta[4] && ac(4).menor) pon('armonia', 14, 62, `Tu dominante es menor, ${ac(4).base}, y no tiene sensible. Con Menor armónica sería mayor y resolvería con más fuerza.`);
    }
    // Melodía
    if (me.n < G.notas[0]) pon('melodia', 24 * .6, me.dens, me.n ? `La melodía tiene ${me.n} ${me.n === 1 ? 'nota' : 'notas'}. Desde ${G.notas[0]} ya se siente como frase.` : 'Todavía no hay melodía. Entra a modo Melodía y escribe con los grados.');
    if (me.n > G.notas[1]) pon('melodia', 24 * .5, me.dens, `${me.n} notas y ${16 - me.n === 1 ? 'un silencio' : (16 - me.n || 'ningún') + (16 - me.n ? ' silencios' : ' silencio')}. Quita alguna en pasos débiles para que respire.`);
    me.choques.slice(0, 2).forEach(c => pon('melodia', 24 * .35, 72, `Paso ${c.i + 1}: ${nota(c.g)} choca con ${ac(c.d).base}, queda a medio tono de ${c.contra}. Prueba ${lista(cercanas(est, c.i, c.g).map(nota)).replace(/ y | e /, ' o ')}.`));
    if (me.n >= 3 && me.r > .97) pon('melodia', 24 * .35, 82, 'La melodía va muy segura: todo cae en el acorde. Mete una nota de paso en un paso débil.');
    if (me.n >= 3 && me.r < .5) pon('melodia', 24 * .35, me.ajuste, `Solo el ${Math.round(me.r * 100)}% de la melodía toca notas del acorde. Apóyate en ellas en los pasos 1, 5, 9 y 13.`);
    if (me.saltos > (G.estatico ? .6 : .34)) pon('melodia', 24 * .2, 55, 'Hay varios saltos grandes seguidos. Rellena alguno por grados vecinos.');
    if (me.repite > (G.estatico ? .7 : .45)) pon('melodia', 24 * .2, 50, 'La melodía repite mucho la misma nota. Muévela un grado arriba o abajo.');
    if (me.n >= 4 && me.motivo < 62) pon('melodia', 24 * .1, 30, 'No hay una idea que vuelva. Lleva los pasos 1 a 4 a los pasos 9 a 12, movidos o con otro final.');
    if (me.n >= 3 && me.cierre < 70) pon('melodia', 24 * .1, 25, `La frase termina en ${nota(me.ult)}, que queda en el aire. Cierra en ${nota(0)}, ${nota(2)} o ${nota(4)}.`);
    // Ritmo
    const falta = [0, 4, 8, 12].filter(i => est.drums[0][i] !== '1').map(i => i + 1);
    if (op.suave) falta.length = 0;
    if (G.negras && falta.length) pon('ritmo', 22 * .25, ri.base, `${g.nombre} pide kick a negras. ${falta.length > 1 ? 'Faltan los pasos' : 'Falta el paso'} ${lista(falta.map(String))}.`);
    else if (!op.suave && est.drums[0][0] !== '1') pon('ritmo', 22 * .25, 45, est.genre === 'clasica' ? 'Falta el pedal en el paso 1: ahí se apoya la armonía.' : 'No hay kick en el paso 1, donde cae el peso del compás.');
    if (ri.caja !== null && ri.caja < 90) {
      const c = [4, 12].filter(i => est.drums[1][i] !== '1').map(i => i + 1);
      if (c.length) pon('ritmo', 22 * .2, ri.caja, `Falta ${filas[1] === 'Clap' ? 'el clap' : 'la caja'} en el ${c.length === 2 ? '2 y el 4 (pasos 5 y 13)' : c[0] === 5 ? '2 (paso 5)' : '4 (paso 13)'}.`);
    }
    ri.n.forEach((c, x) => {
      const [a, b] = G.golpes[x];
      if (x < 2 && (falta.length || x === 1) && c < a) return;
      if (c < a && !op.suave) pon('ritmo', 22 * .12, ri.filas[x], `${filas[x]} va corto para ${g.nombre}: tiene ${c} y lo típico es de ${a} a ${b}.`);
      if (c > b) pon('ritmo', 22 * .12, ri.filas[x], `${filas[x]} va cargado para ${g.nombre}: tiene ${c} y lo típico es de ${a} a ${b}.`);
    });
    if (ri.rep < .6 && ri.n.some(Boolean) && !op.suave) pon('ritmo', 22 * .11, 100 * ri.rep, 'El groove no se repite: las dos mitades del compás son muy distintas.');
    // Género
    if (ge.lejos) pon('genero', 8 * .6, ge.tempo, `El tempo se salió del rango de ${g.nombre} (${g.rango[0]} a ${g.rango[1]} BPM).`);
    if (G.color[est.ext] < 75) {
      const mejor = Object.entries(G.color).sort((x, y) => y[1] - x[1])[0][0];
      pon('genero', 10, G.color[est.ext], est.genre === 'clasica' && (est.ext === 'novena' || est.ext === 'add9')
        ? 'En Clásica pura la novena suena a jazz. Regresa a tríadas limpias.'
        : `${T.EXTENSIONES[est.ext].nombre} es poco común en ${g.nombre}. Lo más típico es ${T.EXTENSIONES[mejor].nombre.toLowerCase()}.`);
    }
    if (ge.escala < 62) pon('genero', 8, ge.escala, `${T.ESCALAS[est.scale].nombre} es rara en ${g.nombre}. Si es a propósito, déjala.`);
    if (est.genre === 'clasica' && est.inv === 2) pon('genero', 8, 60, 'La 2ª inversión (6/4) es inestable. En estilo clásico se usa de paso, justo antes de V.');

    r.sort((x, y) => y.g - x.g);
    const sal = r.filter(x => x.g > .35).slice(0, 4);
    if (sal.length < 2) {
      if (M.sub.resolucion >= 94 && !sin.includes('armonia')) {
        const p = ar.pasos.filter(([a, b]) => F[a] === 'D' && F[b] === 'T' && b !== 5).pop();
        if (p) sal.push({ area: 'armonia', bien: true, texto: `Buen cierre: ${ac(p[0]).romano} → ${ac(p[1]).romano} resuelve en cada vuelta.` });
      }
      if (sal.length < 2 && ri.total >= 90 && !sin.includes('ritmo')) sal.push({ area: 'ritmo', bien: true, texto: `El ritmo está en su lugar para ${g.nombre}.` });
      if (sal.length < 2 && me.total >= 85 && !sin.includes('melodia')) sal.push({ area: 'melodia', bien: true, texto: 'La melodía respira y se apoya en los acordes.' });
    }
    return sal;
  }
  // Las dos notas del acorde más cercanas a g
  const cercanas = (est, i, g) => [0, 1, 2, 3, 4, 5, 6].filter(x => encuentro(est, i, x).dentro)
    .sort((p, q) => Math.abs(p - g) - Math.abs(q - g)).slice(0, 2);

  function analizar(est, op = {}) {
    const M = medir(est, op), total = Math.round(M.exacto), area = {}, sin = op.sin || [];
    for (const k in AREAS) {
      const w = AREAS[k].reduce((t, x) => t + PESOS[x], 0);
      area[k] = sin.includes(k) ? null : Math.round(AREAS[k].reduce((t, x) => t + PESOS[x] * M.sub[x], 0) / w);
    }
    const sub = {}; for (const k in M.sub) sub[k] = sin.includes(areaDe(k)) ? null : Math.round(M.sub[k]);
    return { total, exacto: M.exacto, veredicto: veredicto(total), sub, area, consejos: consejos(est, M, op), M };
  }

  /* ── La frase por dentro, en palabras ───────────────────── */
  const INTERVALO = ['', 'una 2ª', 'una 3ª', 'una 4ª', 'una 5ª', 'una 6ª', 'una 7ª'];
  function frase(est, desde = 0) {
    const ac = d => T.acordeDe(est, d), nota = g => T.deletrear(est.key, est.scale)[g].nombre, ten = tension(est), voz = conduccion(est), cad = cadencia(est), mot = motivo(est), n = est.melody.filter(g => g >= 0).length;
    const tramo = (a, b) => (a === b ? `paso ${a + 1}` : `pasos ${a + 1} a ${b + 1}`), p = ten.pico, r = {};
    const CAD = { 'auténtica': 'Es una cadencia auténtica: la sensible jala a la tónica.', 'auténtica con vii°': 'Es una cadencia auténtica con vii°, que también trae la sensible.', modal: 'Es una cadencia modal: sin sensible, resuelve más suave.',
      plagal: 'Es una cadencia plagal, la del amén.', frigia: 'Es una cadencia frigia: baja a la tónica por medio tono.', rota: 'Es una cadencia rota: se esperaba la tónica y llega otro acorde.' };
    if (ten.quieta) r.tension = est.melody[p.ini] >= 0 && ten.alto - ten.bajo > 8 ? `La armonía no se mueve de ${ac(p.d).base}, así que la tensión la pone la línea. Aprieta más en ${nota(est.melody[p.ini])}, en el paso ${p.ini + 1}.` : `La armonía no se mueve de ${ac(p.d).base} y la línea tampoco pide resolver.`;
    else if (!voz.cambios.length) r.tension = `Un solo acorde en toda la frase: no hay de dónde salir ni a dónde llegar.`;
    else {
      const baja = p.v - ten.sig.v;
      r.tension = ten.alto - ten.bajo < 20 ? `Casi no se mueve: va de ${Math.round(ten.bajo)} a ${Math.round(ten.alto)}.` : baja < 10 ? `Llega a ${ac(p.d).base} (${tramo(p.ini, p.fin)}) y ahí se queda: ${ac(ten.sig.d).base} no la suelta.`
        : `Aprieta en ${ac(p.d).romano}, ${ac(p.d).base} (${tramo(p.ini, p.fin)}), y descansa ${p.fin === 15 ? 'al volver a' : 'en'} ${ac(ten.sig.d).base}.`;
      if (cad) r.tension += ' ' + (cad.de.d === p.d && cad.a.d === ten.sig.d ? CAD[cad.nombre] : `De ${ac(cad.de.d).base} a ${ac(cad.a.d).base} hay una cadencia ${cad.nombre}.`);
      else if (F[est.steps[15]] === 'D') r.tension += ' Termina abierta, en semicadencia.';
    }
    const c = voz.cambios.find(x => x.de.ini <= desde && desde <= x.de.fin) || voz.cambios.find(x => x.de.ini > desde) || voz.cambios[0];
    if (!c) r.voces = 'Con un solo acorde las voces no se mueven.';
    else {
      const q = c.quedan.map(v => v.nomA), m = c.voces.filter(v => v.semis).map(v => `${v.nomDe} ${v.semis > 0 ? 'sube' : 'baja'} a ${v.nomA}`), b = c.bajo;
      r.voces = `De ${ac(c.de.d).base} a ${ac(c.a.d).base} ${q.length ? `${q.length > 1 ? 'se quedan' : 'se queda'} ${lista([...new Set(q)])}${m.length ? `; ${lista(m)}` : ''}` : lista(m)}. El bajo ${b.semis ? `${b.semis > 0 ? 'sube' : 'baja'} a ${b.nomA}` : `se queda en ${b.nomA}`}.${c.sensible ? ` La sensible, ${nota(6)}, resuelve en ${nota(0)}.` : ''}`;
    }
    const celda = mot.tipo && est.melody.slice(mot.a, mot.a + mot.L).filter(g => g >= 0).map(nota).join(' '), en = `en el paso ${(mot.b ?? 0) + 1}`;
    r.motivo = !n ? 'Todavía no hay melodía.' : n < 3 ? 'Con tres notas o más ya puede haber un motivo.' : !mot.tipo ? 'No hay una idea que vuelva. Lleva los pasos 1 a 4 a los pasos 9 a 12, movidos o con otro final.'
      : { respuesta: `${celda} vuelve ${en} y el final cambia: pregunta y respuesta.`, repite: mot.L === 8 ? 'La segunda mitad repite la primera igual. Cámbiale el final para que responda.' : `${celda} vuelve igual ${en}.`,
        secuencia: `${celda} vuelve ${en} ${INTERVALO[Math.abs(mot.k || 0)]} ${mot.k > 0 ? 'arriba' : 'abajo'}: es una secuencia.`, espejo: `${celda} vuelve ${en} de cabeza: lo que subía ahora baja.`,
        contorno: `${celda} vuelve ${en} con la misma forma y otros intervalos.`, ritmo: `El ritmo de los ${tramo(mot.a, mot.a + mot.L - 1)} vuelve ${en} con otras notas.` }[mot.tipo];
    return { ...r, ten, voz, cad, mot, cambio: c };
  }

  /* ── Sugerencia: prueba los cambios de un paso y se queda con el que más sube ── */
  const con = (est, x) => ({ ...est, ...x });
  const poner = (s, i, v) => (typeof s === 'string' ? s.slice(0, i) + v + s.slice(i + 1) : s.map((x, k) => (k === i ? v : x)));

  const candidatos = {
    melodia(est) {
      const r = [];
      for (let i = 0; i < 16; i++) for (let v = -1; v < 7; v++) {
        if (v === est.melody[i]) continue;
        let j = i - 1; while (j >= 0 && est.melody[j] < 0) j--;
        const salto = v >= 0 && j >= 0 ? Math.abs(v - est.melody[j]) : 0;
        r.push({ cambio: { melody: poner(est.melody, i, v) }, i, v, gusto: -.12 * Math.max(0, salto - 2) - (i % 2 && v >= 0 ? .15 : 0)
          - (v < 0 && i % 4 === 0 && encuentro(est, i, est.melody[i]).dentro ? 1 : 0) });
      }
      // Desarrollar el motivo: lleva la primera mitad a la segunda, movida, y cierra en una nota de reposo
      const mitad = est.melody.slice(0, 8), n = mitad.filter(g => g >= 0).length;
      if (n >= 3 && motivo(est).nota < 80) for (const k of [0, -1, 1, -2, 2]) {
        const lleva = (g, j) => { let x = g + k; if (x < 0) x += 7; if (x > 6) x -= 7; return j % 4 || encuentro(est, 8 + j, x).dentro ? x : cercanas(est, 8 + j, x)[0]; }, seg = mitad.map((g, j) => (g < 0 ? -1 : lleva(g, j)));
        const u = seg.findLastIndex(g => g >= 0), fin = cercanas(est, 8 + u, seg[u]).concat(0).find(x => x === 0 || x === 2 || x === 4) ?? 0; seg[u] = fin;
        if (String(seg) !== String(est.melody.slice(8))) r.push({ cambio: { melody: [...mitad, ...seg] }, motivo: k, i: 8, v: fin, gusto: -1.4 });
      }
      return r;
    },
    ritmo(est) {
      const r = [], tipico = T.GENEROS[est.genre].drums;
      for (let f = 0; f < 4; f++) {
        for (let i = 0; i < 16; i++) {
          const v = est.drums[f][i] === '1' ? '0' : '1';
          r.push({ cambio: { drums: poner(est.drums, f, poner(est.drums[f], i, v)) }, f, i, v, gusto: (tipico[f][i] === v ? .5 : i % 2 ? -.3 : 0) + (v === '1' && !f && !i ? 1.5 : 0) });
        }
        // Si la fila está casi vacía, propone de una vez el patrón típico
        const n = est.drums[f].split('1').length - 1;
        if (n < GENERO[est.genre].golpes[f][0] / 2 && f > 1) r.push({ cambio: { drums: poner(est.drums, f, tipico[f]) }, f, patron: tipico[f], gusto: 0 });
      }
      return r;
    },
    armonia(est) {
      if (GENERO[est.genre].estatico && est.steps.every(x => x === est.steps[0])) return [];    // acid: no lo saca de su acorde
      const r = [], tipica = T.PROGRESIONES[T.GENEROS[est.genre].prog].grados, prueba = (ini, fin, v) => {
        const s = est.steps.slice(); for (let i = ini; i <= fin; i++) s[i] = v;
        const rom = T.acorde(est.key, est.scale, v, 'triada').romano;
        r.push({ cambio: { steps: s }, ini, fin, v, gusto: (/[°+]/.test(rom) ? -.6 : 0) + (tipica.includes(v) ? .2 : 0) });
      };
      for (const t of tramosDe(est.steps)) for (let v = 0; v < 7; v++) {
        if (v === t.d) continue;
        prueba(t.ini, t.fin, v);
        const n = t.fin - t.ini + 1;
        if (n >= 4) { const m = t.ini + (n >> 1); prueba(m, t.fin, v); prueba(t.ini, m - 1, v); }
      }
      return r;
    },
    genero(est) {
      const r = [], [a, b] = T.GENEROS[est.genre].rango;
      for (const e in T.EXTENSIONES) if (e !== est.ext) r.push({ cambio: { ext: e }, gusto: 0 });
      for (const s in T.ESCALAS) if (s !== est.scale) r.push({ cambio: { scale: s }, gusto: -.4 });
      for (const v of [0, 1, 2]) if (v !== est.inv) r.push({ cambio: { inv: v }, gusto: -.3 });
      if (est.bpm < a || est.bpm > b) r.push({ cambio: { bpm: est.bpm < a ? a : b }, gusto: .2 });
      return r;
    },
  };

  function explicar(area, est, c, antes, despues) {
    const nuevo = con(est, c.cambio), nota = g => T.deletrear(est.key, est.scale)[g].nombre;
    const sube = (o, claves) => claves.map(([k, w]) => [k, (despues[o][k] - antes[o][k]) * w]).sort((x, y) => y[1] - x[1])[0][0];
    if (area === 'melodia' && c.motivo !== undefined) {
      const k = c.motivo;
      return { texto: `Pasos 9 a 16: repite tu motivo${k ? ` ${INTERVALO[Math.abs(k)]} ${k > 0 ? 'arriba' : 'abajo'}` : ''} y cierra en ${nota(c.v)}.`, porque: 'Así la frase pregunta y responde.', corto: 'Motivo en 9 a 16', pads: [56, 57, 58, 59, 60, 61, 62, 63], modo: 'melodia' };
    }
    if (area === 'melodia') {
      const viejo = est.melody[c.i], p = c.i + 1;
      const k = sube('me', [['dens', .25], ['ajuste', .35], ['contorno', .2], ['motivo', .1], ['cierre', .1]]);
      const dentro = c.v >= 0 && encuentro(est, c.i, c.v).dentro;
      const porque = {
        dens: c.v < 0 ? 'La frase necesita respirar.' : 'A la frase le faltan notas.',
        ajuste: c.v < 0 ? `${nota(viejo)} quedaba fuera del acorde.` : dentro ? `Es nota del acorde${c.i % 4 ? '' : ' y cae en tiempo fuerte'}.` : 'Es nota de paso: todo caía en el acorde.',
        contorno: 'La línea se mueve mejor.',
        motivo: 'Así las dos mitades se responden.',
        cierre: 'Así la frase descansa al final.',
      }[k];
      return {
        texto: c.v < 0 ? `Paso ${p}: quita ${nota(viejo)} y deja silencio.` : viejo < 0 ? `Paso ${p}: escribe ${nota(c.v)}.` : `Paso ${p}: cambia ${nota(viejo)} por ${nota(c.v)}.`,
        porque, corto: `Paso ${p}: ${c.v < 0 ? 'silencio' : nota(c.v)}`, pads: [48 + c.i], modo: 'melodia',
      };
    }
    if (area === 'ritmo') {
      const fila = T.nombreFilas(est.genre)[c.f], p = c.i + 1, gen = T.GENEROS[est.genre].nombre;
      if (c.patron) {
        const donde = [...c.patron].map((x, i) => (x === '1' ? i + 1 : 0)).filter(Boolean);
        return { texto: `${fila}: pon el patrón típico de ${gen}${donde.length <= 6 ? `, pasos ${lista(donde.map(String))}` : ''}.`,
          porque: `A ${gen} le falta esa capa.`, corto: `${fila}: patrón`, pads: donde.map(i => c.f * 16 + i - 1), modo: 'ritmo' };
      }
      const k = sube('ri', [['dens', .35], ['base', .25], ...(antes.ri.caja === null ? [] : [['caja', .2]]), ['groove', .2]]);
      const pon = c.v === '1';
      return {
        texto: pon ? `${fila}: agrega un golpe en el paso ${p}.` : `${fila}: quita el golpe del paso ${p}.`,
        porque: { dens: pon ? `Va corto para ${T.GENEROS[est.genre].nombre}.` : `Va cargado para ${T.GENEROS[est.genre].nombre}.`,
          base: !pon ? 'Despeja la base.' : c.i === 0 ? 'Es el apoyo del compás.' : 'Completa la base.',
          caja: !pon ? 'Deja claros el 2 y el 4.' : { 4: 'Marca el tiempo 2.', 12: 'Marca el tiempo 4.' }[c.i] || 'Marca el 3, a medio tiempo.',
          groove: 'Así las dos mitades se responden.' }[k],
        corto: `${fila} ${pon ? '+' : '-'} paso ${p}`, pads: [c.f * 16 + c.i], modo: 'ritmo',
      };
    }
    if (area === 'armonia') {
      const a = T.acordeDe(est, est.steps[c.ini]), b = T.acordeDe(est, c.v);
      const tramo = c.ini === c.fin ? `Paso ${c.ini + 1}` : `Pasos ${c.ini + 1} a ${c.fin + 1}`;
      const antesS = antes.sub, desS = despues.sub;
      const k = ['coherencia', 'movimiento', 'resolucion'].map(x => [x, (desS[x] - antesS[x]) * PESOS[x]]).sort((x, y) => y[1] - x[1])[0][0];
      const i = T.acordeDe(est, 0).base;
      const porque = {
        coherencia: 'Los grados se encadenan con más lógica.',
        movimiento: despues.ar.variedad > antes.ar.variedad ? 'Da más variedad de grados.' : 'Equilibra cuánto dura cada acorde.',
        resolucion: c.fin === 15 && F[c.v] === 'D' ? `El loop termina en dominante y pide volver a ${i}.`
          : F[c.v] === 'D' ? `Pone tensión para volver a ${i}.` : c.v === 0 ? 'Le da casa al loop.' : 'El loop cierra mejor.',
      }[k];
      return { texto: `${tramo}: cambia ${a.romano} (${a.base}) por ${b.romano} (${b.base}).`, porque,
        corto: `${tramo}: ${b.base}`, pads: Array.from({ length: c.fin - c.ini + 1 }, (_, x) => 32 + c.ini + x), modo: 'armonia' };
    }
    const x = c.cambio, g = T.GENEROS[est.genre].nombre;
    if (x.ext) return { texto: `Color: pasa a ${T.EXTENSIONES[x.ext].nombre.toLowerCase()}.`, porque: `Es lo más típico en ${g}.`, corto: T.EXTENSIONES[x.ext].nombre, pads: [16 + Object.keys(T.EXTENSIONES).indexOf(x.ext)] };
    if (x.scale) return { texto: `Escala: pasa a ${T.ESCALAS[x.scale].nombre}.`, porque: `Va más con ${g}.`, corto: T.ESCALAS[x.scale].nombre, pads: [] };
    if (x.bpm) return { texto: `Tempo: ${x.bpm > est.bpm ? 'súbelo' : 'bájalo'} a ${x.bpm} BPM.`, porque: `Entra al rango de ${g}.`, corto: `${x.bpm} BPM`, pads: [] };
    return { texto: `Inversión: usa ${['posición fundamental', 'la 1ª inversión', 'la 2ª inversión'][x.inv]}.`, porque: x.inv ? 'Le da otro color al bajo.' : 'El bajo queda más firme.', corto: ['Fundamental', '1ª inversión', '2ª inversión'][x.inv], pads: [21 + x.inv], nuevo };
  }

  function sugerir(est, forzada, op = {}) {
    const antes = medir(est, op), a = analizarAreas(antes), sin = op.sin || [];
    // Del área más débil a la más fuerte; en empate, melodía, ritmo, armonía, género
    const orden = (forzada ? [forzada] : ['melodia', 'ritmo', 'armonia', 'genero'].sort((x, y) => a[x] - a[y])).filter(x => !sin.includes(x));
    const minimo = antes.exacto >= 90 ? 1 : .6;          // arriba de 90 solo propone lo que de verdad se nota
    for (const area of orden) {
      let mejor = null;
      for (const c of candidatos[area](est)) {
        const m = medir(con(est, c.cambio), op), gana = m.exacto - antes.exacto;
        if (gana < minimo || Math.round(m.exacto) <= Math.round(antes.exacto)) continue;
        const v = gana + c.gusto;
        if (!mejor || v > mejor.v) mejor = { v, gana, c, m };
      }
      if (mejor) {
        const e = explicar(area, est, mejor.c, antes, mejor.m);
        return { area, cambio: mejor.c.cambio, ...e,
          gana: Math.round(mejor.m.exacto) - Math.round(antes.exacto), nuevoTotal: Math.round(mejor.m.exacto) };
      }
    }
    return null;
  }
  function analizarAreas(M) {
    const r = {};
    for (const k in AREAS) { const w = AREAS[k].reduce((t, x) => t + PESOS[x], 0); r[k] = AREAS[k].reduce((t, x) => t + PESOS[x] * M.sub[x], 0) / w; }
    return r;
  }

  return { PESOS, NOMBRES, AREAS, NOMBRE_AREA, analizar, sugerir, encuentro, cercanas, veredicto, transicion, tension, conduccion, cadencia, motivo, frase, lista, GENERO, FUNCION: F };
})(typeof Teoria !== 'undefined' ? Teoria : require('./teoria.js'));
if (typeof module !== 'undefined') module.exports = Coach;
