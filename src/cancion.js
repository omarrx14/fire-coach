/* ───────────────────────────────────────────────────────────
   CANCIÓN: partes (intro, verso, coro…), formas, cómo se arma cada
   parte a partir de tu loop, y el coach de la canción completa.
   Cada pad de la vista Canción son 4 compases.
   ─────────────────────────────────────────────────────────── */
const Cancion = ((T, Coach) => {
  const UNIDAD = 4, MAX = 48, PASOS = UNIDAD * 16, lim = (x, a, b) => Math.max(a, Math.min(b, x)), N0 = '0'.repeat(16);
  const ROLES = ['intro', 'verso', 'verso2', 'pre', 'coro', 'coro2', 'puente', 'final'];
  const FAMILIA = { techno: 'club', acid: 'club', house: 'club', dnb: 'club', trap: 'cancion', lofi: 'cancion', invernadero: 'jardin', clasica: 'clasica' };
  // Cada género le dice a su manera a la misma parte
  const NOMBRES = {
    club: ['Intro', 'Groove', 'Groove 2', 'Subida', 'Drop', 'Drop 2', 'Break', 'Outro'],
    cancion: ['Intro', 'Verso', 'Verso 2', 'Precoro', 'Coro', 'Coro 2', 'Puente', 'Final'],
    jardin: ['Intro', 'Tema A', 'Tema A2', 'Subida', 'Tema B', 'Tema B2', 'Puente', 'Final'],
    clasica: ['Introducción', 'Tema A', 'Tema A2', 'Transición', 'Tema B', 'Tema B2', 'Episodio', 'Coda'],
  };
  const CORTOS = {
    club: ['Intro', 'Groove', 'Gro. 2', 'Subida', 'Drop', 'Drop 2', 'Break', 'Outro'], cancion: ['Intro', 'Verso', 'Verso2', 'Preco.', 'Coro', 'Coro 2', 'Puente', 'Final'],
    jardin: ['Intro', 'A', 'A2', 'Subida', 'B', 'B2', 'Puente', 'Final'], clasica: ['Intro', 'A', 'A2', 'Trans.', 'B', 'B2', 'Epis.', 'Coda'],
  };
  const nombre = (g, rol) => NOMBRES[FAMILIA[g]][ROLES.indexOf(rol)], corto = (g, rol) => CORTOS[FAMILIA[g]][ROLES.indexOf(rol)];
  // El loop con el que empiezas: en club y trap es el momento más lleno; en lo demás, el tema
  const PRINCIPAL = { club: 'coro', cancion: 'coro', jardin: 'verso', clasica: 'verso' };
  const principal = g => (g === 'lofi' ? 'verso' : PRINCIPAL[FAMILIA[g]]);

  /* ── Formas: qué partes y cuántos pads dura cada una ────── */
  const FORMAS = {
    corta: { nombre: 'Corta', nota: 'Intro, verso, coro y final', partes: 'intro1 verso2 coro2 final1' },
    pop: { nombre: 'Pop', nota: 'Verso, precoro y coro, dos veces, con puente antes del último coro', partes: 'intro1 verso2 pre1 coro2 verso2-2 pre1 coro2 puente1 coro2-3 final1' },
    club: { nombre: 'Club', nota: 'Entrada larga para mezclar, subida, drop, break y segundo drop', partes: 'intro4 verso4 pre2 coro4 puente2 pre2 coro2-4 final2' },
    crece: { nombre: 'Crece', nota: 'Las capas entran una por una hasta llenar', partes: 'intro2 verso3 verso2-3 coro4 puente1 coro2-4 final2' },
    aaba: { nombre: 'AABA', nota: 'La forma de 32 compases del jazz: tema dos veces, puente y tema', partes: 'intro1 verso2 verso2 puente2 verso2-2 final1' },
    aba: { nombre: 'ABA', nota: 'Forma ternaria: tema, contraste y regreso', partes: 'verso2 coro2 verso2-2 final1' },
    rondo: { nombre: 'Rondó', nota: 'El tema A vuelve entre cada parte nueva', partes: 'verso2 coro2 verso2 puente2 verso2-2 final1' },
  };
  const TIPICA = { techno: 'club', acid: 'crece', house: 'club', lofi: 'aaba', invernadero: 'aaba', trap: 'pop', dnb: 'club', clasica: 'aba' };
  function partes(forma, g) {
    let l = FORMAS[forma].partes.split(' ').map(x => { const m = /^(verso2|coro2)-(\d)$/.exec(x) || /^([a-z]+)(\d)$/.exec(x); return [m[1], +m[2]]; });
    if (g === 'clasica') { if (forma === 'aaba') l = l.map(([r, n]) => [r === 'puente' ? 'coro' : r, n]).filter(([r]) => r !== 'intro'); }     // en estilo clásico la B es un tema, no un puente
    return l;
  }

  /* ── Qué trae cada parte ────────────────────────────────────
     capas: batería, bajo, acordes, melodía. filas: qué filas de tu ritmo se quedan (k c h p), o un patrón nuevo.
     mel: cómo cambia tu melodía. mac: multiplica esas perillas. */
  const X = {
    club: {
      intro: { capas: '1000', filas: 'k-h-', mel: '=', mac: { Filtro: .7 } }, verso: { capas: '1110', filas: 'kch-', mel: 'aire', mac: { Filtro: .82 } }, verso2: { capas: '1111', filas: 'kchp', mel: 'aire', mac: { Filtro: .9 } },
      pre: { capas: '1010', filas: 'k-hp', mel: 'aire', mac: { Filtro: .5 } }, coro: { capas: '1111', filas: 'kchp', mel: '=' }, coro2: { capas: '1111', filas: 'kchP', mel: 'adorna', mac: { Filtro: 1.08 } },
      puente: { capas: '0011', filas: 'kchp', mel: 'aire', mac: { Filtro: .66, Reverb: 1.5 } }, final: { capas: '1100', filas: 'k-h-', mel: '=', mac: { Filtro: .7 } },
    },
    acid: {                                                                 // aquí la línea manda y lo que se mueve es el cutoff
      verso: { capas: '1101', filas: 'k-h-', mel: '=', mac: { Cutoff: .55 } }, verso2: { capas: '1101', filas: 'kchp', mel: '=', mac: { Cutoff: .75 } }, pre: { capas: '1001', filas: 'k-hp', mel: '=', mac: { Cutoff: .4 } },
      coro2: { capas: '1111', filas: 'kchp', mel: 'adorna', mac: { Cutoff: 1.25, Resonancia: 1.08 } }, puente: { capas: '0011', filas: 'kchp', mel: 'aire', mac: { Cutoff: .45 } },
    },
    dnb: { intro: { capas: '1010', filas: '--hp', mel: '=', mac: { Filtro: .7 } }, final: { capas: '1010', filas: '--hp', mel: '=', mac: { Filtro: .7 } } },
    trap: {
      intro: { capas: '0011', filas: 'kchp', mel: 'aire', mac: { Filtro: .62 } }, verso: { capas: '1110', filas: 'kco-', mel: 'aire', mac: { Filtro: .8 } }, verso2: { capas: '1101', filas: 'kchp', mel: 'aire', mac: { Filtro: .8 } },
      pre: { capas: '1011', filas: '-ch-', mel: 'aire', mac: { Filtro: .6 } }, coro: { capas: '1111', filas: 'kchp', mel: '=' }, coro2: { capas: '1111', filas: 'kchP', mel: 'adorna' }, puente: { capas: '0011', filas: 'kchp', mel: 'respuesta', mac: { Filtro: .7 } }, final: { capas: '0011', filas: 'kchp', mel: 'cierra', mac: { Filtro: .6 } },
    },
    lofi: {
      intro: { capas: '0010', filas: 'kchp', mel: '=', mac: { Filtro: .7 } }, verso: { capas: '1111', filas: 'kchp', mel: '=' }, verso2: { capas: '1111', filas: 'kchP', mel: 'cierra' }, pre: { capas: '1110', filas: 'k-h-', mel: 'aire' },
      coro: { capas: '1111', filas: 'kchp', mel: 'respuesta', mac: { Filtro: 1.08 } }, coro2: { capas: '1111', filas: 'kchP', mel: 'adorna' }, puente: { capas: '1111', filas: '-co-', mel: 'secuencia', mac: { Filtro: .85 } }, final: { capas: '0111', filas: 'kchp', mel: 'cierra', mac: { Filtro: .75 } },
    },
    jardin: {
      intro: { capas: '1100', filas: '--hp', mel: '=' }, verso: { capas: '1111', filas: 'kchp', mel: '=' }, verso2: { capas: '1111', filas: 'kchp', mel: 'cierra', mac: { 'Rocío': 1.5 } }, pre: { capas: '1110', filas: '--hp', mel: 'aire', mac: { 'Rocío': 1.6 } },
      coro: { capas: '1111', filas: 'kchp', mel: 'respuesta' }, coro2: { capas: '1111', filas: 'kchp', mel: 'adorna', mac: { 'Rocío': 1.7 } }, puente: { capas: '1011', filas: '---p', mel: 'secuencia', mac: { Sala: 1.4 } }, final: { capas: '1111', filas: '--hp', mel: 'cierra' },
    },
    clasica: {
      intro: { capas: '1110', filas: 'k-h-', mel: '=', mac: { 'Expresión': .7 } }, verso: { capas: '1111', filas: 'kchp', mel: '=' }, verso2: { capas: '1111', filas: 'kchp', mel: 'cierra' }, pre: { capas: '1111', filas: 'k-hp', mel: 'secuencia' },
      coro: { capas: '1111', filas: 'k-h-', mel: 'respuesta', mac: { 'Expresión': .85 } }, coro2: { capas: '1111', filas: 'kchp', mel: 'respuesta', mac: { 'Expresión': 1.15 } }, puente: { capas: '1111', filas: 'k-hp', mel: 'secuencia', mac: { 'Expresión': 1.2 } }, final: { capas: '1111', filas: 'k-n-', mel: 'coda', mac: { 'Expresión': .8 } },
    },
  };
  const ficha = (g, rol) => (X[g] && X[g][rol]) || (X[FAMILIA[g]] || X.club)[rol] || X.club[rol];
  // Percusión extra para la segunda vez del coro, y filas de repuesto: contratiempo, negras
  const EXTRA = { techno: '0011001000110010', house: '1000011010000110', dnb: '0011001000110011', trap: '0010000100100001', lofi: '0010000001000010' }, OFF = '0010001000100010', NEGRAS = '1000100010001000';
  function ritmoDe(b, g, filas) {
    return b.map((x, i) => { const f = filas[i]; return f === '-' ? N0 : f === 'P' ? [...x].map((v, k) => (v === '1' || (EXTRA[g] || N0)[k] === '1' ? '1' : '0')).join('') : f === 'o' ? '1010101010101010' : f === 'n' ? NEGRAS : i === 2 && f === 'h' && filas[1] === '-' && FAMILIA[g] === 'club' && g !== 'dnb' ? OFF : x; });
  }

  /* ── Progresiones para cada parte, por grados ───────────────
     Se elige la que suena distinta al loop, se encadena bien y empuja a lo que sigue. */
  const PROG = {
    menor: {
      verso: [[0, 0, 5, 6], [0, 5, 3, 4], [0, 2, 5, 6], [0, 6, 5, 6], [0, 3, 5, 4]], coro: [[5, 6, 0, 2], [0, 5, 2, 6], [5, 2, 6, 0], [0, 2, 6, 3], [5, 3, 0, 4]],
      pre: [[5, 5, 6, 6], [3, 3, 4, 4], [3, 5, 4, 4]], puente: [[5, 2, 6, 3], [3, 0, 5, 4], [3, 6, 2, 5], [5, 3, 0, 6]], final: [[0, 3, 4, 0], [5, 6, 0, 0], [3, 4, 0, 0], [0, 5, 0, 0]],
    },
    mayor: {
      verso: [[0, 5, 3, 4], [0, 3, 0, 4], [0, 2, 3, 4], [0, 1, 3, 4]], coro: [[3, 4, 0, 5], [0, 4, 5, 3], [3, 0, 4, 5], [0, 3, 5, 4]],
      pre: [[3, 3, 4, 4], [1, 1, 4, 4], [1, 2, 3, 4]], puente: [[5, 2, 3, 4], [3, 6, 2, 5, 1, 4, 0, 4], [5, 3, 0, 4], [3, 4, 2, 5]], final: [[0, 3, 4, 0], [3, 4, 0, 0], [1, 4, 0, 0]],
    },
    // Clásica: frases que establecen el tono y lo cierran; el episodio baja por el círculo de quintas
    clasicaMenor: { verso: [[0, 3, 4, 0], [0, 1, 4, 0]], coro: [[0, 1, 4, 0], [0, 3, 4, 0]], pre: [[3, 3, 4, 4], [1, 1, 4, 4]], puente: [[0, 3, 6, 2, 5, 1, 4, 4]], final: [[3, 4, 0, 0], [0, 3, 4, 0]] },
    clasicaMayor: { verso: [[0, 3, 4, 0], [0, 1, 4, 0]], coro: [[0, 1, 4, 0], [0, 3, 4, 0], [0, 5, 1, 4]], pre: [[1, 1, 4, 4], [3, 3, 4, 4]], puente: [[0, 3, 6, 2, 5, 1, 4, 4]], final: [[3, 4, 0, 0], [1, 4, 0, 0]] },
    jazz: { verso: [[1, 4, 0, 5], [0, 5, 1, 4]], coro: [[3, 2, 1, 4], [3, 4, 2, 5]], pre: [[1, 1, 4, 4]], puente: [[2, 5, 1, 4], [3, 3, 0, 5]], final: [[1, 4, 0, 0]] },     // el puente recorre el círculo de quintas: iii–vi–ii–V
  };
  const expandir = g => Array.from({ length: 16 }, (_, i) => g[Math.floor(i * g.length / 16)]);
  const esMayor = scale => T.ESCALAS[scale].int[2] === 4;
  // Acordes que en ese género suenan fuera de lugar si no los traía el loop (aumentados, y disminuidos salvo donde son comunes)
  const raro = (e, d) => { const r = T.acorde(e.key, e.scale, d, 'triada').romano; return /\+/.test(r) ? 40 : /°/.test(r) ? (e.genre === 'clasica' || e.genre === 'lofi' ? 8 : 26) : 0; };
  function elegirProg(e, rol, base, hacia, desde) {
    const clave = { verso2: 'verso', coro2: 'coro' }[rol] || rol, l = PROG[e.genre === 'lofi' ? 'jazz' : e.genre === 'clasica' ? (esMayor(e.scale) ? 'clasicaMayor' : 'clasicaMenor') : esMayor(e.scale) ? 'mayor' : 'menor'][clave]; if (!l) return null;
    let mejor = null;
    l.forEach((g, i) => {
      const steps = expandir(g), igual = e.key !== base.key ? 0 : steps.filter((d, k) => d === base.steps[k]).length / 16, m = Coach.analizar({ ...e, steps }, { sin: ['melodia', 'ritmo'], abierta: ABIERTAS.includes(rol) });
      const v = m.exacto - i * 3 - igual * 34 - Math.max(0, ...g.filter(d => !base.steps.includes(d)).map(d => raro(e, d))) + (hacia ? enlace({ ...e, steps }, hacia).v * .16 : 0) + (desde ? enlace(desde, { ...e, steps }).v * .16 : 0);
      if (!mejor || v > mejor.v) mejor = { v, steps, g };
    });
    return mejor.steps;
  }

  /* ── Melodía: la misma idea, llevada a los acordes nuevos ── */
  const enTiempo = i => i % 4 === 0, cuenta = m => m.filter(g => g >= 0).length;
  const cercaDe = (e, i, g) => (Coach.encuentro(e, i, g).dentro ? g : Coach.cercanas(e, i, g)[0]);
  // En tiempo fuerte cae en el acorde; lo demás se queda, salvo que choque. Y si el movimiento se aplastó, lo devuelve
  function acomodar(m, e, molde = m) {
    const r = m.map((g, i) => (g < 0 ? -1 : enTiempo(i) || Coach.encuentro(e, i, g).choque ? cercaDe(e, i, g) : g)); let u = -1;
    r.forEach((g, i) => { if (g < 0) return; if (u >= 0 && g === r[u] && molde[i] !== molde[u] && !enTiempo(i)) { const s = Math.sign(molde[i] - molde[u]) || 1, x = [g + s, g - s].find(q => q >= 0 && q <= 6 && !Coach.encuentro(e, i, q).choque); if (x !== undefined) r[i] = x; } u = i; });
    return r;
  }
  // Cada tiempo se mueve completo con su nota de apoyo, así el motivo conserva la forma. Donde el acorde es el mismo no toca nada
  function llevar(mel, antes, e) {
    const mismo = i => antes.key === e.key && antes.scale === e.scale && antes.ext === e.ext && antes.steps[i] === e.steps[i], r = mel.slice(); let toco = false;
    for (let c = 0; c < 16; c += 4) {
      const j = [0, 1, 2, 3].map(k => c + k).find(i => mel[i] >= 0); if (j === undefined || mismo(j)) continue;
      const k = Coach.encuentro(antes, j, mel[j]).dentro || enTiempo(j) ? cercaDe(e, j, mel[j]) - mel[j] : 0; toco = true;
      for (let i = c; i < c + 4; i++) if (mel[i] >= 0) { const x = mel[i] + k; r[i] = x < 0 || x > 6 ? mel[i] : x; }
    }
    return toco ? r.map((g, i) => (g >= 0 && !mismo(i) ? acomodar(r, e, mel)[i] : g)) : r;
  }
  // Una nota de paso donde la línea salta una tercera; si no hay, un eco en un hueco
  function adornar(m, e, max = 13) {
    const r = m.slice(); let puestas = 0;
    for (let i = 1; i < 15; i += 2) if (r[i] < 0 && r[i - 1] >= 0 && r[i + 1] >= 0 && Math.abs(r[i + 1] - r[i - 1]) === 2 && cuenta(r) < max && puestas < 2) { r[i] = (r[i + 1] + r[i - 1]) / 2; puestas++; }
    if (!puestas) {
      const i = [6, 14, 10, 2, 13, 11, 5].find(k => r[k] < 0 && r.slice(0, k).some(g => g >= 0));
      if (i !== undefined) { const a = r.slice(0, i).findLast(g => g >= 0), z = r.slice(i + 1).find(g => g >= 0) ?? a, x = [0, 1, 2, 3, 4, 5, 6].filter(q => q !== a && q !== z && Coach.encuentro(e, i, q).dentro).sort((p, q) => Math.abs(p - a) + Math.abs(p - z) - Math.abs(q - a) - Math.abs(q - z))[0]; if (x !== undefined) r[i] = x; }
    }
    return r;
  }
  function variar(como, mel, antes, e) {
    if (como === 'respuesta') return acomodar(mel.map(g => (g < 0 ? -1 : 6 - g)), e, mel.map(g => 6 - g));                 // la idea de cabeza: contesta con el contorno al revés
    if (como === 'secuencia') {                                              // el arranque del motivo baja un grado en cada acorde
      const c = cuenta(mel.slice(0, 4)) > 1 ? mel.slice(0, 4) : cuenta(mel.slice(4, 8)) > 1 ? mel.slice(4, 8) : [mel.find(g => g >= 0) ?? 2, -1, 1, 0];
      const alto = Math.max(...c), x = Array.from({ length: 16 }, (_, i) => { const g = c[i % 4]; return g < 0 || i === 15 ? -1 : lim(g + Math.min(1, 6 - alto) - (i >> 2), 0, 6); }); return acomodar(x, e, x);
    }
    if (como === 'coda') { const r = Array(16).fill(-1); [[0, 4], [4, 3], [8, 1]].forEach(([i, g]) => { r[i] = cercaDe(e, i, g); }); r[12] = 0; return r; }      // notas largas que bajan a la tónica
    const m = llevar(mel, antes, e), u = m.findLastIndex(g => g >= 0);
    if (como === 'aire') for (const i of [15, 7, 11, 3, 13, 5, 9, 1, 14, 6, 10, 2]) if (cuenta(m) > 5 && m[i] >= 0) m[i] = -1;                                   // se quedan las notas en tiempo
    if (como === 'adorna' || (como === 'cierra' && m[u] === 0)) return adornar(m, e);
    if (como === 'cierra' && u >= 0) { const p = m.slice(0, u).findLastIndex(g => g >= 0); m[u] = 0; if (p >= 8) m[p] = 1; }                                       // llega a la tónica por grado
    return m;
  }

  /* ── Armar una parte ────────────────────────────────────── */
  const CAMPOS = ['key', 'scale', 'prog', 'ext', 'inv', 'bars', 'steps', 'melody', 'drums', 'macros', 'capas', 'oct'];
  const seccion = e => Object.fromEntries(CAMPOS.map(k => [k, Array.isArray(e[k]) ? e[k].slice() : e[k]]));
  const completa = (e, s) => ({ ...e, ...s });
  // e: de dónde salen la armonía y la melodía. ritmo: de dónde salen la batería y las perillas
  function derivar(e, rol, { ritmo = e, hacia = null, desde = null, original = false } = {}) {
    const g = e.genre, f = ficha(g, rol), n = { ...e, ...seccion(e), capas: [...f.capas].map(x => x === '1') }, mac = T.GENEROS[g].macros;
    n.drums = ritmoDe(ritmo.drums, g, f.filas); n.macros = ritmo.macros.map((v, i) => lim(v * ((f.mac || {})[mac[i]] || 1), 0, 1));
    const clave = { verso2: 'verso', coro2: 'coro' }[rol] || rol, mismo = original || (g === 'acid' && !['puente'].includes(rol)) || (clave === 'intro');
    // En estilo clásico el tema B se va a la relativa mayor, o a la dominante si ya estabas en mayor; y al volver suena en la tónica
    if (g === 'clasica' && rol === 'coro') Object.assign(n, esMayor(e.scale) ? { key: (e.key + 7) % 12, scale: 'mayor' } : { key: (e.key + 3) % 12, scale: 'mayor' });
    if (g === 'clasica' && rol === 'puente' && !esMayor(e.scale)) n.scale = 'menor';                                    // el círculo de quintas pide el VII natural
    if (!mismo) { const s = elegirProg(n, rol, e, hacia, desde); if (s) { n.steps = s; n.prog = Object.keys(T.PROGRESIONES).find(k => String(T.expandir(k)) === String(s)) || e.prog; } }
    if (g === 'acid' && rol === 'puente') { n.steps = expandir(esMayor(e.scale) ? [3, 3, 4, 4] : [5, 5, 6, 6]); }
    n.melody = variar(f.mel, e.melody, e, n);
    // El propio coach la termina de afinar, solo en lo que esta parte sí trae
    const op = opciones(g, rol, n.capas); let m = n;
    if (n.capas[3]) for (let k = 0; k < 4 && Coach.analizar(m, op).area.melodia < 86; k++) { const s = Coach.sugerir(m, 'melodia', op); if (!s) break; m = { ...m, ...s.cambio }; }
    return seccion(m);
  }
  // Lo que una parte no trae a propósito no se califica ni se reclama
  const LIBRES = ['intro', 'pre', 'puente', 'final'], ABIERTAS = ['pre', 'puente'];
  function opciones(g, rol, capas) {
    if (!rol) return {};
    const libre = LIBRES.includes(rol), sin = [], verso = rol === 'verso' || rol === 'verso2';
    if (!capas[3] && (libre || (verso && (FAMILIA[g] === 'club' || g === 'trap')))) sin.push('melodia');
    if (!capas[0] && libre) sin.push('ritmo');
    if (!capas[1] && !capas[2] && (capas[0] || capas[3])) sin.push('armonia');
    if (sin.length === 3) sin.pop();
    return { sin, suave: libre || (verso && FAMILIA[g] === 'club'), abierta: ABIERTAS.includes(rol) };
  }
  // Fragmento de seguridad: una sola parte que ocupa el lugar principal
  const nueva = (e, rol = principal(e.genre)) => ({ rol, secc: { [rol]: seccion(e) }, orden: [], rellenos: true });

  function formar(e, can, forma) {
    const l = partes(forma, e.genre), c = can ? { ...can, secc: { ...can.secc, [can.rol]: seccion(e) } } : nueva(e), base = completa(e, c.secc[principal(e.genre)] || c.secc[c.rol]);
    const hechas = []; for (const rol of new Set(l.map(x => x[0]))) if (!c.secc[rol]) { c.secc[rol] = parte(base, c, rol, l); hechas.push(rol); }
    c.orden = l.flatMap(([r, n]) => Array(n).fill(r)).slice(0, MAX);
    return { can: c, hechas };
  }
  // De dónde sale una parte nueva: la segunda vez sale de la primera; lo demás, del loop principal
  function parte(base, can, rol, l = null) {
    const de = { verso2: 'verso', coro2: 'coro' }[rol], e = de && can.secc[de] ? completa(base, can.secc[de]) : base, i = l ? l.findIndex(x => x[0] === rol) : -1, vecina = k => (i >= 0 && l[k] && can.secc[l[k][0]] ? completa(base, can.secc[l[k][0]]) : null);
    return derivar(e, rol, { ritmo: base, hacia: vecina(i + 1) || base, desde: vecina(i - 1), original: !!(de && can.secc[de]) });
  }

  /* ── Lista de pads para el motor ────────────────────────── */
  function grupos(orden) {
    const r = []; orden.forEach((rol, i) => { const u = r[r.length - 1]; if (u && u.rol === rol) u.n++; else r.push({ rol, ini: i, n: 1 }); }); return r;
  }
  const cacheE = new WeakMap();                                              // la misma parte da siempre el mismo objeto, así el motor sabe cuál cambió
  function entera(e, s) { const id = [e.genre, e.bpm, e.toque].join(); let m = cacheE.get(s); if (!m || m.id !== id) { m = { id, e: { genre: e.genre, bpm: e.bpm, toque: e.toque, ...s } }; cacheE.set(s, m); } return m.e; }
  function plan(e, can) {
    const G = grupos(can.orden), de = rol => entera(e, can.secc[rol]);
    return G.flatMap((x, k) => Array.from({ length: x.n }, (_, j) => {
      const sig = G[k + 1], ant = G[k - 1], sube = x.rol === 'pre' && !!sig, e1 = de(x.rol), otra = sube ? de(sig.rol).macros : null;
      return { e: e1, rol: x.rol, pos0: j * PASOS, total: x.n * PASOS, entra: j === 0, sale: j === x.n - 1 && !!sig, ultima: j === x.n - 1 && !sig, sube, rellenos: can.rellenos,
        fuerte: !!ant && /^coro/.test(x.rol), hacia: otra && String(otra) !== String(e1.macros) ? otra : null };
    })).map(u => (u.ultima ? { ...u, sale: true } : u));
  }
  const segundos = (e, can) => can.orden.length * UNIDAD * 240 / e.bpm;

  /* ── Energía de una parte, de 0 a 100 ───────────────────── */
  function energia(e) {
    const g = e.genre, tip = T.GENEROS[g].drums.map(x => x.split('1').length - 1), n = e.drums.map(x => x.split('1').length - 1), M = k => { const i = T.GENEROS[g].macros.indexOf(k); return i < 0 ? null : e.macros[i]; };
    const fila = i => Math.min(1.25, n[i] / Math.max(2, tip[i] || 4)), notas = e.melody.filter(x => x >= 0).length, [B, J, A, L] = e.capas, mel = L ? Math.min(1.2, notas / 9) * (1 + .18 * e.oct) : 0;
    if (g === 'clasica') return lim(Math.round(100 * (.16 * (B ? fila(2) : 0) + .1 * (B ? fila(3) : 0) + .15 * (J ? fila(0) : 0) + .14 * (A ? 1 + .3 * n[1] : 0) + .27 * mel + .22 * e.macros[0])), 0, 100);
    const pesos = g === 'invernadero' ? [.24, .1, .14, .16] : [.34, .16, .16, .12], bat = B ? pesos.reduce((t, p, i) => t + p * fila(i), 0) / pesos.reduce((x, y) => x + y) : 0, brillo = M('Filtro') ?? M('Cutoff') ?? .6, extra = M('Drive') ?? M('Reese') ?? M('808') ?? M('Rocío') ?? .4;
    return lim(Math.round(100 * (.42 * bat + .17 * (J ? 1 : 0) + .12 * (A ? 1 : 0) + .16 * mel + .1 * brillo / (g === 'acid' ? .5 : 1) + .05 * extra)), 0, 100);
  }

  /* ── Enlace: cómo entra una parte en la siguiente ───────── */
  function enlace(a, b) {
    const x = a.steps[15], y = b.steps[0], ax = T.acordeDe(a, x), by = T.acordeDe(b, y);
    if (a.key === b.key && a.scale === b.scale && x === y && Coach.GENERO[a.genre].estatico) return { v: 94, tipo: 'mismo', x, y, ax, by };            // acid: quedarse en su acorde es lo suyo
    if (a.key === b.key && a.scale === b.scale && Coach.FUNCION[x] === 'D' && y === 1 && (T.tramos(b.steps)[1] || {}).d === 4) return { v: 90, tipo: 'mismo', x, y, ax, by };     // V → ii–V: la vuelta del jazz
    if (a.key === b.key && a.scale === b.scale) return x === y ? { v: Coach.FUNCION[x] === 'T' ? 78 : 60, tipo: 'igual', x, y, ax, by } : { v: Coach.transicion(x, y), tipo: 'mismo', x, y, ax, by };
    // La relativa mayor vive en la menor natural, aunque la parte esté en armónica
    const esc = T.deletrear(b.key, T.ESCALAS[b.scale].armadura || b.scale).map(n => n.pc), raiz = T.deletrear(a.key, a.scale)[x].pc, tri = T.acorde(a.key, a.scale, x, 'triada');
    if (raiz === (b.key + 7) % 12 && !tri.menor) return { v: 100, tipo: 'dominante', x, y, ax, by };
    if (tri.pcs.every(p => esc.includes(p))) return { v: 92, tipo: 'pivote', x, y, ax, by };
    return { v: [1, 2].includes(T.mod(b.key - a.key, 12)) && a.genre !== 'clasica' ? 84 : 48, tipo: 'salto', x, y, ax, by };
  }

  /* ── Coach de la canción ────────────────────────────────── */
  const PESOS = { partes: 44, forma: 16, contraste: 13, energia: 13, enlaces: 14 };
  const MEDIDORES = { partes: 'Partes', forma: 'Forma', contraste: 'Contraste', energia: 'Energía', enlaces: 'Enlaces' };
  const familia = rol => rol.replace('2', '');
  // Donde lo que se alterna son temas, y no verso contra coro, el segundo no tiene por qué sonar más fuerte
  const deTemas = g => ['clasica', 'jardin'].includes(FAMILIA[g]);
  function contraste(a, b) {
    const pasos = a.steps.filter((d, i) => d !== b.steps[i]).length / 16 * .7 + (a.key !== b.key || a.scale !== b.scale ? .4 : 0), mel = a.capas[3] !== b.capas[3] ? 1 : !a.capas[3] ? 0 : a.melody.filter((g, i) => g !== b.melody[i]).length / 16;
    const rit = a.capas[0] !== b.capas[0] ? 1 : !a.capas[0] ? 0 : Math.min(1, a.drums.reduce((t, x, f) => t + [...x].filter((v, i) => v !== b.drums[f][i]).length, 0) / 14), capas = a.capas.filter((v, i) => v !== b.capas[i]).length / 4;
    return Math.min(1, .34 * Math.min(1, pasos) + .22 * mel + .24 * rit + .5 * capas + Math.abs(energia(a) - energia(b)) / 160);
  }
  const cacheParte = new WeakMap();                                          // calificar una parte cuesta; mientras no cambie, se reusa
  function calificar(e, s, rol) {
    const id = [e.genre, e.bpm, rol].join(); let m = cacheParte.get(s); if (!m || m.id !== id) { const E = completa(e, s); m = { id, r: Coach.analizar(E, opciones(e.genre, rol, s.capas)), energia: energia(E) }; cacheParte.set(s, m); } return m;
  }
  function medir(e, can) {
    const G = grupos(can.orden), n = can.orden.length; if (!n) return { total: 0, exacto: 0, sub: { partes: 0, forma: 0, contraste: 0, energia: 0, enlaces: 0 }, G, uniones: [], por: {} };
    const E = {}, por = {}; for (const r of new Set(can.orden)) { E[r] = completa(e, can.secc[r]); por[r] = calificar(e, can.secc[r], r); }
    const club = FAMILIA[e.genre] === 'club', en = G.map(x => por[x.rol].energia), alto = Math.max(...en), bajo = Math.min(...en), seg = segundos(e, can), ini = i => G[i].ini / n;
    const partes = can.orden.reduce((t, r) => t + por[r].r.exacto, 0) / n;
    // Forma: variedad de partes, una que regresa, un final que cierra y una duración razonable
    const roles = new Set(G.map(x => familia(x.rol))), veces = {}; G.forEach(x => { veces[familia(x.rol)] = (veces[familia(x.rol)] || 0) + 1; });
    const vuelve = Object.entries(veces).some(([r, v]) => v > 1 && r !== 'pre' && r !== 'intro'), ult = E[G[G.length - 1].rol], reposa = ult.steps[15] === 0 || (club && !ult.capas[2]), dura = seg < 35 ? 35 : seg < 70 ? 78 : seg <= 400 ? 100 : 80, largos = G.filter(x => x.n > (club ? 8 : 5));
    const forma = lim(.3 * [0, 15, 58, 88, 100, 100, 100, 100][roles.size] + .26 * (vuelve ? 100 : G.length < 3 ? 20 : 48) + .26 * (reposa ? 100 : Coach.FUNCION[ult.steps[15]] === 'T' ? 70 : 38) + .18 * dura - 10 * largos.length, 0, 100);
    const uniones = G.slice(1).map((x, i) => { const a = E[G[i].rol], b = E[x.rol], k = contraste(a, b); return { i, de: G[i].rol, a: x.rol, contraste: k, enlace: a.capas[2] || a.capas[1] ? (b.capas[2] || b.capas[1] ? enlace(a, b) : null) : null }; });
    const con = uniones.length ? uniones.reduce((t, u) => t + lim(u.contraste / .3 * 100, 0, 100), 0) / uniones.length : 0;
    // Energía: el coro arriba del verso, el punto más alto pasada la mitad de camino, un valle antes de volver y una entrada que no gaste todo
    const media = r => { const l = G.map((x, i) => (familia(x.rol) === r ? en[i] : null)).filter(x => x !== null); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : null; }, eC = media('coro'), eV = media('verso'), donde = en.map((v, i) => (v >= alto - 2 ? ini(i) : -1)).filter(x => x >= 0);
    const sube = deTemas(e.genre) ? 100 : eC === null || eV === null ? 82 : lim(52 + (eC - eV) * 6, 10, 100), cima = donde.some(x => x >= .3 && x < .97) ? 100 : 55, valle = G.length < 4 ? 82 : en.some((v, i) => i > 0 && i < G.length - 1 && v <= alto - (e.genre === 'clasica' ? 5 : 15) && en.slice(i + 1).some(w => w >= v + (e.genre === 'clasica' ? 4 : 12))) ? 100 : 60, entra = en[0] <= alto - (e.genre === 'clasica' ? 3 : 12) ? 100 : roles.has('intro') || !deTemas(e.genre) ? 62 : 90;
    const enl = uniones.filter(u => u.enlace), enlaces = enl.length ? enl.reduce((t, u) => t + u.enlace.v, 0) / enl.length : uniones.length ? 88 : 0;
    const sub = { partes, forma, contraste: con, energia: G.length < 2 ? 20 : .34 * sube + .24 * cima + .24 * valle + .18 * entra, enlaces };
    let exacto = 0; for (const k in PESOS) exacto += PESOS[k] * sub[k] / 100;
    return { exacto, total: Math.round(exacto), sub, G, uniones, por, en, eC, eV, seg, vuelve, reposa, largos, roles, alto, bajo, cima, valle, entra };
  }

  const reloj = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`.replace(/:60$/, ':59');
  function consejos(e, can, M) {
    const g = e.genre, nom = r => nombre(g, r), r = [], pon = (peso, valor, texto) => r.push({ g: peso * (100 - valor) / 100, texto }), art = x => ({ Intro: 'La ', 'Introducción': 'La ', Subida: 'La ', 'Transición': 'La ', Coda: 'La ' }[x] || 'El ') + x;
    if (!M.G.length) return [{ texto: 'Tu loop ya es una canción en potencia. Elige una forma y la app arma las partes que faltan a partir de lo que tienes.' }];
    if (M.roles.size < 3) pon(16 * .3, 50, `Solo hay ${M.roles.size === 1 ? 'una parte' : 'dos partes distintas'}. Con tres o más la canción cuenta algo.`);
    if (!M.vuelve && M.G.length >= 3) pon(16 * .26, 40, 'Ninguna parte regresa. Repite una más adelante para que se quede en la memoria.');
    if (!M.reposa) { const u = can.secc[M.G[M.G.length - 1].rol]; pon(16 * .26, 38, `La canción termina en ${T.acordeDe(completa(e, u), u.steps[15]).base} y queda en el aire. Cierra en ${T.acordeDe(completa(e, u), 0).base}.`); }
    M.largos.forEach(x => pon(6, 30, `${art(nom(x.rol))} dura ${x.n * UNIDAD} compases seguidos. Córtalo con otra parte o con una variación.`));
    if (M.eC !== null && M.eV !== null && !deTemas(g) && M.eC - M.eV < 7) pon(13 * .34, M.eC > M.eV ? 60 : 25, `${art(nom('coro'))} (${Math.round(M.eC)} de energía) ${M.eC > M.eV ? 'apenas sube del' : 'no sube del'} ${nom('verso')} (${Math.round(M.eV)}). Quítale capas al ${nom('verso')} o súmaselas al ${nom('coro')}.`);
    if (M.G.length >= 4 && M.valle < 100) pon(13 * .24, 45, 'La energía nunca baja. Un momento con menos capas hace que lo que sigue pegue más.');
    if (M.entra < 90 && M.G.length > 2) pon(13 * .18, 50, 'Empieza con casi todo encendido. Si entra con menos, hay a dónde crecer.');
    M.uniones.forEach(u => {
      if (u.contraste < .2) pon(13 / M.uniones.length, 30, `De ${nom(u.de)} a ${nom(u.a)} casi no cambia nada.`);
      const k = u.enlace; if (k && k.v < 72) pon(14 / M.uniones.length, k.v, k.tipo === 'igual' ? `${art(nom(u.de))} termina en ${k.ax.base} y ${nom(u.a)} empieza igual. Con otro acorde al final se siente la entrada.` : k.tipo === 'salto' ? `De ${nom(u.de)} a ${nom(u.a)} cambia la tonalidad de golpe. Un acorde que esté en las dos la prepara.` : `De ${nom(u.de)} a ${nom(u.a)}, ${k.ax.base} va a ${k.by.base} y la tensión se desinfla.`);
    });
    const floja = Object.entries(M.por).sort((x, y) => x[1].r.total - y[1].r.total)[0]; if (floja[1].r.total < 80) pon(44 / Object.keys(M.por).length, floja[1].r.total, `${art(nom(floja[0]))} es la parte más floja (${floja[1].r.total}). ${floja[1].r.consejos.length ? floja[1].r.consejos[0].texto : ''}`.trim());
    r.sort((x, y) => y.g - x.g); const sal = r.filter(x => x.g > .3).slice(0, 4);
    if (sal.length < 2) { const u = M.uniones.filter(x => x.enlace && x.enlace.v >= 92).sort((x, y) => y.enlace.v - x.enlace.v)[0]; if (u) sal.push({ bien: true, texto: `Buen enlace: ${nom(u.de)} termina en ${u.enlace.ax.base}${u.enlace.tipo === 'pivote' ? `, que también es de ${T.nombreTono(can.secc[u.a].key, can.secc[u.a].scale)},` : ''} y entra a ${nom(u.a)} en ${u.enlace.by.base}.` }); }
    if (sal.length < 2 && M.sub.energia >= 88) sal.push({ bien: true, texto: 'La energía sube, respira y vuelve a subir.' });
    return sal;
  }
  function analizar(e, can) {
    const M = medir(e, can), sub = {}; for (const k in M.sub) sub[k] = Math.round(M.sub[k]);
    return { total: M.total, exacto: M.exacto, veredicto: M.G.length ? Coach.veredicto(M.total) : 'Sin armar', sub, consejos: consejos(e, can, M), M };
  }

  /* ── Sugerencia: prueba cambios de estructura y se queda con el que más sube ── */
  function candidatos(e, can, M) {
    const g = e.genre, r = [], nom = x => nombre(g, x), acorde = (s, d) => T.acordeDe(completa(e, s), d), con = (rol, s) => ({ ...can, secc: { ...can.secc, [rol]: { ...can.secc[rol], ...s } } });
    // Final que reposa
    if (!M.reposa) { const rol = M.G[M.G.length - 1].rol, s = can.secc[rol], ini = T.tramos(s.steps).pop().ini; r.push({ can: con(rol, { steps: s.steps.map((d, i) => (i >= ini ? 0 : d)) }), rol, texto: `${nom(rol)}: termina en ${acorde(s, 0).base}.`, porque: 'Así la canción llega a casa.', corto: `${corto(g, rol)}: ${acorde(s, 0).base}` }); }
    // Enlaces: cambia el último acorde de una parte
    const fija = s => Coach.GENERO[g].estatico && T.tramos(s.steps).length === 1;
    for (const u of M.uniones) if (u.enlace && u.enlace.v < 84 && !fija(can.secc[u.de])) {
      const s = can.secc[u.de], ini = Math.max(12, T.tramos(s.steps).pop().ini);
      for (let d = 0; d < 7; d++) if (d !== s.steps[15] && !raro(completa(e, s), d)) r.push({ can: con(u.de, { steps: s.steps.map((x, i) => (i >= ini ? d : x)) }), rol: u.de, texto: `${nom(u.de)}: termina en ${acorde(s, d).base} en vez de ${acorde(s, s.steps[15]).base}.`, porque: `Empuja mejor hacia ${nom(u.a)}, que empieza en ${u.enlace.by.base}.`, corto: `${corto(g, u.de)}: ${acorde(s, d).base}` });
      const z = can.secc[u.a], fin = Math.min(3, T.tramos(z.steps)[0].fin); if (!fija(z)) for (const d of [0, 3, 5, 1]) if (d !== z.steps[0] && !raro(completa(e, z), d)) r.push({ can: con(u.a, { steps: z.steps.map((x, i) => (i <= fin ? d : x)) }), rol: u.a, texto: `${nom(u.a)}: empieza en ${acorde(z, d).base} en vez de ${acorde(z, z.steps[0]).base}.`, porque: `Recibe mejor a ${nom(u.de)}, que termina en ${u.enlace.ax.base}.`, corto: `${corto(g, u.a)}: ${acorde(z, d).base}`, gusto: -.2 });
    }
    // Energía: quitar o sumar una capa
    if (M.eC !== null && M.eV !== null && !deTemas(g) && M.eC - M.eV < 8) {
      const CAPA = ['la batería', 'el bajo', 'los acordes', 'la melodía'];
      for (const rol of ['coro', 'coro2']) if (can.orden.includes(rol)) can.secc[rol].capas.forEach((v, i) => { if (!v) r.push({ can: con(rol, { capas: can.secc[rol].capas.map((x, k) => (k === i ? true : x)) }), rol, texto: `${nom(rol)}: enciende ${CAPA[i]}.`, porque: 'Es el momento más lleno de la canción.', corto: `${corto(g, rol)}: + capa` }); });
      for (const rol of ['verso', 'verso2']) if (can.orden.includes(rol)) { if (can.secc[rol].capas[3] && FAMILIA[g] !== 'jardin') r.push({ can: con(rol, { capas: can.secc[rol].capas.map((x, k) => (k === 3 ? false : x)) }), rol, texto: `${nom(rol)}: quita la melodía.`, porque: `Guárdala para ${nom('coro')} y se va a notar cuando entre.`, corto: `${corto(g, rol)}: − melodía`, gusto: -.3 });
        const s = can.secc[rol], d = s.drums.slice(); d[3] = N0; if (d[3] !== s.drums[3]) r.push({ can: con(rol, { drums: d }), rol, texto: `${nom(rol)}: quita la fila ${T.nombreFilas(g)[3]}.`, porque: `Así ${nom('coro')} suena más lleno.`, corto: `${corto(g, rol)}: − ${T.nombreFilas(g)[3]}` }); }
    }
    // Contraste: misma armonía en verso y coro
    if (can.secc.verso && can.secc.coro && g !== 'acid' && String(can.secc.verso.steps) === String(can.secc.coro.steps)) { const rol = principal(g) === 'coro' ? 'verso' : 'coro', otro = rol === 'verso' ? 'coro' : 'verso', E = completa(e, can.secc[rol]), s = elegirProg(E, rol, completa(e, can.secc[otro]), completa(e, can.secc[otro])); if (s) r.push({ can: con(rol, { steps: s, melody: llevar(E.melody, E, { ...E, steps: s }) }), rol, texto: `${nom(rol)}: cambia la progresión a ${[...new Set(s)].map(d => T.acorde(E.key, E.scale, d, 'triada').romano).join('–')}.`, porque: `Hoy ${nom('verso')} y ${nom('coro')} usan los mismos acordes.`, corto: `${corto(g, rol)}: acordes` }); }
    // Forma: sumar una parte que falta, o repetir una
    const suma = (rol, i, n, texto, porque) => { const c = can.secc[rol] ? can : { ...can, secc: { ...can.secc, [rol]: parte(completa(e, can.secc[principal(g)] || can.secc[can.rol]), can, rol) } }; if (can.orden.length + n <= MAX) r.push({ can: { ...c, orden: [...can.orden.slice(0, i), ...Array(n).fill(rol), ...can.orden.slice(i)] }, rol, i, n, texto, porque, corto: `+ ${corto(g, rol)}` }); }, n = can.orden.length;
    if (!M.roles.has('final')) suma('final', n, g === 'clasica' ? 1 : 1, `Agrega ${nom('final')} al final.`, 'Una canción necesita dónde aterrizar.');
    if (!M.roles.has('intro') && !deTemas(g)) suma('intro', 0, 1, `Agrega ${nom('intro')} al principio.`, 'Entrar con menos deja a dónde crecer.');
    if (!M.roles.has('coro')) { const k = can.orden.findLastIndex(x => x !== 'final') + 1; suma('coro', k, 2, `Agrega ${nom('coro')} después de ${nom(can.orden[k - 1] || 'verso')}.`, 'Falta el momento más fuerte.'); }
    if (!M.roles.has('verso')) { const k = can.orden.findIndex(x => familia(x) === 'coro' || x === 'pre'); suma('verso', Math.max(0, k), 2, `Agrega ${nom('verso')} antes de ${nom(can.orden[Math.max(0, k)] || 'coro')}.`, 'Hace falta algo que prepare lo grande.'); }
    if (M.valle < 100 && M.G.length >= 3 && !M.roles.has('puente')) { const k = can.orden.findLastIndex(x => familia(x) === 'coro'); if (k > 0) { let j = k; while (j > 0 && can.orden[j - 1] === can.orden[k]) j--; suma('puente', j, 1, `Agrega ${nom('puente')} antes de ${nom(can.orden[k])}.`, 'Bajar un momento hace que lo que sigue pegue más.'); } }
    if (!M.vuelve) { const x = [...M.G].reverse().find(q => familia(q.rol) === familia(principal(g))) || M.G.find(q => !LIBRES.includes(q.rol)); if (x) { const k = can.orden.findLastIndex(q => q !== 'final') + 1; if (can.orden[k - 1] !== x.rol) suma(x.rol, k, x.n, `Repite ${nom(x.rol)} antes del cierre.`, 'Lo que vuelve es lo que se queda.'); } }
    return r;
  }
  function sugerir(e, can) {
    if (!can || can.orden.length < 2) { const f = TIPICA[e.genre], x = formar(e, can, f); return { forma: f, can: x.can, texto: `Arma tu canción con la forma ${FORMAS[f].nombre}: ${partes(f, e.genre).map(([r]) => nombre(e.genre, r)).join(', ')}.`, porque: `Es la más común en ${T.GENEROS[e.genre].nombre}. Las partes salen de tu loop.`, corto: `Forma ${FORMAS[f].nombre}`, nuevoTotal: medir(e, x.can).total }; }
    const M = medir(e, can); let mejor = null;
    for (const c of candidatos(e, can, M)) { const m = medir(e, c.can), gana = m.exacto - M.exacto; if (gana < .5 || m.total <= M.total) continue; const v = gana + (c.gusto || 0); if (!mejor || v > mejor.v) mejor = { ...c, v, nuevoTotal: m.total }; }
    if (mejor) return mejor;
    // Si la estructura ya está, sube la parte más floja con el coach de siempre
    const [rol] = Object.entries(M.por).filter(([, x]) => x.r.total < 88).sort((x, y) => x[1].r.total - y[1].r.total)[0] || []; if (!rol) return null;
    const E = completa(e, can.secc[rol]), s = Coach.sugerir(E, undefined, opciones(e.genre, rol, E.capas)); if (!s) return null;
    const c = { ...can, secc: { ...can.secc, [rol]: seccion({ ...E, ...s.cambio }) } }, t = medir(e, c).total; if (t <= M.total) return null;
    return { can: c, rol, texto: /^Paso/.test(s.texto) ? `${nombre(e.genre, rol)}, ${s.texto[0].toLowerCase()}${s.texto.slice(1)}` : `${nombre(e.genre, rol)}. ${s.texto}`, porque: s.porque, corto: `${corto(e.genre, rol)}: ${s.corto}`, nuevoTotal: t };
  }

  /* ── Cambios que tocan toda la canción ──────────────────── */
  // Tonalidad, escala y perillas se mueven juntas en todas las partes, guardando sus diferencias
  function propagar(can, antes, ahora) {
    const dk = T.mod(ahora.key - antes.key, 12), dm = ahora.macros.map((v, i) => v - antes.macros[i]), secc = {};
    for (const r in can.secc) {
      const s = can.secc[r]; if (r === can.rol) { secc[r] = seccion(ahora); continue; }
      const x = { ...s }; if (dk) x.key = (s.key + dk) % 12; if (ahora.scale !== antes.scale && s.scale === antes.scale) x.scale = ahora.scale; if (dm.some(Boolean)) x.macros = s.macros.map((v, i) => lim(v + dm[i], 0, 1)); secc[r] = dk || dm.some(Boolean) || x.scale !== s.scale ? x : s;
    }
    return { ...can, secc };
  }
  // Lo que distingue a una canción de otra, sin contar qué parte estás viendo
  const firma = can => (can ? JSON.stringify([can.rellenos, can.orden, ROLES.filter(r => can.secc[r]).map(r => [r, ...CAMPOS.map(k => can.secc[r][k])])]) : '');
  // Una parte nueva, o rehecha, a partir del loop principal y de lo que la rodea en la línea de tiempo
  function crear(e, can, rol) {
    const c = guardarParte(can, e), base = completa(e, c.secc[principal(e.genre)] || c.secc[c.rol]);
    return { ...c, rol, secc: { ...c.secc, [rol]: parte(base, c, rol, grupos(c.orden).map(g => [g.rol, g.n])) } };
  }
  // El preset de forma que coincide con la línea de tiempo, si es alguno
  const formaDe = (g, orden) => Object.keys(FORMAS).find(f => { const l = partes(f, g).flatMap(([r, n]) => Array(n).fill(r)); return String(l) === String(orden); }) || null;
  const guardarParte = (can, e) => ({ ...can, secc: { ...can.secc, [can.rol]: seccion(e) } });

  return { UNIDAD, MAX, PASOS, ROLES, FORMAS, TIPICA, PESOS, MEDIDORES, CAMPOS, nombre, corto, principal, partes, seccion, completa, derivar, parte, opciones, nueva, formar, grupos, plan, segundos, reloj, energia, enlace, contraste, medir, analizar, sugerir, propagar, guardarParte, firma, crear, formaDe };
})(typeof Teoria !== 'undefined' ? Teoria : require('./teoria.js'), typeof Coach !== 'undefined' ? Coach : require('./coach.js'));
if (typeof module !== 'undefined') module.exports = Cancion;
