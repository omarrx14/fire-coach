// Afinación: cada instrumento toca una nota conocida y se mide su frecuencia
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { chrome } = require('./entorno.js');
(async () => {
  const b = await chromium.launch({ ...chrome, args: ['--no-sandbox'] }), p = await b.newPage(); await p.goto('about:blank');
  for (const f of ['teoria.js', 'sintesis.js', 'sonido.js']) await p.addScriptTag({ content: fs.readFileSync(path.join(__dirname, '../src', f), 'utf8').replace(/^if \(typeof module.*$/m, '') });
  const r = await p.evaluate(async () => {
    const sal = [];
    // Autocorrelación normalizada con interpolación, buscando a ±7 semitonos de lo esperado
    const mide = (x, sr, f0) => { let mejor = [0, 0]; const cor = l => { let s = 0, a = 0, c = 0; for (let i = 0; i < x.length - l; i++) { s += x[i] * x[i + l]; a += x[i] ** 2; c += x[i + l] ** 2; } return s / Math.sqrt(a * c + 1e-12); };
      const lo = Math.floor(sr / (f0 * 1.5)), hi = Math.ceil(sr / (f0 / 1.5)); for (let l = lo; l <= hi; l++) { const c = cor(l); if (c > mejor[1]) mejor = [l, c]; } const [l, c] = mejor, a = cor(l - 1), d = cor(l + 1), k = l + .5 * (a - d) / (a - 2 * c + d); return [1200 * Math.log2(sr / k / f0), c]; };
    for (const g in Teoria.GENEROS) for (const [tipo, m] of [['nota', 69], ['nota', 76], ['acorde', 62], ['bajo', 38]]) {
      const oct = tipo === 'nota' && g === 'acid' ? m - 24 : m, sr = 44100, ctx = new OfflineAudioContext(1, sr * .9, sr), M = new Sonido.Motor(ctx), e = Teoria.preset(g); e.macros = e.macros.map((x, i) => (/Vibrato|Glide|Tape|Chorus|Vinilo|Distorsión|Drive|Resonancia|Reese/.test(Teoria.GENEROS[g].macros[i]) ? 0 : /Filtro|Cutoff/.test(Teoria.GENEROS[g].macros[i]) ? 1 : x)); M.poner(e); M.sonando = true;
      if (tipo === 'nota') M.nota(oct, .05, .6, .8); else if (tipo === 'acorde') M.acorde({ notas: [oct], bajo: 38 }, .05, .6, .8, false); else { const h = Sintesis.hz, d = Math.min; M.bajo(oct, .05, .6, .8); }
      const x = (await ctx.startRendering()).getChannelData(0), f0 = 440 * 2 ** ((oct - 69) / 12), ini = Math.floor(sr * (tipo === 'bajo' && g === 'trap' ? .12 : .06)), w = Math.floor(sr * (tipo === 'bajo' ? (g === 'techno' || g === 'invernadero' || g === 'acid' ? .09 : .3) : Math.min(.12, Math.max(.05, 8 / f0)))), [c, q] = mide(x.slice(ini, ini + w), sr, f0); sal.push([g, tipo, oct, Math.round(c), q.toFixed(2)]);
    }
    return sal;
  });
  // Los bajos cortos (techno, acid, invernadero) solo dan unos seis ciclos para medir: ahí el método no distingue menos de 25 cents
  const limite = x => (x[1] === 'bajo' && ['techno', 'acid', 'invernadero'].includes(x[0]) ? 25 : 12); let mal = 0; for (const x of r) if (Math.abs(x[3]) > limite(x)) mal++; console.log(r.map(x => `${x[0]} ${x[1]} ${x[2]}: ${x[3]} cents (${x[4]})`).join('\n')); console.log(mal ? `REVISAR ${mal}` : 'afinación: bien'); await b.close();
})();
