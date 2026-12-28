// Renderiza cada género fuera de línea en Chrome y guarda WAV para medirlos
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), { chrome, temporal } = require('./entorno.js');
const src = f => fs.readFileSync(path.join(__dirname, '../src', f), 'utf8');
(async () => {
  const b = await chromium.launch({ ...chrome, args: ['--no-sandbox'] });
  const p = await b.newPage(); p.on('console', m => console.log('  [página]', m.text())); p.on('pageerror', e => console.log('  [error]', e.message));
  await p.goto('about:blank');
  for (const f of ['teoria.js', 'coach.js', 'cancion.js', 'sintesis.js', 'sonido.js']) await p.addScriptTag({ content: src(f).replace(/^if \(typeof module.*$/m, '') });
  const casos = JSON.parse(process.argv[2] || 'null') || ['techno', 'acid', 'house', 'lofi', 'invernadero', 'trap', 'dnb', 'clasica'].map(g => ({ id: g, genre: g }));
  const wav = f => temporal('wav', f); fs.mkdirSync(temporal('wav'), { recursive: true });
  for (const c of casos) {
    const r = await p.evaluate(async c => {
      const e = { ...Teoria.preset(c.genre), ...(c.est || {}) }, sr = 44100, vueltas = c.vueltas || 2;
      const can = c.forma && Cancion.formar(e, null, c.forma).can; if (can && c.orden) can.orden = c.orden; const plan = can && Cancion.plan(e, can), total = plan ? plan.length * 64 : Teoria.largo(e) * vueltas, seg = total * 15 / e.bpm * (c.genre === 'clasica' ? 1.14 : 1) + (plan ? 5 : 2.5);
      const ctx = new OfflineAudioContext(2, Math.ceil(seg * sr), sr), m = new Sonido.Motor(ctx);
      m.sonando = true; m.poner(e, c.mezcla, c.mudas, c.filas); if (c.crudo) { m.comp.ratio.value = 1; m.lim.ratio.value = 1; m.comp.threshold.value = 0; m.lim.threshold.value = 0; } m.vinilo(c.genre === 'lofi');
      let t = .1; const t0 = performance.now();
      const marcas = []; if (plan) { m.plan = plan; m.u = 0; m.abs = 0; m.t = t; m.cola = []; m.puesta = null; let u = -1; while (m.u <= plan.length) { if (m.u !== u && plan[m.u]) { u = m.u; if (plan[u].entra) marcas.push([plan[u].rol, m.t]); } if (!m.pasoCancion()) break; } marcas.push(['cierre', m.t]); }
      else for (let a = 0; a < total; a++) { m.programar(a % Teoria.largo(e), t); t += m.duracion(a); }
      const t1 = performance.now(), buf = await ctx.startRendering(), t2 = performance.now();
      const L = buf.getChannelData(0), R = buf.getChannelData(1), pcm = new Int16Array(L.length * 2); let mx = 0, malos = 0;
      for (let i = 0; i < L.length; i++) { for (const [j, x] of [[0, L[i]], [1, R[i]]]) { if (!Number.isFinite(x)) malos++; mx = Math.max(mx, Math.abs(x)); pcm[i * 2 + j] = Math.max(-1, Math.min(1, x)) * 32767; } }
      const u = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
      return { b64: btoa(s), mx, malos, seg, prog: t1 - t0, render: t2 - t1, marcas };
    }, c);
    const d = Buffer.from(r.b64, 'base64'), h = Buffer.alloc(44);
    h.write('RIFF', 0); h.writeUInt32LE(36 + d.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(44100, 24); h.writeUInt32LE(176400, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(d.length, 40);
    fs.writeFileSync(wav(c.id + '.wav'), Buffer.concat([h, d])); if (r.marcas.length) fs.writeFileSync(wav(c.id + '.json'), JSON.stringify(r.marcas));
    console.log(c.id.padEnd(16), 'pico', r.mx.toFixed(3), r.malos ? 'NaN!' : '', `${r.seg.toFixed(1)} s`, `programar ${r.prog.toFixed(0)} ms, render ${r.render.toFixed(0)} ms (${(r.seg * 1000 / r.render).toFixed(0)}x tiempo real)`);
  }
  console.log('WAV en', temporal('wav')); await b.close();
})();
