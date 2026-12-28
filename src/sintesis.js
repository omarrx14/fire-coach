/* ───────────────────────────────────────────────────────────
   SÍNTESIS: genera en JavaScript cada golpe de batería, el piano,
   el rhodes, la sala y el vinilo. No hay ni un sample grabado.
   ─────────────────────────────────────────────────────────── */
const Sintesis = (() => {
  const TAU = Math.PI * 2;
  function azar(semilla) { let s = semilla >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }
  const hz = m => 440 * 2 ** ((m - 69) / 12);

  // Filtro biquad (fórmulas RBJ) sobre un arreglo
  function filtrar(x, sr, tipo, f, q = .707) {
    const w = TAU * Math.min(f, sr * .48) / sr, c = Math.cos(w), a = Math.sin(w) / (2 * q);
    let b0, b1, b2; const a0 = 1 + a, a1 = -2 * c, a2 = 1 - a;
    if (tipo === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
    else if (tipo === 'hp') { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; }
    else { b0 = a; b1 = 0; b2 = -a; }
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < x.length; i++) {
      const y = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = y; x[i] = y;
    }
    return x;
  }
  function pico(x, nivel) {
    let m = 0; for (const v of x) m = Math.max(m, Math.abs(v));
    if (m) for (let i = 0; i < x.length; i++) x[i] *= nivel / m;
    const n = Math.min(300, x.length); for (let i = 0; i < n; i++) x[x.length - 1 - i] *= i / n;   // sin clic al final
    return x;
  }
  const ruido = (n, sem) => { const r = azar(sem), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = r() * 2 - 1; return x; };

  /* ── Batería ────────────────────────────────────────────── */
  function bombo(sr, { f0, f1, tp, ta, hold, dr, clic, dur = .5, lp }) {
    const n = Math.floor(sr * dur), x = new Float32Array(n), r = azar(11); let fase = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      fase += TAU * (f1 + (f0 - f1) * Math.exp(-t / tp) + 900 * Math.exp(-t / .002)) / sr;
      const amp = t < hold ? 1 : Math.exp(-(t - hold) / ta);
      x[i] = Math.tanh(Math.sin(fase) * amp * dr) / Math.tanh(dr) + (r() * 2 - 1) * clic * Math.exp(-t / .0022);
    }
    if (lp) filtrar(x, sr, 'lp', lp);
    return pico(x, .95);
  }
  function caja(sr, { tono, cuerpo, tau, lp, hp = 900, dur = .4 }) {
    const n = Math.floor(sr * dur), z = filtrar(filtrar(ruido(n, 23), sr, 'hp', hp), sr, 'lp', lp), x = new Float32Array(n);
    let a = 0, b = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, baja = 1 + .5 * Math.exp(-t / .012);
      a += TAU * tono * baja / sr; b += TAU * tono * 1.72 * baja / sr;
      x[i] = (Math.sin(a) + .5 * Math.sin(b)) * cuerpo * Math.exp(-t / .06)
        + z[i] * 1.6 * (.75 * Math.exp(-t / tau) + .25 * Math.exp(-t / (tau * .25)));
      x[i] = Math.tanh(x[i] * 1.5);
    }
    return pico(x, .9);
  }
  function palmada(sr, { tau, f = 1250, dur = .4 }) {
    const n = Math.floor(sr * dur), z = filtrar(filtrar(ruido(n, 31), sr, 'bp', f, .9), sr, 'hp', 600), x = new Float32Array(n);
    const inicio = [0, .0105, .0215];
    for (let i = 0; i < n; i++) {
      const t = i / sr; let e = t >= .031 ? Math.exp(-(t - .031) / tau) : 0;
      for (const o of inicio) if (t >= o) e = Math.max(e, Math.exp(-(t - o) / .0045));
      x[i] = z[i] * e;
    }
    return pico(x, .9);
  }
  function metal(sr, dur, sem, conRuido) {
    const n = Math.floor(sr * dur), z = ruido(n, sem), x = new Float32Array(n);
    const f = [205.3, 304.4, 369.6, 522.7, 540, 800].map(v => v * 1.93);
    for (let i = 0; i < n; i++) {
      let s = 0; for (const v of f) s += (i * v / sr) % 1 < .5 ? 1 : -1;
      x[i] = s / 6 * (1 - conRuido) + z[i] * conRuido;
    }
    return x;
  }
  function platillo(sr, { tau, dur, hp = 7000, ruido: r = .5, ataque = 0 }) {
    const x = filtrar(filtrar(metal(sr, dur, 47, r), sr, 'hp', hp), sr, 'hp', hp * .8);
    for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] *= Math.exp(-t / tau) * (ataque ? 1 - Math.exp(-t / ataque) : 1); }
    return pico(x, .8);
  }
  const PERC = {
    blip(sr) { return tonos(sr, .22, [[392, .5, .045], [588, .28, .03], [1510, .22, .008]], .1, 1.06); },
    conga(sr) { return tonos(sr, .3, [[228, .8, .085], [410, .2, .03]], .12, 1.18); },
    aro(sr) { return filtrar(tonos(sr, .12, [[1720, .5, .009], [820, .5, .014], [455, .3, .012]], .25, 1), sr, 'lp', 5200); },
    cencerro(sr) {
      const n = Math.floor(sr * .35), x = new Float32Array(n);
      for (let i = 0; i < n; i++) { const t = i / sr; x[i] = (((i * 540 / sr) % 1 < .5 ? 1 : -1) + ((i * 800 / sr) % 1 < .5 ? 1 : -1)) * (.6 * Math.exp(-t / .02) + .4 * Math.exp(-t / .11)); }
      return pico(filtrar(x, sr, 'bp', 1400, 1.1), .7);
    },
    ride(sr) {
      const x = filtrar(metal(sr, .5, 53, .3), sr, 'hp', 4800);
      for (let i = 0; i < x.length; i++) { const t = i / sr; x[i] = x[i] * Math.exp(-t / .17) + .12 * Math.sin(TAU * 3170 * t) * Math.exp(-t / .1); }
      return pico(x, .6);
    },
  };
  function tonos(sr, dur, partes, clic, baja) {
    const n = Math.floor(sr * dur), x = new Float32Array(n), r = azar(5), fase = partes.map(() => 0);
    for (let i = 0; i < n; i++) {
      const t = i / sr, k = 1 + (baja - 1) * Math.exp(-t / .02);
      partes.forEach(([f, a, tau], j) => { fase[j] += TAU * f * k / sr; x[i] += Math.sin(fase[j]) * a * Math.exp(-t / tau); });
      x[i] += (r() * 2 - 1) * clic * Math.exp(-t / .002);
    }
    return pico(x, .8);
  }
  const KIT = {
    techno: sr => [bombo(sr, { f0: 230, f1: 47, tp: .028, ta: .115, hold: .05, dr: 2.3, clic: .22 }), palmada(sr, { tau: .1 }),
      platillo(sr, { tau: .032, dur: .14 }), PERC.blip(sr), platillo(sr, { tau: .13, dur: .5, hp: 6500 })],
    acid: sr => [bombo(sr, { f0: 215, f1: 49, tp: .026, ta: .11, hold: .045, dr: 2, clic: .32 }), palmada(sr, { tau: .11, f: 1180 }),
      platillo(sr, { tau: .028, dur: .12, hp: 7400, ruido: .6 }), null, platillo(sr, { tau: .14, dur: .5, hp: 6600, ruido: .55 })],
    invernadero: sr => {
      // Gota: un seno que sube de golpe y se apaga, como agua en una maceta
      const n = Math.floor(sr * .3), g = new Float32Array(n); let f = 0;
      for (let i = 0; i < n; i++) { const t = i / sr; f += TAU * 700 * (1 + .9 * (1 - Math.exp(-t / .03))) / sr; g[i] = Math.sin(f) * (1 - Math.exp(-t / .0015)) * (.8 * Math.exp(-t / .035) + .2 * Math.exp(-t / .09)); }
      return [bombo(sr, { f0: 120, f1: 53, tp: .03, ta: .1, hold: .03, dr: 1.1, clic: .05, lp: 1900 }), caja(sr, { tono: 190, cuerpo: .22, tau: .06, lp: 6500, hp: 1500 }),
        platillo(sr, { tau: .03, dur: .13, hp: 5200, ruido: 1, ataque: .011 }), pico(g, .8)];
    },
    house: sr => [bombo(sr, { f0: 190, f1: 50, tp: .03, ta: .14, hold: .04, dr: 1.5, clic: .3 }), palmada(sr, { tau: .13, f: 1050, dur: .5 }),
      platillo(sr, { tau: .03, dur: .13, ruido: .7 }), PERC.conga(sr), platillo(sr, { tau: .15, dur: .55, hp: 6000, ruido: .6 })],
    lofi: sr => [bombo(sr, { f0: 135, f1: 54, tp: .03, ta: .1, hold: .03, dr: 1.2, clic: .1, lp: 2600 }), caja(sr, { tono: 178, cuerpo: .5, tau: .075, lp: 4200, hp: 500 }),
      filtrar(platillo(sr, { tau: .026, dur: .12, hp: 5200, ruido: .8 }), sr, 'lp', 9000), PERC.aro(sr)],
    trap: sr => {
      const s = caja(sr, { tono: 205, cuerpo: .35, tau: .095, lp: 13000, hp: 1400 }), p = palmada(sr, { tau: .12, f: 1500 });
      for (let i = 0; i < Math.min(s.length, p.length); i++) s[i] = s[i] * .75 + p[i] * .6;
      return [bombo(sr, { f0: 260, f1: 48, tp: .02, ta: .1, hold: .02, dr: 1.8, clic: .45 }), pico(s, .9), platillo(sr, { tau: .022, dur: .09, hp: 8000 }), PERC.cencerro(sr)];
    },
    dnb: sr => [bombo(sr, { f0: 270, f1: 58, tp: .018, ta: .085, hold: .03, dr: 2, clic: .4, dur: .35 }), caja(sr, { tono: 196, cuerpo: .75, tau: .085, lp: 12000, hp: 1100 }),
      platillo(sr, { tau: .024, dur: .1, hp: 7600, ruido: .6 }), PERC.ride(sr)],
  };

  /* ── Instrumentos por nota (se estiran un semitono arriba o abajo) ── */
  // Piano: parciales inarmónicos, dos cuerdas que baten, caída en dos etapas y ruido de martillo
  function piano(sr, m) {
    const f0 = hz(m), dur = m < 48 ? 5 : m < 72 ? 4 : 2.6, n = Math.floor(sr * dur), r = azar(100 + m);
    const L = new Float32Array(n), R = new Float32Array(n);
    const B = Math.max(.00012, .00012 * Math.exp((m - 40) * .055)), T = 3.1 * 2 ** (-(m - 45) / 19);
    const tope = Math.min(9500, sr * .42), corte = 1500 + 26 * Math.max(0, m - 30);
    for (let k = 1; k <= 30; k++) {
      const f = k * f0 * Math.sqrt(1 + B * k * k);
      if (f > tope) break;
      const amp = Math.max(.14, Math.abs(Math.sin(k * Math.PI / 7.6))) * k ** -.85 * Math.exp(-f / corte) * (.85 + .3 * r());
      if (amp < .0012 && k > 4) continue;
      const t1 = T * .34 / (1 + .22 * (k - 1)), t2 = T * 1.35 / (1 + .16 * (k - 1));
      const pan = (r() - .5) * .5, cuerdas = k <= 8 ? [-.00022, .00026] : [0];
      for (const des of cuerdas) {
        const w = TAU * f * (1 + des * (1 + r() * .6)) / sr, c = Math.cos(w), s = Math.sin(w), g = amp / cuerdas.length;
        let re = Math.cos(r() * .5), im = Math.sin(r() * .5), e1 = .72 * g, e2 = .28 * g;
        const d1 = Math.exp(-1 / (t1 * sr)), d2 = Math.exp(-1 / (t2 * sr)), gl = 1 - pan, gr = 1 + pan;
        for (let i = 0; i < n; i++) {
          const y = im * (e1 + e2); L[i] += y * gl; R[i] += y * gr;
          const x = re * c - im * s; im = re * s + im * c; re = x; e1 *= d1; e2 *= d2;
        }
      }
    }
    const golpe = filtrar(ruido(Math.floor(sr * .06), 300 + m), sr, 'lp', 900 + m * 22);
    let mx = 0; for (let i = 0; i < n; i++) mx = Math.max(mx, Math.abs(L[i]), Math.abs(R[i]));
    const g = .85 / mx, fin = Math.floor(sr * .08);
    for (let i = 0; i < n; i++) {
      const t = i / sr, sube = 1 - Math.exp(-t / .0011), h = i < golpe.length ? golpe[i] * .16 * Math.exp(-t / .009) + .05 * Math.sin(TAU * 92 * t) * Math.exp(-t / .02) : 0;
      const baja = i > n - fin ? (n - i) / fin : 1;
      L[i] = (L[i] * g * sube + h) * baja; R[i] = (R[i] * g * sube + h * .9) * baja;
    }
    return [L, R];
  }
  // Rhodes: FM con "tine" agudo que se apaga rápido
  function rhodes(sr, m) {
    const n = Math.floor(sr * 3.2), x = new Float32Array(n), w = TAU * hz(m) / sr;
    const ind = 1.15 * 2 ** (-(m - 60) / 22), tine = Math.max(0, .3 - Math.max(0, m - 66) * .012), tau = 1.5 * 2 ** (-(m - 60) / 30);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr; p += w;
      const e = (.7 * Math.exp(-t / tau) + .3 * Math.exp(-t / (tau * .3))) * (1 - Math.exp(-t / .0015));
      x[i] = (Math.sin(p + ind * (.3 + .7 * Math.exp(-t / .55)) * Math.sin(p)) + tine * Math.exp(-t / .22) * Math.sin(p + .7 * Math.exp(-t / .08) * Math.sin(14 * p))) * e;
    }
    return [pico(x, .8)];
  }
  const aditivo = (sr, m, dur, partes) => {
    const n = Math.floor(sr * dur), x = new Float32Array(n), f = hz(m);
    for (const [k, a, tau] of partes) {
      if (f * k > sr * .42) continue;
      const w = TAU * f * k / sr; for (let i = 0; i < n; i++) x[i] += Math.sin(w * i) * a * Math.exp(-i / sr / tau);
    }
    for (let i = 0; i < sr * .002; i++) x[i] *= i / (sr * .002);
    return [pico(x, .8)];
  };
  const INSTRUMENTOS = {
    piano, rhodes,
    campana: (sr, m) => aditivo(sr, m, 2.2, [[1, 1, .75], [2, .5, .5], [3.003, .3, .32], [4.02, .2, .2], [5.43, .08, .1], [6.8, .05, .05]]),
    marimba: (sr, m) => aditivo(sr, m, 1.1, [[1, 1, .3], [2, .18, .2], [4, .4, .1], [9.2, .12, .035]]),
  };

  /* ── Espacio y ambiente ─────────────────────────────────── */
  function sala(sr, seg, brillo) {
    const n = Math.floor(sr * seg), sal = [];
    for (let c = 0; c < 2; c++) {
      const r = azar(701 + c * 97), x = new Float32Array(n), pre = Math.floor(sr * .014); let y = 0;
      for (let i = pre; i < n; i++) {
        const t = (i - pre) / sr, a = Math.max(.04, brillo * Math.exp(-t / (seg * .28)));   // los agudos mueren antes
        y += a * ((r() * 2 - 1) - y);
        x[i] = y / Math.sqrt(a) * Math.exp(-6.9 * t / seg) * Math.min(1, t / .006);
      }
      [[.0043, .5], [.0091, .42], [.0157, .36], [.0231, .3], [.0317, .22], [.0423, .16]].forEach(([t, g], k) => { x[Math.floor(sr * (t * (1 + c * .13) + .004))] += g * (k % 2 ? -1 : 1) * 1.4; });
      sal.push(x);
    }
    return sal;
  }
  function vinilo(sr) {
    const n = Math.floor(sr * 7), sal = [];
    const r = azar(909), clics = Array.from({ length: 95 }, () => [Math.floor(r() * (n - 900)), r() ** 5 * .5 + .02, r()]);
    for (let c = 0; c < 2; c++) {
      const x = filtrar(filtrar(ruido(n, 811 + c), sr, 'lp', 5200), sr, 'hp', 400); for (let i = 0; i < n; i++) x[i] *= .014;
      for (const [i, g, p] of clics) { const w = 25 + p * 60, z = azar(i); for (let k = 0; k < w * 5; k++) x[i + k] += (z() * 2 - 1) * g * Math.exp(-k / w) * (c ? p : 1 - p * .6); }
      sal.push(x);
    }
    return sal;
  }

  // Platillo largo para entrar a una parte, y ruido para el barrido de la subida
  const choque = sr => platillo(sr, { tau: .6, dur: 2.4, hp: 3600, ruido: .72, ataque: .0015 });
  const soplo = sr => ruido(Math.floor(sr * 2), 77);
  return { KIT, INSTRUMENTOS, sala, vinilo, choque, soplo, hz, azar, filtrar };
})();
if (typeof module !== 'undefined') module.exports = Sintesis;
