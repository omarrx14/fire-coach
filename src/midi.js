/* ───────────────────────────────────────────────────────────
   MIDI: escribe la canción en un archivo .mid.
   No vuelve a componer nada: corre el mismo secuenciador del motor de
   sonido, pero en papel, así que sale lo mismo que se oye.
   ─────────────────────────────────────────────────────────── */
const Midi = ((T, Sonido, Sintesis) => {
  const PPQ = 480, TICS = PPQ / 4;                                          // tics por dieciseisavo
  // Instrumentos General MIDI (desde 0), para que suene cercano al abrirlo: acordes, bajo, melodía
  const GM = {
    techno: [81, 38, 80], acid: [81, 39, 38], house: [5, 38, 12], lofi: [4, 33, 11], invernadero: [50, 38, 80], trap: [89, 39, 14], dnb: [89, 39, 81], clasica: [0, 0, 0],
  };
  // Lo que en el sintetizador es un golpe corto también va corto en el papel (segundos)
  const CORTO = { acordes: { techno: .2, acid: .12, house: .24 }, bajo: { techno: .11, acid: .13, house: .19, invernadero: .13 } };
  const PALMA = ['techno', 'acid', 'house'], ABIERTO = 46, CERRADO = 42;
  const PERC = { techno: 37, lofi: 37, trap: 56, dnb: 51 };                 // aro, aro, cencerro, ride

  // op.exacto: a la rejilla, sin swing ni humanización. op.plan: la canción completa, como la arma Cancion.plan
  function tocarEnPapel(est, mudasFila, { plan = null, exacto = false } = {}) {
    const G = est.genre, E = Sonido.ESTILO[G], paso = 15 / est.bpm, notas = { acordes: [], bajo: [], melodia: [], bateria: [], pulso: [], gotas: [], rocio: [] };
    const quieto = { gain: { setTargetAtTime() {}, cancelScheduledValues() {} } }, m = Object.create(Sonido.Motor.prototype);
    // En papel un dieciseisavo dura 1. "seg" pasa los segundos del toque humano a esa medida, y el rubato no se escribe: el archivo va a tempo
    const enPapel = e => ({ ...e, bpm: 15, toque: exacto ? [0, 0, e.toque[2], e.toque[3]] : e.toque });
    Object.assign(m, { est: enPapel(est), genero: G, r: Sintesis.azar(3), mudas: [false, false, false, false], mudasFila, arpegio: 0, agacha: quieto, agachaBajo: quieto, compuerta: quieto, seg: exacto ? 0 : 1 / paso, recto: exacto, crece: 1,
      pistas: ['acordes', 'bajo', 'melodia', 'pulso'], kit: PALMA.includes(G) ? [1, 1, 1, 1, 1] : [1, 1, 1, 1], duracion: () => 1, choque() { notas.bateria.push({ t: this.ahora, dur: 4, n: 49, vel: .72, fila: 5 }); }, barrido() {} });
    const L = () => 4 ** (m.est.toque[3] - .5); Object.defineProperty(m, 'L', { get: L });
    const largo = (pista, dur) => { const c = CORTO[pista] && CORTO[pista][G]; return c ? Math.min(dur, Math.max(.25, Math.round(c * L() / paso * 4) / 4)) : dur * Math.min(1, L()); };
    m.acorde = (v, t, dur, vel) => { const abre = G === 'clasica' && !exacto ? (.003 + m.est.toque[0] * .046) / paso : 0; v.notas.forEach((n, i) => notas.acordes.push({ t: t + i * abre, dur: largo('acordes', dur), n, vel })); };
    m.bajo = (n, t, dur, vel) => { notas.bajo.push({ t, dur: largo('bajo', dur), n, vel }); if (G === 'clasica' && n - 12 >= 24) notas.bajo.push({ t, dur, n: n - 12, vel: vel * .85 }); };
    m.nota = (n, t, dur, vel) => notas.melodia.push({ t, dur: G === 'clasica' ? dur : dur * L(), n, vel });
    m.muestreado = (inst, n, t, dur, vel, destino) => notas[destino].push({ t, dur, n, vel });
    m.fm = (n, t, vel) => notas.rocio.push({ t, dur: 1, n, vel });
    m.golpe = (i, t, vel, tasa = 1) => {
      if (G === 'invernadero' && i === 3) return notas.gotas.push({ t, dur: .5, n: Math.round(69 + 12 * Math.log2(700 * tasa / 440)), vel: vel * 1.5 });
      const n = i === 0 ? 36 : i === 1 ? (PALMA.includes(G) ? 39 : 38) : i === 2 ? (G === 'invernadero' ? 70 : CERRADO) : i === 4 ? ABIERTO
        : G === 'house' ? (tasa > 1.2 ? 62 : tasa < .9 ? 64 : 63) : PERC[G] || 37;
      notas.bateria.push({ t, dur: .5, n, vel: Math.min(1, vel / [1, .8, E.hat, .5, E.hat][i]) * .9, fila: i });
    };
    // La línea 303: acento = más fuerte; slide = la nota se encima con la siguiente (ligado)
    m.acido = (i, t, D) => {
      const e = m.est, g = e.melody[i]; if (g < 0) return;
      const acento = e.drums[3][i] === '1' && !mudasFila[3], liga = i % 2 === 0 && e.melody[i + 1] >= 0, A = e.toque[2] * 2;
      notas.melodia.push({ t, dur: liga ? D + .12 : D * Math.min(.98, .62 * L()), n: T.notaMelodia(e, g), vel: Math.min(1, Math.max(.1, .8 + (acento ? .17 : -.14) * A)) });
    };
    if (!plan) { for (let abs = 0; abs < T.largo(est); abs++) { m.ahora = abs; m.programar(abs, abs); } return { notas, fin: T.largo(est) }; }
    const papeles = new Map(), de = e => { if (!papeles.has(e)) papeles.set(e, enPapel(e)); return papeles.get(e); };
    plan.forEach((U, u) => { const e = de(U.e); for (let abs = 0; abs < 64; abs++) { m.est = e; m.ahora = u * 64 + abs; m.programar(abs % T.largo(e), m.ahora, { ...U, e, pos: U.pos0 + abs }); } });
    const u = plan[plan.length - 1], fin = plan.length * 64; m.ahora = fin; m.cierre({ ...u, e: de(u.e) }, fin); return { notas, fin: fin + 16 };
  }

  // Acomoda al tic, corta los encimes de la misma nota y no deja nada fuera del loop
  function limpiar(l, fin, mono, exacto) {
    const r = l.map(x => {
      const e = Math.round(x.t), t = exacto && Math.abs(x.t - e) < .03 ? e : x.t, a = Math.min(fin - 12, Math.max(0, Math.round(t * TICS)));
      return { a, b: Math.min(fin, a + Math.max(12, Math.round(x.dur * TICS))), n: x.n, v: Math.max(1, Math.min(127, Math.round(x.vel * 127))), fila: x.fila };
    }).sort((x, y) => x.a - y.a || x.n - y.n);
    const sal = [];
    r.forEach((x, i) => {
      const sig = r.slice(i + 1).find(y => (mono ? y.a > x.a : y.n === x.n)); if (sig && sig.a === x.a) return;     // repetida exacta
      if (sig && sig.a < x.b) x.b = sig.a; if (x.b > x.a) sal.push(x);
    });
    return sal;
  }

  /* Pistas listas para escribir. op.acordes: 'suena' | 'sostenidos'; op.bateria: 'fpc' | 'canales'; op.tiempo: 'suena' | 'rejilla'; op.plan: la canción */
  function pistas(est, { mudasFila = [false, false, false, false], acordes = 'suena', bateria = 'fpc', tiempo = 'suena', plan = null } = {}) {
    const exacto = tiempo === 'rejilla', G = est.genre, { notas: N, fin: pasos } = tocarEnPapel(est, mudasFila, { plan, exacto }), fin = pasos * TICS, [pA, pB, pM] = GM[G], r = [], filas = T.nombreFilas(G), C = plan ? [true, true, true, true] : est.capas;
    if (acordes === 'sostenidos') {
      N.acordes = plan ? N.acordes.filter(x => x.t >= pasos - 16) : [];       // en la canción se conserva el acorde final
      const pone = (e, t0) => { const v = T.voces(e); for (const x of T.tramos(e.steps)) v[x.ini].notas.forEach(n => N.acordes.push({ t: t0 + x.ini * e.bars, dur: (x.fin - x.ini + 1) * e.bars, n, vel: .72 })); };
      if (plan) plan.forEach((U, u) => { if (U.e.capas[2]) for (let k = 0; k < 64; k += T.largo(U.e)) pone(U.e, u * 64 + k); }); else pone(est, 0);
    }
    const pon = (nombre, l, programa, mono) => { const x = limpiar(l, fin, mono, exacto); if (x.length) r.push({ nombre, notas: x, programa }); };
    if (C[2]) pon('Acordes', N.acordes, pA);
    if (C[1]) pon('Bajo', N.bajo, pB, G !== 'clasica');
    if (C[3]) pon(G === 'acid' ? 'Línea 303' : 'Melodía', N.melodia, pM);
    if (C[0]) {
      pon('Arpegio y pulso', N.pulso, 0); pon('Gotas', N.gotas, 112); pon('Rocío', N.rocio, 10);
      if (bateria === 'fpc') { const x = limpiar(N.bateria, fin, false, exacto); if (x.length) r.push({ nombre: 'Batería', notas: x, bateria: true }); }
      else for (const f of [0, 1, 2, 4, 3, 5]) {                            // un canal por golpe, en C5, donde los samplers suenan a su tono
        const x = limpiar(N.bateria.filter(y => y.fila === f).map(y => ({ ...y, n: 60 })), fin, false, exacto); if (x.length) r.push({ nombre: f === 4 ? 'Hat abierto' : f === 5 ? 'Platillo' : filas[f], notas: x, programa: 115 });
      }
    }
    let c = 0; r.forEach(p => { if (p.bateria) p.canal = 9; else { if (c === 9) c++; p.canal = c++; } });
    return { pistas: r, fin };
  }

  /* ── Escritura del archivo ──────────────────────────────── */
  const ascii = s => s.replace(/♯/g, ' sostenido').replace(/♭/g, ' bemol').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '');
  const vlq = n => { const r = [n & 0x7f]; while (n >>= 7) r.unshift(n & 0x7f | 0x80); return r; };
  const texto = (tipo, s) => { const b = [...ascii(s)].map(c => c.charCodeAt(0)); return [0xff, tipo, ...vlq(b.length), ...b]; };
  const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255];
  const trozo = ev => {                                                     // eventos {t, o, b}: ordena, pasa a tiempos relativos y cierra
    ev.sort((x, y) => x.t - y.t || x.o - y.o); let t = 0; const r = [];
    for (const e of ev) { r.push(...vlq(e.t - t), ...e.b); t = e.t; }
    return [0x4d, 0x54, 0x72, 0x6b, ...u32(r.length), ...r];
  };
  // Armadura solo en mayor y menor; los modos no tienen una estándar en el formato
  function armadura(est) {
    const e = T.ESCALAS[est.scale], base = est.scale === 'mayor' ? 'mayor' : ['menor', 'armonica', 'melodica'].includes(est.scale) ? 'menor' : null; if (!base) return null;
    const n = T.deletrear(est.key, base).reduce((s, x) => s + x.alt, 0); return Math.abs(n) <= 7 ? [0xff, 0x59, 2, n & 0xff, e === T.ESCALAS.mayor ? 0 : 1] : null;
  }
  function archivo(est, op) {
    const { pistas: P, fin } = pistas(est, op), plan = op && op.plan, us = Math.round(60e6 / est.bpm), firma = armadura(plan ? plan[0].e : est), cierre = { t: fin, o: 9, b: [0xff, 0x2f, 0] };
    const guia = [{ t: 0, o: 0, b: texto(3, `Akai Fire Composer: ${T.GENEROS[est.genre].nombre} en ${T.nombreTono(est.key, est.scale)}`) }, { t: 0, o: 1, b: [0xff, 0x51, 3, us >> 16 & 255, us >> 8 & 255, us & 255] }, { t: 0, o: 1, b: [0xff, 0x58, 4, 4, 2, 24, 8] }];
    if (firma) guia.push({ t: 0, o: 1, b: firma });
    // Marcador al empezar cada parte, y la armadura cuando cambia de tono
    if (plan) { let antes = String(firma); plan.forEach((U, u) => { if (!U.entra) return; const t = u * 64 * TICS, f = armadura(U.e); guia.push({ t, o: 1, b: texto(6, U.nombre || U.rol) }); if (f && String(f) !== antes) { guia.push({ t, o: 1, b: f }); antes = String(f); } }); }
    const trozos = [trozo([...guia, { ...cierre }]), ...P.map(p => trozo([
      { t: 0, o: 0, b: texto(3, p.nombre) }, ...(p.bateria ? [] : [{ t: 0, o: 1, b: [0xc0 | p.canal, p.programa] }]),
      ...p.notas.flatMap(x => [{ t: x.a, o: 3, b: [0x90 | p.canal, x.n, x.v] }, { t: x.b, o: 2, b: [0x80 | p.canal, x.n, 0] }]), { ...cierre }]))];
    return new Uint8Array([0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 1, 0, trozos.length, PPQ >> 8, PPQ & 255, ...trozos.flat()]);
  }
  const nombreArchivo = (est, que = '') => `Akai Fire Composer - ${ascii(`${T.GENEROS[est.genre].nombre} en ${T.nombreTono(est.key, est.scale)}`)}${que} ${est.bpm} BPM`.replace(/&/g, 'and').replace(/[^\w .,-]/g, '');

  /* ZIP sin compresión: la página publicada no puede bajar .mid suelto */
  function zip(nombre, datos) {
    let crc = ~0; for (const b of datos) { crc ^= b; for (let k = 0; k < 8; k++) crc = crc >>> 1 ^ (crc & 1 ? 0xedb88320 : 0); } crc = ~crc >>> 0;
    const le = (n, k) => Array.from({ length: k }, (_, i) => n >>> 8 * i & 255), nom = [...new TextEncoder().encode(nombre)], d = new Date();
    const hora = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, dia = d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate();
    const comun = [...le(20, 2), ...le(0x800, 2), 0, 0, ...le(hora, 2), ...le(dia, 2), ...le(crc, 4), ...le(datos.length, 4), ...le(datos.length, 4), ...le(nom.length, 2), 0, 0];
    const local = [0x50, 0x4b, 3, 4, ...comun, ...nom], central = [0x50, 0x4b, 1, 2, ...le(20, 2), ...comun, ...Array(10).fill(0), ...le(0, 4), ...nom], ini = local.length + datos.length;
    return new Uint8Array([...local, ...datos, ...central, 0x50, 0x4b, 5, 6, 0, 0, 0, 0, 1, 0, 1, 0, ...le(central.length, 4), ...le(ini, 4), 0, 0]);
  }
  return { pistas, archivo, nombreArchivo, zip, ascii, PPQ, TICS };
})(typeof Teoria !== 'undefined' ? Teoria : require('./teoria.js'), typeof Sonido !== 'undefined' ? Sonido : require('./sonido.js'), typeof Sintesis !== 'undefined' ? Sintesis : require('./sintesis.js'));
if (typeof module !== 'undefined') module.exports = Midi;
