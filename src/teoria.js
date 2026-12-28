/* ───────────────────────────────────────────────────────────
   TEORÍA: escalas, ortografía por tonalidad, acordes, voces
   y los datos exactos del handoff (progresiones y géneros).
   ─────────────────────────────────────────────────────────── */
const Teoria = (() => {
  const mod = (n, m) => ((n % m) + m) % m;
  const LETRAS = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];

  // "armadura" indica con qué escala se decide la ortografía de la tónica:
  // la armónica y la melódica llevan la armadura de la menor natural.
  const ESCALAS = {
    mayor:     { nombre: 'Mayor',          tono: 'mayor',          int: [0, 2, 4, 5, 7, 9, 11] },
    menor:     { nombre: 'Menor natural',  tono: 'menor',          int: [0, 2, 3, 5, 7, 8, 10] },
    armonica:  { nombre: 'Menor armónica', tono: 'menor armónica', int: [0, 2, 3, 5, 7, 8, 11], armadura: 'menor' },
    melodica:  { nombre: 'Menor melódica', tono: 'menor melódica', int: [0, 2, 3, 5, 7, 9, 11], armadura: 'menor' },
    dorica:    { nombre: 'Dórica',         tono: 'dórico',         int: [0, 2, 3, 5, 7, 9, 10] },
    frigia:    { nombre: 'Frigia',         tono: 'frigio',         int: [0, 1, 3, 5, 7, 8, 10] },
    lidia:     { nombre: 'Lidia',          tono: 'lidio',          int: [0, 2, 4, 6, 7, 9, 11] },
    mixolidia: { nombre: 'Mixolidia',      tono: 'mixolidio',      int: [0, 2, 4, 5, 7, 9, 10] },
  };

  const PROGRESIONES = {
    epica:    { nombre: 'Épica',    grados: [0, 5, 2, 6] },
    pop:      { nombre: 'Pop',      grados: [0, 4, 5, 3] },
    jazz:     { nombre: 'Jazz',     grados: [1, 4, 0, 5] },
    andaluza: { nombre: 'Andaluza', corto: 'Andal.', grados: [0, 6, 5, 4] },
    cadencia: { nombre: 'Cadencia', corto: 'Cad.',   grados: [0, 3, 4, 0] },
    groove:   { nombre: 'Groove',   grados: [0, 3, 0, 6] },
    canon:    { nombre: 'Canon',    grados: [0, 4, 5, 2, 3, 0, 3, 4] },
    pedal:    { nombre: 'Pedal',    grados: [0] },                          // agregada: un solo acorde, como pide el acid
  };

  const EXTENSIONES = {
    triada:  { nombre: 'Tríada',  corto: '3',  grados: [0, 2, 4] },
    septima: { nombre: 'Séptima', corto: '7',  grados: [0, 2, 4, 6] },
    novena:  { nombre: 'Novena',  corto: '9',  grados: [0, 2, 4, 6, 8] },
    add9:    { nombre: 'Add9',    corto: '+9', grados: [0, 2, 4, 8] },
    sus4:    { nombre: 'Sus4',    corto: 's4', grados: [0, 3, 4] },
  };

  const FILAS = ['Kick', 'Caja', 'Hats', 'Percusión'], TOQUE = ['Swing', 'Humano', 'Acento', 'Largo'];
  const b16 = s => s.split(' ');

  /* Datos del handoff. "bars" es cuántos compases dura la frase
     (agregado a la v4: con 1 va igual que antes) y "toque" es cómo lo
     toca una mano: swing, humanización, acento y largo de las notas. */
  const GENEROS = {
    techno: {
      nombre: 'Techno', bpm: 132, rango: [125, 140], key: 2, scale: 'menor', prog: 'epica', ext: 'triada', bars: 2,
      macros: ['Drive', 'Filtro', 'Delay', 'Reverb'], valores: [.35, .62, .38, .3], toque: [0, .08, .5, .5],
      melody: [0,-1,-1,2,-1,-1,3,-1,0,-1,-1,2,-1,4,-1,3],
      drums: b16('1000100010001000 0000100000001000 0010001000100010 0001001000010010'),
    },
    acid: {
      nombre: 'Acid', bpm: 128, rango: [120, 138], key: 9, scale: 'menor', prog: 'pedal', ext: 'triada', bars: 1,
      macros: ['Cutoff', 'Resonancia', 'Envolvente', 'Distorsión'], valores: [.36, .7, .58, .35], toque: [0, .06, .5, .5],
      melody: [0,0,-1,2,0,-1,6,0,-1,0,3,4,-1,0,6,1],
      drums: b16('1000100010001000 0000100000001000 0010001000100011 1001001000110010'),
      filas: ['Kick', 'Clap', 'Hats', 'Acento'], octava: -2,
    },
    house: {
      nombre: 'House', bpm: 124, rango: [118, 128], key: 5, scale: 'menor', prog: 'groove', ext: 'septima', bars: 2,
      macros: ['Groove', 'Filtro', 'Chorus', 'Reverb'], valores: [.4, .72, .45, .3], toque: [0, .15, .5, .5],
      melody: [4,-1,3,-1,2,-1,3,4,-1,3,-1,2,-1,-1,1,-1],
      drums: b16('1000100010001000 0000100000001000 0010001000100010 1000001010000010'),
    },
    lofi: {
      nombre: 'Lo-fi Jazz', bpm: 80, rango: [68, 92], key: 5, scale: 'mayor', prog: 'jazz', ext: 'novena', bars: 2,
      macros: ['Vinilo', 'Tape', 'Filtro', 'Sala'], valores: [.45, .4, .62, .3], toque: [.54, .45, .5, .5],
      melody: [2,-1,4,-1,3,-1,2,-1,1,-1,2,-1,0,-1,-1,-1],
      drums: b16('1000001000100000 0000100000001000 1010101010101010 0000000000000000'),
    },
    invernadero: {
      nombre: 'Invernadero', bpm: 104, rango: [84, 118], key: 3, scale: 'mayor', prog: 'canon', ext: 'septima', bars: 4,
      macros: ['Glide', 'Vibrato', 'Rocío', 'Sala'], valores: [.45, .4, .4, .4], toque: [.13, .3, .5, .5],
      melody: [2,4,3,1,2,0,1,-1,0,2,4,-1,5,3,1,-1],
      drums: b16('1000001010000000 0000100000001000 1010101010101010 0001001000010010'),
      filas: ['Kick', 'Caja', 'Shaker', 'Gotas'],
    },
    trap: {
      nombre: 'Trap', bpm: 140, rango: [130, 160], key: 6, scale: 'armonica', prog: 'andaluza', ext: 'triada', bars: 2,
      macros: ['808', 'Roll', 'Filtro', 'Delay'], valores: [.6, .5, .7, .3], toque: [0, .12, .5, .5],
      melody: [0,-1,-1,0,-1,6,-1,-1,5,-1,-1,4,-1,-1,3,-1],
      drums: b16('1000001000100000 0000100000001000 1110111011101111 0000000000000000'),
    },
    dnb: {
      nombre: 'Drum & Bass', bpm: 174, rango: [168, 180], key: 7, scale: 'menor', prog: 'epica', ext: 'septima', bars: 4,
      macros: ['Reese', 'Filtro', 'Chop', 'Reverb'], valores: [.5, .66, .3, .32], toque: [.065, .15, .5, .5],
      melody: [0,-1,2,-1,3,-1,2,0,-1,2,-1,4,-1,3,2,-1],
      drums: b16('1000000010100000 0000100000001000 1111111111111111 0010001000100010'),
    },
    clasica: {
      nombre: 'Clásica pura', bpm: 72, rango: [54, 112], key: 2, scale: 'armonica', prog: 'cadencia', ext: 'triada', bars: 2,
      macros: ['Expresión', 'Rubato', 'Sala', 'Pedal'], valores: [.55, .3, .45, .7], toque: [.22, .35, .5, .5],
      melody: [4,3,2,3,4,-1,3,2,1,2,3,-1,4,-1,0,-1],
      drums: b16('1000000010000000 0000000000000000 1010101010101010 1000100010001000'),
      filas: ['Pedal', 'Acento', 'Arpegio', 'Pulso'], perillas: ['Arpegiado', 'Humano', 'Acento', 'Largo'],
    },
  };

  /* ── Ortografía ─────────────────────────────────────────── */
  const alteracion = n => (n > 0 ? '♯'.repeat(n) : '♭'.repeat(-n));

  function escribir(letra, alt, intervalos) {
    const tonica = NATURAL[letra] + alt;
    return intervalos.map((s, k) => {
      const l = (letra + k) % 7;
      const natural = NATURAL[l] + 12 * Math.floor((letra + k) / 7);
      const a = tonica + s - natural;
      return { nombre: LETRAS[l] + alteracion(a), pc: mod(tonica + s, 12), alt: a };
    });
  }

  const cache = new Map();
  // Con menos alteraciones gana; si empatan, la forma del handoff (Do♯, Mi♭, Fa♯, La♭, Si♭).
  const EMPATE = { 1: 1, 3: -1, 6: 1, 8: -1, 10: -1 };
  function deletrear(key, scale) {
    const id = key + scale;
    if (cache.has(id)) return cache.get(id);
    const e = ESCALAS[scale];
    const firma = ESCALAS[e.armadura || scale].int;
    const opciones = [];
    for (let l = 0; l < 7; l++) {
      const a = mod(key - NATURAL[l] + 6, 12) - 6;
      const blanca = NATURAL.includes(key);
      if (blanca ? a !== 0 : Math.abs(a) !== 1) continue;
      const costo = escribir(l, a, firma).reduce((t, n) => t + Math.abs(n.alt), 0);
      opciones.push({ l, a, costo: costo - (EMPATE[key] === a ? .5 : 0) });
    }
    opciones.sort((x, y) => x.costo - y.costo);
    const notas = escribir(opciones[0].l, opciones[0].a, e.int);
    cache.set(id, notas);
    return notas;
  }
  const nombreTonica = (key, scale) => deletrear(key, scale)[0].nombre;
  const nombreTono = (key, scale) => nombreTonica(key, scale) + ' ' + ESCALAS[scale].tono;

  /* ── Acordes por grado ──────────────────────────────────── */
  const ROMANO = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const FUNCION = ['T', 'S', 'T', 'S', 'D', 'T', 'D'];
  const NOMBRE_FUNCION = { T: 'Tónica', S: 'Subdominante', D: 'Dominante' };

  const semitono = (scale, k) => ESCALAS[scale].int[k % 7] + 12 * Math.floor(k / 7);

  function sufijo(t, ext) {
    const base = t[3] === 3 ? (t[5] === 6 ? '°' : 'm') : (t[5] === 8 ? '+' : '');
    const nueve = { 13: '♭9', 14: '9', 15: '♯9' }[t[9]];
    if (ext === 'triada') return base;
    if (ext === 'add9') return `${base} add${nueve}`;
    if (ext === 'sus4') {
      const cuarta = { 4: 'sus♭4', 5: 'sus4', 6: 'sus♯4' }[t[4]];
      return cuarta + ({ 6: '♭5', 8: '♯5' }[t[5]] || '');
    }
    const siete = {
      '4,7,11': 'maj7', '4,7,10': '7', '3,7,10': 'm7', '3,6,10': 'ø7', '3,6,9': '°7',
      '3,7,11': 'm maj7', '4,8,11': 'maj7♯5', '4,8,10': '7♯5',
    }[[t[3], t[5], t[7]].join()];
    if (ext === 'septima') return siete;
    return nueve === '9' ? siete.replace('7', '9') : siete + nueve;
  }

  const cacheAcorde = new Map();
  function acorde(key, scale, d, ext, inv = 0) {
    const id = [key, scale, d, ext, inv].join();
    if (cacheAcorde.has(id)) return cacheAcorde.get(id);
    const esc = deletrear(key, scale);
    const rel = x => semitono(scale, d + x) - semitono(scale, d);
    const t = { 3: rel(2), 4: rel(3), 5: rel(4), 7: rel(6), 9: rel(8) };
    const grados = EXTENSIONES[ext].grados.map(x => (d + x) % 7);
    const menor = t[3] === 3;
    const bajo = grados[inv];
    const r = {
      d, grados, bajo,
      romano: (menor ? ROMANO[d].toLowerCase() : ROMANO[d]) + (menor && t[5] === 6 ? '°' : t[5] === 8 ? '+' : ''),
      nombre: esc[d].nombre + sufijo(t, ext) + (inv ? '/' + esc[bajo].nombre : ''),
      base: esc[d].nombre + sufijo(t, ext),
      notas: grados.map(g => esc[g].nombre),
      pcs: grados.map(g => esc[g].pc),
      funcion: FUNCION[d],
      menor,
    };
    cacheAcorde.set(id, r);
    return r;
  }
  const acordeDe = (est, d) => acorde(est.key, est.scale, d, est.ext, est.inv);

  const expandir = prog => {
    const g = PROGRESIONES[prog].grados, n = 16 / g.length;
    return Array.from({ length: 16 }, (_, i) => g[Math.floor(i / n)]);
  };

  /* ── Tiempo ─────────────────────────────────────────────────
     La frase son 16 pasos de acordes y melodía, siempre alineados, y dura
     1, 2 o 4 compases (est.bars). El ritmo es un compás de 16 que se repite. */
  const tramos = steps => {                                                // cada acorde con el paso donde empieza y donde termina
    const r = []; steps.forEach((d, i) => { if (!i || d !== steps[i - 1]) r.push({ d, ini: i, fin: i }); else r[r.length - 1].fin = i; }); return r;
  };
  const largo = est => 16 * est.bars;
  const pasoFrase = (est, abs) => Math.floor(mod(abs, largo(est)) / est.bars);
  function pasosHastaCambio(est, abs) {
    const T = largo(est), d = est.steps[pasoFrase(est, abs)];
    let n = 1;
    while (n < T && est.steps[pasoFrase(est, abs + n)] === d) n++;
    return n;
  }

  /* ── Alturas reales (MIDI) ──────────────────────────────── */
  const tonicaMelodia = key => (key <= 5 ? 72 : 60) + key;
  const notaMelodia = (est, g) => tonicaMelodia(est.key) + ESCALAS[est.scale].int[g] + 12 * ((GENEROS[est.genre].octava || 0) + (est.oct || 0));

  /* Conducción de voces: la mano derecha se mueve lo menos posible y evita
     quintas y octavas paralelas; el bajo define la inversión. */
  function posiciones(pcs, lo, hi) {
    const r = [];
    for (let giro = 0; giro < pcs.length; giro++) {
      const orden = pcs.slice(giro).concat(pcs.slice(0, giro));
      for (let n = lo; n <= hi; n++) {
        if (mod(n, 12) !== orden[0]) continue;
        const v = [n];
        for (let k = 1; k < orden.length; k++) {
          let m = v[k - 1] + 1;
          while (mod(m, 12) !== orden[k]) m++;
          v.push(m);
        }
        if (v[v.length - 1] <= hi) r.push(v);
      }
    }
    return r;
  }
  function vocesSuperiores(est, d) {
    const a = acordeDe(est, d), esc = deletrear(est.key, est.scale);
    let g = a.grados;
    if (est.ext === 'novena') g = g.filter(x => x !== a.bajo);          // el bajo ya la tiene
    else if (est.ext === 'triada' && !est.inv && d === 6 && ESCALAS[est.scale].int[6] === 11)
      g = [g[1], g[2], g[1]];                                          // no duplicar la sensible
    return g.map(x => esc[x].pc);
  }
  const cacheVoces = new Map();                                            // en modo canción se alternan varias secciones
  function voces(est) {
    const id = [est.genre, est.key, est.scale, est.ext, est.inv, est.steps].join();
    if (cacheVoces.has(id)) return cacheVoces.get(id);
    const clasica = est.genre === 'clasica';
    const centro = clasica ? 60 : 62, lo = centro - 10, hi = centro + 13;
    const bajoLo = clasica ? 33 : 28, bajoHi = bajoLo + 13;
    const esc = deletrear(est.key, est.scale);
    const media = v => v.reduce((x, y) => x + y, 0) / v.length;
    const tramos = [];
    est.steps.forEach((d, i) => { if (!i || d !== est.steps[i - 1]) tramos.push(d); });

    // Todas las posiciones posibles de cada acorde, con lo que cuesta alejarse del centro
    const estados = tramos.map(d => {
      const pc = esc[acordeDe(est, d).bajo].pc;
      const pcs = vocesSuperiores(est, d).slice().sort((x, y) => x - y)
        .filter((x, i, t) => i === t.indexOf(x) || est.ext === 'triada');
      const r = [];
      for (let bajo = bajoLo; bajo <= bajoHi; bajo++) if (mod(bajo, 12) === pc)
        for (const notas of posiciones(pcs, lo, hi))
          r.push({ bajo, notas, c: Math.abs(media(notas) - centro) * .35 + Math.abs(bajo - bajoLo - 7) * .12 });
      return r;
    });
    const paso = (p, q) => {
      let c = Math.abs(q.bajo - p.bajo) * .4;
      if (p.notas.length === q.notas.length) q.notas.forEach((n, i) => { c += Math.abs(n - p.notas[i]); });
      else c += Math.abs(media(q.notas) - media(p.notas)) * q.notas.length;
      const A = [p.bajo, ...p.notas], B = [q.bajo, ...q.notas], n = Math.min(A.length, B.length);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const ia = mod(A[j] - A[i], 12);
        if ((ia === 0 || ia === 7) && ia === mod(B[j] - B[i], 12) && A[i] !== B[i]) c += clasica ? 12 : 1.5;
      }
      return c;
    };
    // Camino cíclico más corto: el último acorde también tiene que volver bien al primero
    const N = tramos.length;
    const cruce = estados.map((e, k) => e.map(p => estados[(k + 1) % N].map(q => paso(p, q))));
    let mejor = { c: Infinity };
    estados[0].forEach((_, ini) => {
      let costo = estados[0].map((e, i) => (i === ini ? e.c : Infinity));
      const origen = [];
      for (let k = 1; k < N; k++) {
        const o = [];
        costo = estados[k].map((q, j) => {
          let m = Infinity, de = 0;
          costo.forEach((c, i) => { const x = c + cruce[k - 1][i][j]; if (x < m) { m = x; de = i; } });
          o.push(de);
          return m + q.c;
        });
        origen.push(o);
      }
      costo.forEach((c, i) => {
        const total = c + (N > 1 ? cruce[N - 1][i][ini] : 0);
        if (total < mejor.c) mejor = { c: total, fin: i, origen };
      });
    });
    const ruta = [];
    for (let k = N - 1, i = mejor.fin; k >= 0; k--) {
      ruta[k] = { bajo: estados[k][i].bajo, notas: estados[k][i].notas };
      if (k) i = mejor.origen[k - 1][i];
    }
    let t = -1;
    const v = est.steps.map((d, i) => { if (!i || d !== est.steps[i - 1]) t++; return ruta[t]; });
    if (cacheVoces.size > 400) cacheVoces.clear(); cacheVoces.set(id, v);
    return v;
  }

  /* ── Estado inicial de un género ────────────────────────── */
  function preset(genre) {
    const g = GENEROS[genre];
    return {
      genre, key: g.key, scale: g.scale, prog: g.prog, ext: g.ext, inv: 0, bpm: g.bpm, bars: g.bars,
      steps: expandir(g.prog), sel: 0, melody: g.melody.slice(), melSel: 0, drums: g.drums.slice(),
      macros: g.valores.slice(), toque: g.toque.slice(), capas: [true, true, true, true], oct: 0,
    };
  }
  const nombreFilas = genre => GENEROS[genre].filas || FILAS, nombreToque = genre => GENEROS[genre].perillas || TOQUE;
  // Las cuatro capas, en el orden de los botones SOLO. Clásica pura no tiene batería: ahí es la mano que acompaña
  const nombreCapas = genre => [genre === 'clasica' ? 'Arpegio' : 'Batería', 'Bajo', 'Acordes', 'Melodía'];

  return {
    mod, ESCALAS, PROGRESIONES, EXTENSIONES, GENEROS, FUNCION, NOMBRE_FUNCION,
    deletrear, nombreTonica, nombreTono, acorde, acordeDe, expandir, tramos, largo, pasoFrase, pasosHastaCambio,
    notaMelodia, tonicaMelodia, voces, preset, nombreFilas, nombreToque, nombreCapas,
  };
})();
if (typeof module !== 'undefined') module.exports = Teoria;
