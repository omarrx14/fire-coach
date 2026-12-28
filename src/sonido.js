/* ───────────────────────────────────────────────────────────
   SONIDO: motor Web Audio. Acordes, bajo, melodía y batería por
   género, macros reales y un reloj que no se detiene en segundo plano.
   ─────────────────────────────────────────────────────────── */
const Sonido = ((T, S) => {
  const { hz } = S;
  /* comp = dónde reataca el acorde y bajo = dónde toca el bajo, por dieciseisavo
     (0 calla, 9 fuerte). Además, el acorde siempre entra cuando cambia el grado. */
  const ESTILO = {
    techno:  { comp: '9004006000500400', bajo: '0086008600860086',   sala: [2.2, .5], duck: .3,  hats: [1, .5, .7, .55], hat: .8 },
    acid:    { comp: '0060000000700000', bajo: '0080008000800080',   sala: [1.9, .55], duck: .45, hats: [.8, .55, 1, .6], hat: .72, eco: .26 },
    invernadero: { comp: '0000000000000000', bajo: '9070806090708060', sala: [2.3, .5], hats: [1, .5, .75, .5], hat: .3, eco: .34 },
    house:   { comp: '9007008007008000', bajo: '0080008000800680',   sala: [1.8, .6], duck: .42, hats: [.8, .5, 1, .55], hat: .74 },
    lofi:    { comp: '0000003000000030', bajo: '0000000500000005',  sala: [1.3, .35], hats: [.85, .5, .65, .5], hat: .42 },
    trap:    { comp: '0000000000000000', bajo: '',   sala: [2.6, .5], hats: [1, .55, .8, .6], hat: .36 },
    dnb:     { comp: '0000000000000000', bajo: '0000000000700000', sala: [2.4, .55], duck: .6, hats: [1, .4, .75, .5], hat: .36 },
    clasica: { comp: '0000000000000000', bajo: '', sala: [2.7, .5] },
  };
  // Nivel de cada pista por género, calibrado midiendo el resultado: acordes, bajo, melodía, batería, total
  const NIVEL = {
    acid: [.95, .6, .82, .96, .4], invernadero: [.72, .42, 1.2, .92, .46],
    techno: [0.62, 0.754, 0.8, 0.96, 0.37], house: [0.43, 0.3, 0.6, 0.78, 0.36], lofi: [0.44, 0.2, 0.45, 0.62, 0.5],
    trap: [0.5, 0.477, 0.581, 0.72, 0.44], dnb: [0.466, 0.365, 0.878, 0.642, 0.42], clasica: [1.128, 0.673, 1.16, 0.795, 0.66],
  };

  /* Uniones de la canción: qué se agrega o se quita en el último compás de una parte
     (por fila de batería), si la subida lleva redoble y barrido, y el platillo con que entra el coro */
  const UNION = {
    techno: { redoble: true, mas: { 1: '0000000000000111' }, menos: '0000000000001111', choque: .42 },
    acid: { redoble: true, mas: { 1: '0000000000000111' }, menos: '0000000000001111', choque: .42 },
    house: { redoble: true, mas: { 1: '0000000000100111' }, menos: '0000000000001000', choque: .36 },
    dnb: { redoble: true, mas: { 1: '0000000000010111' }, menos: '0000000000110000', choque: .4 },
    trap: { redoble: true, mas: { 1: '0000000000000011', 2: '0000000000001111' }, menos: '0000000000001000', choque: .3 },
    lofi: { mas: { 1: '0000000000000101' }, menos: '0000000000001000', choque: .1 },
    invernadero: { mas: { 3: '0000000000001111' }, menos: '0000000000001000', choque: .08 },
    clasica: {},
  };
  const TODAS = [true, true, true, true], CAPA = [2, 1, 3, 0];            // capas va en orden batería, bajo, acordes, melodía; las pistas, acordes, bajo, melodía, batería
  const lim = (x, a, b) => Math.max(a, Math.min(b, x));

  class Motor {
    constructor(ctx) {
      this.ctx = ctx; this.est = null; this.vivas = new Set(); this.r = S.azar(3); this.bufs = new Map(); this.genero = ''; this.arpegio = 0; this.plan = null; this.u = 0; this.seg = 1; this.L = 1; this.crece = 1;
      this.mezcla = [.8, .8, .8, .8]; this.mudas = [false, false, false, false]; this.mudasFila = [false, false, false, false];
      const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
      const lp = (f, tipo = 'lowpass') => { const n = ctx.createBiquadFilter(); n.type = tipo; n.frequency.value = f; return n; };
      const curva = (fn) => { const n = ctx.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) c[i] = fn(i / 1024 - 1); n.curve = c; return n; };
      const lfo = (f, amp, destino) => { const o = ctx.createOscillator(), a = g(amp); o.frequency.value = f; o.connect(a); a.connect(destino); o.start(); return a; };

      // Salida: saturación → compresor → limitador → techo suave
      this.suma = g(); this.pre = g(); this.sat = curva(x => Math.tanh(x * 1.5) / 1.5); this.sat.oversample = '2x'; this.post = g();
      this.comp = ctx.createDynamicsCompressor(); this.lim = ctx.createDynamicsCompressor(); this.sale = g(.8);
      Object.entries({ threshold: -14, ratio: 2, attack: .012, release: .16, knee: 10 }).forEach(([k, v]) => { this.comp[k].value = v; });
      Object.entries({ threshold: -4, ratio: 16, attack: .002, release: .08, knee: 2 }).forEach(([k, v]) => { this.lim[k].value = v; });
      const techo = curva(x => { const a = Math.abs(x); return Math.sign(x) * (a < .8 ? a : .8 + .17 * Math.tanh((a - .8) / .17)); });
      this.suma.connect(this.pre).connect(this.sat).connect(this.post).connect(this.comp).connect(this.lim).connect(this.sale).connect(techo).connect(ctx.destination);

      // Música: acordes (coro + compuerta) y melodía → cinta → filtro → agache con el kick
      this.pistas = [g(), g(), g(), g()];
      this.aAcordes = g(); this.compuerta = g(); this.coro = g(0);
      this.aAcordes.connect(this.compuerta);
      [[.011, .45, -.7], [.017, .37, .7]].forEach(([t, f, p]) => {
        const d = ctx.createDelay(.05), pan = ctx.createStereoPanner(); d.delayTime.value = t; pan.pan.value = p;
        lfo(f, .0028, d.delayTime); this.aAcordes.connect(d).connect(pan).connect(this.coro);
      });
      this.coro.connect(this.compuerta); this.compuerta.connect(this.pistas[0]);
      this.cinta = ctx.createDelay(.06); this.cinta.delayTime.value = .012;
      this.lloro = lfo(.55, 0, this.cinta.delayTime); this.aleteo = lfo(6.1, 0, this.cinta.delayTime);
      this.filtro = lp(18000); this.filtro.Q.value = .8; this.filtro2 = lp(18000); this.agacha = g();
      this.pistas[0].connect(this.cinta); this.pistas[2].connect(this.cinta);
      this.cinta.connect(this.filtro).connect(this.filtro2).connect(this.agacha).connect(this.suma);
      this.agachaBajo = g(); this.pistas[1].connect(this.agachaBajo).connect(this.suma);
      this.aire = lp(7000, 'highshelf'); this.pistas[3].connect(this.aire).connect(this.suma);

      // Envíos
      this.conv = ctx.createConvolver(); this.aSala = g(0); this.salaBat = g(0); this.vuelve = g(1);
      const corta = lp(170, 'highpass');
      this.filtro2.connect(this.aSala).connect(corta); this.pistas[3].connect(this.salaBat).connect(corta);
      corta.connect(this.conv).connect(this.vuelve).connect(this.comp);
      this.aEco = g(0); this.ecoL = ctx.createDelay(2); this.ecoR = ctx.createDelay(2); this.realim = g(.35);
      const tono = lp(3200), limpia = lp(320, 'highpass'), pL = ctx.createStereoPanner(), pR = ctx.createStereoPanner(); pL.pan.value = -.75; pR.pan.value = .75;
      this.filtro2.connect(this.aEco).connect(limpia).connect(tono).connect(this.ecoL).connect(this.ecoR).connect(this.realim).connect(tono);
      this.ecoL.connect(pL).connect(this.comp); this.ecoR.connect(pR).connect(this.comp);

      // Vinilo
      this.aVinilo = g(0); this.aVinilo.connect(this.comp);
    }

    /* ── Estado y macros ──────────────────────────────────── */
    poner(est, mezcla, mudas, mudasFila) {
      this.est = est; if (mezcla) this.mezcla = mezcla; if (mudas) this.mudas = mudas; if (mudasFila) this.mudasFila = mudasFila;
      this.deGenero(est.genre); this.aplicar(est, this.ctx.currentTime);
    }
    deGenero(G) {
      if (this.genero === G) return; this.genero = G; const { ctx } = this;
      const [seg, brillo] = ESTILO[G].sala; this.conv.buffer = this.buf('sala ' + G, () => S.sala(ctx.sampleRate, seg, brillo));
      if (this.kitDe !== G && S.KIT[G]) { this.kit = S.KIT[G](ctx.sampleRate).map(x => x && this.crear([x])); this.kitDe = G; }
      this.vinilo(G === 'lofi');
    }
    // Lleva macros, mezcla y toque a los nodos desde el instante t. En la canción las capas apagadas no se silencian: simplemente no tocan
    aplicar(est, t, cancion) {
      const { ctx } = this, G = est.genre, va = (p, v, k = .025) => p.setTargetAtTime(v, t, k); this.L = 4 ** (est.toque[3] - .5);
      const M = n => { const i = T.GENEROS[G].macros.indexOf(n); return i < 0 ? null : est.macros[i]; };
      const N = NIVEL[G], fil = M('Filtro') ?? 1, cinta = M('Tape') ?? 0, sala = M('Reverb') ?? M('Sala') ?? .28, eco = M('Delay') ?? ESTILO[G].eco ?? 0, drive = M('Drive');
      // Una capa apagada calla mientras suena el loop; detenido se abre, para que los pads que tocas siempre se oigan
      this.pistas.forEach((p, i) => {
        const v = N[i] * (this.mezcla[i] / .8) ** 1.6, calla = !cancion && !est.capas[CAPA[i]]; p.gain.cancelScheduledValues(t); va(p.gain, this.mudas[i] || calla ? 0 : v);
        if (calla && !this.mudas[i] && !this.sonando) p.gain.setTargetAtTime(v, Math.max(t, (this.tParo || 0) + .35), .02);
      });
      const fc = Math.min(18000, 150 * 120 ** fil * (1 - .3 * cinta)); va(this.filtro.frequency, fc); va(this.filtro2.frequency, Math.min(18000, fc * 1.35));
      va(this.filtro.Q, fil < .97 ? 1.2 + (1 - fil) * 2.2 : .7);
      const d = drive ?? (G === 'trap' ? .1 : G === 'dnb' ? .08 : 0) + cinta * .12;
      va(this.pre.gain, .5 + d * 4.2); va(this.post.gain, N[4] / (.5 + d * 1.25));
      va(this.aire.gain, { techno: 4, acid: 4, house: 4, trap: 2, dnb: 1, lofi: -3 }[G] || 0);
      va(this.aSala.gain, sala ** 1.25 * (G === 'clasica' ? .85 : 1.15)); va(this.salaBat.gain, G === 'clasica' ? sala ** 1.25 * .85 : .05 + sala * .12);
      va(this.aEco.gain, eco * .75); va(this.realim.gain, .2 + eco * .42);
      const beat = 60 / est.bpm; va(this.ecoL.delayTime, beat * .75, .05); va(this.ecoR.delayTime, beat * .75, .05);
      va(this.coro.gain, (M('Chorus') ?? ({ dnb: .35, lofi: .22, invernadero: .5 }[G] || 0)) * .85);
      va(this.lloro.gain, cinta * .0021); va(this.aleteo.gain, cinta * .00016);
      va(this.aVinilo.gain, (M('Vinilo') ?? 0) ** 1.4 * 1.1);
      if (M('Chop') === null) { this.compuerta.gain.cancelScheduledValues(t); va(this.compuerta.gain, 1); }
    }
    crear(canales) { const b = this.ctx.createBuffer(canales.length, canales[0].length, this.ctx.sampleRate); canales.forEach((x, i) => b.copyToChannel(x, i)); return b; }
    buf(id, hacer) { if (!this.bufs.has(id)) this.bufs.set(id, this.crear(hacer())); return this.bufs.get(id); }
    vinilo(si) {
      if (this.disco) { this.disco.stop(); this.disco = null; }
      if (!si || !this.sonando) return;
      const s = this.ctx.createBufferSource(); s.buffer = this.buf('vinilo', () => S.vinilo(this.ctx.sampleRate)); s.loop = true; s.connect(this.aVinilo); s.start(); this.disco = s;
    }
    muestra(inst, m) { const raiz = Math.max(24, Math.min(99, Math.round(m / 3) * 3)); return [this.buf(inst + raiz, () => S.INSTRUMENTOS[inst](this.ctx.sampleRate, raiz)), 2 ** ((m - raiz) / 12)]; }
    // Prepara en ratitos las notas que el género va a usar, para que el primer PLAY no se trabe
    preparar(genre) {
      const usa = { clasica: ['piano', 27, 93], lofi: ['rhodes', 51, 90], trap: ['campana', 60, 90], house: ['marimba', 63, 90] }[genre];
      const extra = { house: ['rhodes', 51, 78] }[genre], lista = [];
      for (const u of [usa, extra]) if (u) for (let m = u[1]; m <= u[2]; m += 3) lista.push([u[0], m]);
      const sigue = () => { const x = lista.shift(); if (!x || this.genero !== genre) return; this.muestra(...x); setTimeout(sigue, 4); };
      sigue();
    }

    /* ── Voces ────────────────────────────────────────────── */
    registrar(g, nodos, fin) {
      const v = { g, nodos, fin }; this.vivas.add(v);
      nodos[0].onended = () => { this.vivas.delete(v); g.disconnect(); };
      nodos.forEach(n => n.stop(fin));
      return v;
    }
    callar(v, t, k = .012) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, k); const f = t + k * 7; if (f < v.fin) { v.fin = f; v.nodos.forEach(n => n.stop(f)); } }
    golpe(i, t, vel, tasa = 1, pan = 0) {
      if (!this.kit || !this.kit[i]) return null;
      const { ctx } = this, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = this.kit[i]; s.playbackRate.value = tasa; g.gain.value = vel;
      s.connect(g);
      if (pan) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(this.pistas[3]); } else g.connect(this.pistas[3]);
      s.start(t); return this.registrar(g, [s], t + this.kit[i].duration / tasa + .01);
    }
    muestreado(inst, m, t, dur, vel, destino, { suelta = .12, brillo = 1 } = {}) {
      const { ctx } = this, [b, tasa] = this.muestra(inst, m), s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
      s.buffer = b; s.playbackRate.value = tasa; f.type = 'lowpass'; f.Q.value = .3;
      f.frequency.value = Math.min(17000, (700 + vel * vel * 9500 + hz(m) * 2.2) * brillo);
      const fin = Math.min(t + dur, t + b.duration / tasa - .05);
      g.gain.setValueAtTime(vel ** 1.45, t); g.gain.setTargetAtTime(0, fin, suelta);
      const pan = ctx.createStereoPanner(); pan.pan.value = Math.max(-.5, Math.min(.5, (m - 63) / 34));      // graves a la izquierda, como sentado al piano
      s.connect(f).connect(g).connect(pan).connect(destino); s.start(t);
      return this.registrar(g, [s], fin + suelta * 6);
    }
    sierras(notas, t, dur, vel, destino, p) {
      const { ctx } = this, g = ctx.createGain(), nodos = [];
      const lado = x => {                                                     // un filtro por lado para que las sierras abran el estéreo
        const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = p.q ?? 1; f.frequency.setValueAtTime(p.c0, t); f.frequency.exponentialRampToValueAtTime(p.c1, t + p.fd);
        if (x) { const s = ctx.createStereoPanner(); s.pan.value = x; f.connect(s).connect(g); } else f.connect(g);
        return f;
      };
      const izq = lado(p.ancho ? -p.ancho : 0), der = p.ancho ? lado(p.ancho) : izq;
      const pico = vel * (p.g ?? .2) / Math.sqrt(notas.length);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pico, t + p.a); g.gain.setTargetAtTime(pico * (p.s ?? 1), t + p.a, p.d ?? .2); g.gain.setTargetAtTime(0, t + Math.max(dur, p.a), p.r);
      for (const m of notas) for (const c of p.det) { const o = ctx.createOscillator(); o.type = p.onda || 'sawtooth'; o.frequency.value = hz(m); o.detune.value = c; if (c <= 0) o.connect(izq); if (c > 0 || (c === 0 && der !== izq)) o.connect(der); o.start(t); nodos.push(o); }
      g.connect(destino);
      return this.registrar(g, nodos, t + Math.max(dur, p.a) + p.r * 6);
    }
    fm(m, t, vel, destino, { razon, indice, ti, ta, g: nivel }) {
      const { ctx } = this, o = ctx.createOscillator(), mo = ctx.createOscillator(), im = ctx.createGain(), g = ctx.createGain(), f = hz(m);
      o.frequency.value = f; mo.frequency.value = f * razon; im.gain.setValueAtTime(f * indice, t); im.gain.setTargetAtTime(f * indice * .08, t, ti);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * nivel, t + .003); g.gain.setTargetAtTime(0, t + .003, ta);
      mo.connect(im).connect(o.frequency); o.connect(g).connect(destino); o.start(t); mo.start(t);
      return this.registrar(g, [o, mo], t + ta * 7);
    }

    acorde(v, t, dur, vel, corto) {
      const G = this.genero, a = this.aAcordes, n = v.notas, { L } = this, l = Math.min(1, L);     // lo sostenido no pasa del siguiente acorde
      switch (G) {
        case 'techno': return this.sierras(n, t, (corto ? .11 : .15) * L, vel, a, { ancho: .7, det: [-9, 8], c0: 900 + vel * 3400, c1: 520, fd: .2, q: 3.5, a: .003, d: .09 * L, s: .35, r: .07 * L, g: .42 });
        case 'house':
          n.forEach((m, i) => this.muestreado('rhodes', m, t + i * .002, Math.min(dur, .24) * L, vel * .62, a, { suelta: .06, brillo: 1.6 }));
          return this.sierras(n, t, Math.min(dur, .15) * L, vel, a, { ancho: .6, det: [-6, 7], c0: 2600, c1: 900, fd: .18, q: 1, a: .004, d: .1, s: .4, r: .06 * L, g: .16 });
        case 'lofi': n.forEach((m, i) => this.muestreado('rhodes', m, t + i * (corto ? .004 : .016) + this.r() * .004, dur * .97 * l, vel * (.6 + .06 * i), a, { suelta: .14 * L, brillo: .8 })); return;
        case 'trap':
          this.sierras(n, t, dur * .98 * l, vel, a, { ancho: .8, det: [-7, 7], c0: 420, c1: 1500, fd: Math.max(.2, dur * .6), q: .8, a: .06, d: .4, s: .8, r: .16 * L, g: .2 });
          n.forEach((m, i) => this.muestreado('campana', m + 12, t + i * .012, 1.4 * L, vel * .4, a, { suelta: .3, brillo: .55 })); return;
        case 'acid': return this.sierras(n, t, .09 * L, vel, a, { ancho: .6, det: [-12, 10], c0: 2400, c1: 700, fd: .12, q: 2.5, a: .003, d: .08 * L, s: .3, r: .08 * L, g: .4 });
        case 'invernadero': return this.sierras(n, t, dur * .96 * l, vel, a, { ancho: .7, det: [-7, 0, 7], c0: 700, c1: 1500, fd: Math.max(.3, dur * .6), q: .6, a: Math.min(.14, dur * .3), d: .5, s: .85, r: .25 * L, g: .2 });
        case 'dnb': return this.sierras(n, t, dur * .98 * l, vel, a, { ancho: .85, det: [-11, 0, 12], c0: 700, c1: 2600, fd: Math.max(.25, dur * .7), q: .7, a: .05, d: .5, s: .85, r: .22 * L, g: .26 });
        default: n.forEach((m, i) => this.muestreado('piano', m, t + i * (.003 + this.est.toque[0] * .046), dur, vel * .62, a, { suelta: .1 }));   // Arpegiado: del acorde plaqué al rolado
      }
    }
    bajo(m, t, dur, vel) {
      const { ctx, L } = this, G = this.genero, b = this.pistas[1], l = Math.min(1, L);
      if (this.ultimoBajo && this.ultimoBajo.fin > t && G !== 'clasica') this.callar(this.ultimoBajo, t, .008);
      let v;
      if (G === 'techno') v = this.sierras([m, m + 12], t, Math.min(dur, .1) * L, vel, b, { det: [0], c0: 260 + vel * 900, c1: 170, fd: .1, q: 5, a: .003, d: .08, s: .5, r: .035 * L, g: .8 });
      else if (G === 'acid') v = this.sierras([m], t, Math.min(dur, .13) * L, vel, b, { onda: 'triangle', det: [0, 3], c0: 420, c1: 180, fd: .1, q: .7, a: .004, d: .1, s: .7, r: .035, g: 1 });
      else if (G === 'invernadero') v = this.sierras([m], t, Math.min(dur, .12) * L, vel, b, { onda: 'square', det: [-3, 4], c0: 500 + vel * 900, c1: 240, fd: .09, q: 3, a: .004, d: .09, s: .45, r: .05, g: .75 });
      else if (G === 'house') v = this.sierras([m, m], t, Math.min(dur, .19) * L, vel, b, { onda: 'triangle', det: [0, 4], c0: 1500, c1: 380, fd: .09, q: 1, a: .004, d: .16, s: .6, r: .045, g: 1.15 });
      else if (G === 'lofi') v = this.sierras([m, m], t, dur * .92 * l, vel, b, { onda: 'triangle', det: [0, -5], c0: 700, c1: 260, fd: .3, q: .5, a: .008, d: .7, s: .5, r: .07, g: 1.05 });
      else if (G === 'dnb') {
        const k = this.est.macros[0], c = 9 + k * 34;
        v = this.sierras([m, m], t, dur * .97 * l, vel, b, { det: [-c, c * .4, c], c0: 240 + k * 500, c1: 420 + k * 1300, fd: Math.max(.15, dur * .8), q: 1.6 + k * 2.4, a: .012, d: .4, s: .9, r: .045, g: .55 + k * .1 });
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .5, t + .012); g.gain.setTargetAtTime(0, t + dur * .95 * l, .03);
        o.connect(g).connect(b); o.start(t); this.ultimoSub && this.ultimoSub.fin > t && this.callar(this.ultimoSub, t, .008); this.ultimoSub = this.registrar(g, [o], t + dur + .25);
      } else if (G === 'trap') {
        const k = this.est.macros[0], o = ctx.createOscillator(), o2 = ctx.createOscillator(), a2 = ctx.createGain(), g = ctx.createGain(), sat = ctx.createWaveShaper(), f = hz(m);
        const c = new Float32Array(513); for (let i = 0; i < 513; i++) c[i] = Math.tanh((i / 256 - 1) * (1.2 + k * 3.6)) / Math.tanh(1.2 + k * 3.6); sat.curve = c;
        [o, o2].forEach((x, i) => { x.frequency.setValueAtTime(f * (i + 1) * 2.1, t); x.frequency.exponentialRampToValueAtTime(f * (i + 1), t + .045); x.start(t); });
        a2.gain.value = .12 + k * .2; const tau = (.16 + k * .62) * L, sosten = Math.min(dur, (.06 + k * .5) * L);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .8, t + .004); g.gain.setTargetAtTime(0, t + sosten, tau); g.gain.setTargetAtTime(0, t + dur * .98, .02);
        o.connect(sat); o2.connect(a2).connect(sat); sat.connect(g).connect(b); v = this.registrar(g, [o, o2], t + dur + .15);
      } else { this.muestreado('piano', m, t, dur, vel, b, { suelta: .16 }); if (m - 12 >= 24) this.muestreado('piano', m - 12, t, dur, vel * .8, b, { suelta: .16 }); return; }
      this.ultimoBajo = v;
    }
    nota(m, t, dur, vel) {
      const G = this.genero, b = this.pistas[2], { L } = this;
      switch (G) {
        case 'techno': this.sierras([m], t, .09 * L, vel, b, { onda: 'square', ancho: .45, det: [-4, 5], c0: 1400 + vel * 3800, c1: 700, fd: .16, q: 4, a: .002, d: .1 * L, s: .3, r: .09 * L, g: .2 }); return;
        case 'house': this.muestreado('marimba', m, t, L * L, vel * .95, b, { brillo: 1.5 }); return;
        case 'lofi': this.fm(m, t, vel * .55, b, { razon: 4, indice: .9, ti: .06, ta: .4 * L, g: .42 }); this.muestreado('rhodes', m, t, (dur + .5) * L, vel * .55, b, { suelta: .2, brillo: .6 }); return;
        case 'acid': this.cerrar303(t); this.abrir303(m, t, vel > .9); this.cerrar303(t + .16 * L); return;
        case 'invernadero': return this.moog(m, t, dur * Math.min(1.06, L), vel);
        case 'trap': this.muestreado('campana', m, t, 1.8 * L, vel * .9, b, { suelta: .35, brillo: 1.2 }); return;
        case 'dnb': this.sierras([m], t, dur * .8 * Math.min(1.2, L), vel, b, { ancho: .5, det: [-8, 7], c0: 3400, c1: 1300, fd: .22, q: 1.4, a: .006, d: .2, s: .5, r: .16 * L, g: .26 }); return;
        default: this.muestreado('piano', m, t, dur, vel, b, { suelta: .11 });
      }
    }

    /* Línea 303: una sola voz, sierra → dos filtros resonantes (24 dB) → distorsión.
       Dos notas pegadas dentro del mismo octavo se ligan con slide. */
    abrir303(m, t, acento) {
      const { ctx } = this, [cut, res, env, dist] = this.est.genre === 'acid' ? this.est.macros : [.4, .6, .5, .3];
      const o = ctx.createOscillator(), f1 = ctx.createBiquadFilter(), f2 = ctx.createBiquadFilter(), g = ctx.createGain(), sat = ctx.createWaveShaper(), sale = ctx.createGain();
      const A = this.est.toque[2] * 2, fuerte = lim(.45 + (acento ? .17 : -.09) * A, .2, .85) * this.crece, base = 95 * 26 ** cut, pico = Math.min(9500, base * (1 + env * 10 + (acento ? 3.5 * A : 0))), tau = (.035 + env * .2) * (acento ? .6 : 1);
      o.type = 'sawtooth'; o.frequency.value = hz(m); f1.type = f2.type = 'lowpass'; f1.Q.value = 1 + res * 7; f2.Q.value = 2 + res * 17 + (acento ? 3 : 0);
      for (const f of [f1, f2]) { f.frequency.setValueAtTime(pico, t); f.frequency.setTargetAtTime(base, t, tau); }
      const k = 1.2 + dist * 9, id = Math.round(k * 10); this.curvas = this.curvas || new Map();
      if (!this.curvas.has(id)) { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * k); this.curvas.set(id, c); }
      sat.curve = this.curvas.get(id); sale.gain.value = .5 / (1 + dist * .55);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fuerte, t + .003); g.gain.setTargetAtTime(fuerte * (acento ? .65 : .75), t + .003, .09);
      o.connect(f1).connect(f2).connect(g).connect(sat).connect(sale).connect(this.pistas[2]); o.start(t);
      const v = this.registrar(g, [o], t + 1.6), limpia = o.onended;
      this.linea = { o, f1, f2, g, base, tau, v }; o.onended = () => { limpia(); sale.disconnect(); };
    }
    cerrar303(t) { const l = this.linea; if (!l) return; this.linea = null; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .009); l.v.fin = t + .09; l.o.stop(t + .09); }
    acido(i, t, D) {
      const e = this.est, g = e.melody[i], acento = e.drums[3][i] === '1' && !this.mudasFila[3];
      if (g < 0) return this.cerrar303(t);
      const m = T.notaMelodia(e, g), l = this.linea;
      if (l && i % 2) {                                                      // slide: el tono se desliza y el filtro sigue cayendo
        l.o.frequency.setTargetAtTime(hz(m), t, Math.min(.022, D * .2)); l.v.fin = t + 1.6; l.o.stop(t + 1.6);
        if (acento) for (const f of [l.f1, l.f2]) { f.frequency.setTargetAtTime(Math.min(9500, l.base * 5), t, .008); f.frequency.setTargetAtTime(l.base, t + .03, l.tau); }
      } else { this.cerrar303(t); this.abrir303(m, t, acento); }
      if (!(i % 2 === 0 && e.melody[i + 1] >= 0)) this.cerrar303(t + D * Math.min(.98, .62 * this.L));
    }
    // Lead Moog: sierra y triángulo con glide desde la nota anterior y vibrato que entra tarde
    moog(m, t, dur, vel) {
      const { ctx } = this, [glide, vib] = this.est.genre === 'invernadero' ? this.est.macros : [.4, .4], f = hz(m), de = this.ultimoLead || f;
      const a = ctx.createOscillator(), b = ctx.createOscillator(), l = ctx.createOscillator(), p = ctx.createGain(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), mb = ctx.createGain();
      a.type = 'sawtooth'; b.type = 'triangle'; mb.gain.value = .9; b.detune.value = 5; l.frequency.value = 5.3;
      for (const o of [a, b]) { o.frequency.setValueAtTime(de, t); o.frequency.setTargetAtTime(f, t, .004 + glide ** 1.5 * .11); p.connect(o.detune); o.start(t); }
      p.gain.setValueAtTime(0, t); p.gain.setTargetAtTime(vib * 48, t + .16, .14); l.connect(p); l.start(t);
      lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(700 + f, t); lp.frequency.linearRampToValueAtTime(1500 + f * 2.2, t + .05); lp.frequency.setTargetAtTime(900 + f * 1.3, t + .05, .25);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel * .2, t + .022); g.gain.setTargetAtTime(vel * .15, t + .03, .3); g.gain.setTargetAtTime(0, t + dur * .96, .05);
      a.connect(lp); b.connect(mb).connect(lp); lp.connect(g).connect(this.pistas[2]); this.ultimoLead = f; return this.registrar(g, [a, b, l], t + dur + .4);
    }

    /* ── Toque humano ─────────────────────────────────────── */
    alAzar() { return this.r() + this.r() - 1; }                             // entre −1 y 1, casi siempre cerca de 0
    hum(k = 1) { return this.alAzar() * this.est.toque[1] * .011 * k * this.seg; }     // adelanta o atrasa hasta 11 ms
    // Acento: separa o junta lo fuerte y lo débil alrededor de c. Humano: cada golpe sale un poco distinto
    din(v, c = .72) { return lim((c + (v - c) * this.est.toque[2] * 2) * (1 + this.alAzar() * this.est.toque[1] * .16) * this.crece, .06, 1.1); }

    /* ── Uniones de la canción ────────────────────────────── */
    // Devuelve qué filas de batería callan en este paso, y toca lo que se agrega. P: ver ponerCancion
    union(P, t, d, p16, voz) {
      const G = this.genero, U = UNION[G], calla = [], resto = P.total - P.pos, vel = .3 + .5 * (p16 % 16) / 15;
      if (P.pos === 0 && P.fuerte && U.choque && this.est.capas[0]) this.choque(t, U.choque);
      if (P.sube && U.redoble) {                                             // subida: redoble cada vez más cerrado, barrido, y un tiempo de silencio antes de entrar
        const q = P.pos / P.total, cada = q < .5 ? 4 : q < .75 ? 2 : 1;
        if (P.pos === 0) this.barrido(t, (P.total - 4) * d);
        if (resto <= 4) return [0, 1, 2, 3];
        if (this.est.capas[0] && P.pos % cada === 0) this.golpe(1, t, .2 + .46 * q); if (resto <= 16) calla.push(0);
      } else if (P.sale && resto <= 16 && U.mas && this.est.capas[0]) {
        if (U.menos[p16] === '1') calla.push(0);
        for (const f in U.mas) if (U.mas[f][p16] === '1' && this.est.drums[f][p16] !== '1') {
          if (G === 'invernadero') this.golpe(3, t, vel * .7, hz(voz.notas[(p16 - 12) % voz.notas.length] + (p16 === 15 ? 24 : 12)) / 700, (p16 - 13.5) * .3); else this.golpe(+f, t, vel * (G === 'lofi' ? .5 : +f === 2 ? .5 : 1));
        }
      }
      return calla;
    }
    choque(t, vel) {
      const { ctx } = this, s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = this.buf('choque', () => [S.choque(ctx.sampleRate)]); g.gain.value = vel;
      s.connect(g).connect(this.pistas[3]); s.start(t); return this.registrar(g, [s], t + 2.4);
    }
    barrido(t, dur) {
      const { ctx } = this, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = this.buf('soplo', () => [S.soplo(ctx.sampleRate)]); s.loop = true;
      f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.setValueAtTime(350, t); f.frequency.exponentialRampToValueAtTime(8500, t + dur);
      g.gain.setValueAtTime(.0008, t); g.gain.exponentialRampToValueAtTime(.16, t + dur); g.gain.setTargetAtTime(0, t + dur, .012);
      s.connect(f).connect(g).connect(this.suma); s.start(t); return this.registrar(g, [s], t + dur + .12);
    }

    /* ── Un dieciseisavo completo ─────────────────────────── */
    duracion(abs, P) {
      const e = this.est, base = 15 / e.bpm;
      if (e.genre !== 'clasica') return base;
      // Rubato: respira y cede al final de la frase; en la canción cede más al cerrar una parte, y más todavía al final
      const L = T.largo(e), cierra = P && P.sale && P.total - P.pos <= L, r = Math.min(1.5, e.macros[1] + (cierra ? (P.ultima ? .7 : P.rellenos ? .3 : 0) : 0)), u = (abs % L) / L, x = Math.max(0, (u - .8) / .2);
      return base * (1 + r * (.5 * x * x - .09 * Math.sin(Math.PI * u)));
    }
    programar(abs, t0, P = null) {
      const e = this.est, G = e.genre, E = ESTILO[G], d = this.duracion(abs, P), p16 = abs % 16, i = T.pasoFrase(e, abs), nuevo = abs % e.bars === 0, C = P ? e.capas : TODAS;
      const groove = G === 'house' ? e.macros[0] : 0, swing = this.recto || G === 'clasica' ? 0 : Math.min(1, e.toque[0] + groove * .67);
      const t = t0 + (abs % 2 ? swing * d / 3 : 0);                          // con swing al 100, tresillo exacto
      const voz = T.voces(e)[i], cambia = nuevo && (abs === 0 || e.steps[i] !== e.steps[(i + 15) % 16]), hasta = T.pasosHastaCambio(e, abs) * d;
      this.crece = P && P.sube ? .78 + .24 * P.pos / P.total : 1;
      const calla = P && P.rellenos ? this.union(P, t, d, p16, voz) : [];
      const F = e.drums, hit = f => F[f][p16] === '1' && !this.mudasFila[f] && !calla.includes(f);

      if (G === 'clasica') return this.piano(abs, t, d, voz, cambia, hasta, hit, i, nuevo, C);

      // Batería
      if (C[0]) {
        if (hit(0)) {
          this.golpe(0, t + this.hum(.3), (G === 'lofi' ? .8 : 1) * (1 + this.alAzar() * e.toque[1] * .08));
          if (E.duck && !this.mudas[3] && (P || e.capas[0])) for (const [n, k] of [[this.agacha, E.duck], [this.agachaBajo, E.duck * .8]]) { n.gain.setTargetAtTime(k, t, .004); n.gain.setTargetAtTime(1, t + .055, .065); }
        }
        if (hit(1)) this.golpe(1, t + (G === 'lofi' ? .008 * this.seg : 0) + this.hum(.6), this.din(p16 % 4 ? .5 : G === 'lofi' ? .7 : .78, .7));
        if (hit(2)) {
          const h = E.hats[p16 % 4] * (1 - groove * .35 * (p16 % 2)), abierto = this.kit[4] && p16 % 4 === 2;
          this.golpe(abierto ? 4 : 2, t + this.hum(), E.hat * this.din(h, .75) * (.92 + this.r() * .16), 1, .12);
          if (G === 'trap') {                                                // Roll: cuántos hats se parten y en cuántos pedazos
            const k = e.macros[1], turno = [15, 6, 14, 10, 2, 7, 11, 3].filter(x => F[2][x] === '1').indexOf(p16);
            const veces = turno >= 0 && turno < Math.ceil(k * 4.4 - .3) ? [3, 2, 4, 3, 2][turno] || 1 : 1;
            for (let j = 1; j < veces; j++) this.golpe(2, t + d * j / veces, E.hat * .88 * (.5 + .5 * j / veces), 1 + j * .03, .12);
          }
        }
        if (G === 'invernadero') {                                           // Gotas afinadas al acorde, y Rocío: destellos arriba
          const alta = () => voz.notas[Math.floor(this.r() * voz.notas.length)] + 12;
          if (hit(3)) this.golpe(3, t + this.hum(1.5), .4 + this.r() * .15, hz(alta()) / 700, this.r() * 1.2 - .6);
          const orden = [3, 11, 7, 14, 5, 9, 1, 13].indexOf(p16);
          if (orden >= 0 && orden < Math.round(e.macros[2] * 8)) this.fm(alta() + 12, t + this.hum(1.5), .5, this.pistas[2], { razon: 3.01, indice: 1.4, ti: .05, ta: .16, g: .34 });
        } else if (hit(3) && G !== 'acid') this.golpe(3, t + this.hum(), (G === 'dnb' ? .3 : G === 'house' ? .5 : .42) * (1 + this.alAzar() * e.toque[1] * .25), G === 'house' ? [1, 1.26, .84, 1.12][p16 % 4] : 1, -.25);
      }

      // Acordes
      const re = +E.comp[p16];
      if (C[2] && ((cambia && G !== 'acid') || re)) {
        const cortos = G === 'techno' || G === 'house' || G === 'acid';
        this.acorde(voz, t + this.hum(.8), cortos ? d * 1.6 : cambia ? hasta : Math.min(hasta, d * 1.8), this.din(cambia ? .9 : re / 10, .7), !cambia);
      }
      if (G === 'dnb') {                                                     // Chop: compuerta rítmica sobre el pad
        const k = e.macros[2], abre = [1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1, 0, 1, 0, 1][p16];
        this.compuerta.gain.setTargetAtTime(abre ? 1 : 1 - k, t, .006); if (abre) this.compuerta.gain.setTargetAtTime(1 - k * .75, t + d * .55, .02);
      }
      // Bajo
      const tb = C[1] ? t + this.hum(.5) : 0;
      if (C[1] && G === 'trap') {
        const kick = F[0].includes('1') ? F[0][p16] === '1' && !this.mudasFila[0] : cambia;
        if (kick) { let n = 1; const T0 = T.largo(e); while (n < T0 && F[0][(p16 + n) % 16] !== '1') n++; this.bajo(voz.bajo, tb, Math.min(n * d, hasta), this.din(.85, .85)); }
      } else if (C[1]) {
        const b = +(E.bajo[p16] || 0);
        if ((G === 'lofi' || G === 'dnb') && cambia) this.bajo(voz.bajo, tb, G === 'dnb' ? Math.min(hasta, d * 10) : Math.min(hasta, d * 7), this.din(.85, .85));
        else if (b && G === 'invernadero') {                                 // bajo saltarín: raíz, octava, quinta, octava
          const a = T.acordeDe(e, e.steps[i]), q = T.mod(a.pcs[a.d === a.bajo ? 2 : 0] - voz.bajo, 12); this.bajo(voz.bajo + [0, 12, q, 12][(p16 >> 1) % 4], tb, d * 1.2, this.din(b / 10, .76));
        } else if (b && G === 'lofi') this.bajo(voz.bajo + 7 > 45 ? voz.bajo - 5 : voz.bajo + 7, tb, d, this.din(.5, .6));
        else if (b) this.bajo(voz.bajo + (G === 'house' && p16 === 13 ? 12 : 0), tb, G === 'dnb' ? Math.min(hasta, d * 6) : d * 1.5, this.din(b / 10, .76));
      }
      // Melodía
      if (G === 'acid') { if (!C[3]) this.cerrar303(t); else if (nuevo) this.acido(i, t, d * e.bars); }
      else if (C[3] && nuevo && e.melody[i] >= 0) this.nota(T.notaMelodia(e, e.melody[i]), t + this.hum(1.2), d * e.bars * .95, this.din(i % 4 ? .66 : .82, .74));
    }
    // Clásica pura: las cuatro filas son pedal, acento, arpegio y pulso. Todo es piano.
    piano(abs, t, d, voz, cambia, hasta, hit, i, nuevo, C = TODAS) {
      const e = this.est, X = e.macros[0], ped = e.macros[3] * Math.min(1, this.L), A = e.toque[2] * 2, acento = hit(1), extra = acento ? (.12 + X * .22) * A : 0;
      const largo = x => (x * this.L * (1 - ped) + Math.max(x * Math.min(1, this.L + .25), hasta) * ped) * .99;
      const fuerza = b => lim((.46 + (b - .46) * (.6 + .4 * A) + extra) * (1 + this.alAzar() * e.toque[1] * .14) * this.crece, .05, 1);
      if (abs % 16 === 0 || cambia) this.arpegio = 0;
      if (C[2] && (cambia || acento)) this.acorde(voz, t + this.hum(.5), largo(d * 4), fuerza(.42 + X * .1), acento && !cambia);
      if (C[1] && hit(0)) this.bajo(voz.bajo, t + this.hum(.5), Math.max(hasta, d * 4) * .99, fuerza(.46 + X * .08));
      if (C[0] && hit(2)) { const o = [0, voz.notas.length - 1, 1, voz.notas.length - 1][this.arpegio++ % 4]; this.muestreado('piano', voz.notas[o], t + this.hum(1.2), largo(d * 2), fuerza(.36 + (abs % 4 ? 0 : X * .08 * A)), this.pistas[3], { suelta: .1 }); }
      if (C[0] && hit(3)) this.muestreado('piano', voz.bajo + 12 > voz.notas[0] - 2 ? voz.bajo : voz.bajo + 12, t + this.hum(1.2), largo(d * 2), fuerza(.3), this.pistas[3], { suelta: .1 });
      if (C[3] && nuevo && e.melody[i] >= 0) {
        const m = T.notaMelodia(e, e.melody[i]), altura = T.mod(m - T.tonicaMelodia(e.key), 12) / 11;       // Expresión: más alto canta más
        this.nota(m, t + .004 * this.seg + this.hum(1.4), largo(d * e.bars), fuerza(.56 + X * (.2 * altura - .06 + (i % 4 ? -.05 : .07) * A)));
      }
    }

    /* ── Transporte ───────────────────────────────────────── */
    arrancar(plan = null, u = 0) {
      this.sonando = true; this.termino = false; this.abs = 0; this.cola = []; this.t = this.ctx.currentTime + .06; this.plan = plan; this.u = u; this.puesta = null; this.crece = 1;
      if (!plan) this.aplicar(this.est, this.ctx.currentTime); this.vinilo(this.genero === 'lofi'); this.tic();
    }
    /* La canción es una lista de pads de 4 compases (64 pasos): { e, rol, total, pos0, entra, sale, sube, fuerte, ultima, rellenos, hacia }.
       "pos0" y "total" cuentan pasos dentro de la parte completa, aunque dure varios pads. */
    ponerCancion(plan, mezcla, mudasFila) {
      if (mezcla) this.mezcla = mezcla; if (mudasFila) this.mudasFila = mudasFila; this.plan = plan; const U = plan[this.u]; if (!U) return;
      this.deGenero(U.e.genre); if (!this.sonando || !this.puesta) { this.est = U.e; return; }
      const editada = this.puesta.e !== U.e; if (editada && !U.hacia) this.est = U.e; this.puesta = U;
      this.aplicar(this.est, this.ctx.currentTime, !editada);                // si cambiaste algo de la parte que suena, se oye ya
    }
    // Pasa del loop a la canción, o al revés, sin detenerse
    seguirCon(plan, u, est) {
      if (plan) { this.plan = plan; this.u = u; this.abs = this.abs % T.largo(this.est) % 64; this.puesta = null; }
      else { this.plan = null; this.puesta = null; this.crece = 1; this.abs = this.abs % T.largo(est); this.cerrar303(this.t); this.poner(est); }
    }
    pasoCancion() {
      const U = this.plan[this.u]; if (!U) { this.cierre(this.plan[this.plan.length - 1], this.t); return false; }
      const { abs, t } = this; let e = U.e;
      if (this.puesta !== U) { this.puesta = U; this.deGenero(e.genre); if (this.est !== e || U.entra) { this.est = e; this.aplicar(e, t, true); } if (!e.capas[3]) this.cerrar303(t); }
      const pos = U.pos0 + abs;
      if (U.hacia) { const q = (pos / U.total) ** 1.4; this.est = e = { ...U.e, macros: U.e.macros.map((v, i) => v + (U.hacia[i] - v) * q) }; if (abs % 2 === 0) this.aplicar(e, t, true); }
      const a = abs % T.largo(e), P = { ...U, pos };
      try { this.programar(a, t, P); } catch (x) { console.error('paso', this.u, abs, x); }
      if (this.metro && abs % 4 === 0) this.clic(t, abs % 16 === 0);
      this.anotar(a, t, this.u, abs); this.t += this.duracion(a, P); if (++this.abs >= 64) { this.abs = 0; this.u++; }
      return true;
    }
    // La canción cierra en el 1 del siguiente compás: acorde de tónica, o un golpe si solo quedaba la base
    cierre(U, t) {
      this.sonando = false; this.termino = true; this.cola = []; this.cerrar303(t); this.crece = 1; if (!U) return;
      const e = this.est = U.e, k = e.steps.indexOf(0), voz = k >= 0 ? T.voces(e)[k] : T.voces({ ...e, steps: Array(16).fill(0) })[0], largo = 240 / e.bpm * (e.bpm > 150 ? 2 : 1), C = e.capas, G = e.genre;
      if (C[2] && G !== 'acid') this.acorde(voz, t, largo, .74); if (C[1] || G === 'clasica') this.bajo(voz.bajo, t, largo, .74);
      if (C[3] && G !== 'acid') this.nota(T.notaMelodia(e, 0), t, largo, .7);
      if (C[0] && G !== 'clasica') { this.golpe(0, t, G === 'lofi' ? .7 : 1); if (UNION[G].choque) this.choque(t, UNION[G].choque); }
      if (this.disco) { const s = this.disco; this.disco = null; s.stop(t + largo); }
    }
    anotar(abs, t, u, k) { this.cola.push({ abs, t, u, k }); if (this.cola.length > 80) this.cola.shift(); }
    // "adelanto": cuánto deja programado, en segundos. Antes de un cálculo pesado conviene pedir más
    tic(adelanto = .16) {
      if (!this.sonando) return;
      const ahora = this.ctx.currentTime;
      if (this.t < ahora - .25) this.t = ahora + .03;                          // la compu se durmió: retoma sin ráfaga
      while (this.sonando && this.t < ahora + adelanto) {
        if (this.plan) { if (!this.pasoCancion()) break; continue; }
        const abs = this.abs % T.largo(this.est);
        try { this.programar(abs, this.t); } catch (e) { console.error('paso', abs, e); }   // un paso malo no detiene la canción
        if (this.metro && abs % 4 === 0) this.clic(this.t, abs % 16 === 0);
        this.anotar(abs, this.t, -1, abs); this.t += this.duracion(abs); this.abs = abs + 1;
      }
    }
    // Paso que se está oyendo ahora mismo (−1 si no suena nada)
    paso() { const c = this.donde(); return c ? c.abs : -1; }
    // Y en qué pad de la canción va: { abs, u, k }. u es −1 cuando suena el loop; k es el paso dentro del pad
    donde() {
      if (!this.sonando) return null;
      const ahora = this.ctx.currentTime - (this.ctx.outputLatency || 0); let r = null;
      for (const c of this.cola) if (c.t <= ahora) r = c;
      return r;
    }
    // Paso de la frase más cercano a este instante, para grabar cuantizado
    pasoCercano() {
      const ahora = this.ctx.currentTime - (this.ctx.outputLatency || 0); let r = null;
      for (const c of this.cola) if (!r || Math.abs(c.t - ahora) < Math.abs(r.t - ahora)) r = c;
      return r || { abs: 0, u: -1, k: 0 };
    }
    parar() {
      this.sonando = false; const t = this.tParo = this.ctx.currentTime;
      for (const v of this.vivas) this.callar(v, t, .03);
      for (const n of [this.agacha, this.agachaBajo, this.compuerta]) { n.gain.cancelScheduledValues(t); n.gain.setTargetAtTime(1, t, .03); }
      this.vinilo(false); this.cola = []; this.linea = null; this.plan = null; this.puesta = null; this.crece = 1;
    }
    clic(t, fuerte) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.frequency.value = fuerte ? 1760 : 1175;
      g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.0005, t + .05); o.connect(g).connect(this.sale); o.start(t); this.registrar(g, [o], t + .06);
    }
    // Escuchar lo que tocas en los pads
    probarAcorde(est, d) {
      const e = { ...est, steps: Array(16).fill(d) }, i = est.steps.indexOf(d), v = i >= 0 ? T.voces(est)[i] : T.voces(e)[0], t = this.ctx.currentTime + .008;
      for (const x of this.previa || []) if (x) this.callar(x, t, .02);
      const antes = new Set(this.vivas);
      this.acorde(v, t, 1.1, .85); if (this.genero !== 'trap') this.bajo(v.bajo, t, 1, .7); else this.bajo(v.bajo, t, .8, .7);
      this.previa = [...this.vivas].filter(x => !antes.has(x)); return v;
    }
    probarNota(est, g, vel = .8) { this.nota(T.notaMelodia(est, g), this.ctx.currentTime + .006, .4, vel); }
    probarGolpe(f, est) {
      const t = this.ctx.currentTime + .006;
      if (this.genero === 'acid' && f === 3) return this.nota(T.notaMelodia(est, 0), t, .2, 1);
      if (this.genero !== 'clasica') return this.golpe(f, t, [1, .78, .4, .45][f]);
      const v = T.voces(est)[est.sel];
      if (f === 0) this.bajo(v.bajo, t, 1, .55); else if (f === 1) this.acorde(v, t, .8, .7); else this.muestreado('piano', f === 2 ? v.notas[1] : v.bajo + 12, t, .6, .5, this.pistas[3]);
    }
  }

  /* Reloj en un Worker: los navegadores frenan setInterval cuando la pestaña no se ve */
  function reloj(fn, ms = 25) {
    try {
      const w = new Worker(URL.createObjectURL(new Blob([`let i;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),e.data)}`], { type: 'text/javascript' })));
      w.onmessage = fn; w.onerror = () => setInterval(fn, ms); w.postMessage(ms); return w;
    } catch { return setInterval(fn, ms); }
  }
  return { Motor, reloj, ESTILO, NIVEL, UNION };
})(typeof Teoria !== 'undefined' ? Teoria : require('./teoria.js'), typeof Sintesis !== 'undefined' ? Sintesis : require('./sintesis.js'));
if (typeof module !== 'undefined') module.exports = Sonido;
