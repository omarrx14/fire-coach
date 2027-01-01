// Presets propios, MIDI y cuenta, de punta a punta en Chrome y con una Fire simulada
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert'), M = require('../src/fire-midi.js'), { chrome, carpeta, APP, dir } = require('./entorno.js');
const URL_ = dir(APP), SAL = carpeta('mid_app');
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); }, si = (x, m) => { n++; assert(x, m); };
(async () => {
  const b = await chromium.launch({ ...chrome, args: ['--no-sandbox'] });
  const errores = [];
  const nueva = async ({ ini, cuenta, contexto, url = URL_ } = {}) => {
    const c = contexto || await b.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true }), p = await c.newPage();
    p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) { errores.push(m.text()); console.log('consola', m.text()); } });
    p.on('pageerror', e => { errores.push(e.message); console.log('ERROR', e.message, (e.stack || '').split('\n')[1]); });
    await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.__pruebas = {}; }); if (ini) await p.addInitScript(ini);
    await p.addInitScript({ path: path.join(__dirname, 'fire-falsa.js') }); if (cuenta) await p.addInitScript({ path: path.join(__dirname, 'cuenta-falsa.js') });
    await p.goto(url); await p.waitForFunction(() => window.__pruebas.est); await p.waitForTimeout(60); return p;
  };
  const ayudas = p => {
    const E = (f, a) => p.evaluate(f, a), hw = (f, ...a) => p.evaluate(([f, a]) => { __fire[f](...a); __pruebas.giros(); }, [f, a]);
    return { E, hw, est: () => E(() => JSON.parse(JSON.stringify(__pruebas.est()))), presets: () => E(() => JSON.parse(JSON.stringify(__pruebas.presets()))), activo: () => E(() => { const a = __pruebas.presets().find(x => x.id === __pruebas.activo()); return a ? a.nombre : null; }),
      con: async (...pasos) => { await hw('tocar', 0x90, M.BOTON.shift, 127); for (const [f, ...a] of pasos) await hw(f, ...a); await hw('tocar', 0x80, M.BOTON.shift, 0); },
      aviso: () => E(() => (document.getElementById('aviso').hidden ? null : document.querySelector('#aviso p').textContent)), letra: id => E(id => __pruebas.mapa(-1)[id].t, id) };
  };
  const musica = e => Object.fromEntries(['genre', 'key', 'scale', 'prog', 'ext', 'inv', 'bpm', 'bars', 'steps', 'melody', 'drums', 'macros', 'toque', 'capas', 'oct'].map(k => [k, e[k]])), B = M.BOTON;

  /* ── Desde la Fire ── */
  const p = await nueva(), { E, hw, est, presets, activo, con, aviso, letra } = ayudas(p);
  await p.click('#conectar'); await p.waitForTimeout(150);
  const oledIgual = async () => {
    await p.waitForTimeout(260);
    const [msg, vis] = await E(() => { const c = document.getElementById('oled').getContext('2d').getImageData(0, 0, 512, 256).data, v = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) v.push(c[((y * 4 + 2) * 512 + x * 4 + 2) * 4] > 128 ? 1 : 0); return [__fire.oled, v]; });
    const d = msg.slice(11, -1), fb = new Array(8192).fill(0);
    for (let X = 0; X < 1024; X++) for (let f = 0; f < 8; f++) { const r = M.MAPA[f][X % 7]; if (d[Math.floor(X / 7) * 8 + (r / 7 | 0)] >> r % 7 & 1) fb[((X >> 7) * 8 + f) * 128 + (X & 127)] = 1; }
    ok(fb, vis, 'OLED igual');
  };
  await con(['boton', B.browser]); let e = await est(); ok(e.mode, 'presets'); await p.waitForTimeout(1000); await oledIgual();
  ok(await E(() => document.querySelector('.apila .t span').textContent), 'Volver');
  // Pad vacío sin SHIFT no hace nada; con SHIFT guarda ahí con nombre automático
  await hw('pad', 20); ok((await presets()).length, 0);
  await con(['pad', 20]); let l = await presets(); ok(l.map(x => [x.lugar, x.nombre, x.tema, x.musica.genre]), [[20, 'Techno en Re menor', 'auto', 'techno']]); ok(await activo(), 'Techno en Re menor'); ok(await letra(20), 'Rem');
  ok(musica(l[0].musica), musica(await est())); si(l[0].puntaje >= 90);
  // Con SHIFT apretado los pads vacíos se encienden y el botón REC dice MIDI
  await hw('tocar', 0x90, B.shift, 127); ok(await letra(3), '+'); ok(await E(() => [...document.querySelectorAll('.bajo .t span')].map(x => x.textContent)), ['Armonía', 'Melodía', 'Ritmo', 'Tensión', 'Shift', 'Rehacer', 'Metrón.', 'Tocar', 'Vaciar', 'MIDI']); await oledIgual(); await hw('tocar', 0x80, B.shift, 0); ok(await letra(3), '');
  // BROWSER regresa; un cambio se nota y no toca el preset guardado
  await hw('boton', B.browser); ok((await est()).mode, 'armonia'); await hw('pad', 4); ok(await p.textContent('#activo'), 'Techno en Re menor, con cambios'); ok((await presets())[0].musica.steps[0], 0);
  const editado = musica(await est());
  // Otro género, otro tema y otra mezcla en el pad 21
  await hw('pad', 15); ok(await activo(), null); await E(() => document.querySelector('#ver-temas').click()); await p.click('[data-tema=marfil]'); await hw('boton', B.modo); await hw('tocar', 0xb0, 0x12, 0x70); await hw('boton', B.modo);
  await con(['boton', B.browser], ['pad', 21]); l = await presets(); ok(l.map(x => [x.lugar, x.nombre, x.tema]), [[20, 'Techno en Re menor', 'auto'], [21, 'Clásica pura en Re menor armónica', 'marfil']]); si(l[1].mezcla[2] < .6);
  const mezclaClas = l[1].mezcla;
  // Cargar cambia música, tema y mezcla; deshacer regresa las tres cosas y el preset que estaba
  await hw('pad', 20); ok([musica(await est()), await activo(), await E(() => __pruebas.ui().tema), await E(() => __pruebas.ui().mezcla)], [l[0].musica, 'Techno en Re menor', 'auto', [.8, .8, .8, .8]]); await oledIgual();
  await hw('boton', B.alt); ok([(await est()).genre, await activo(), await E(() => __pruebas.ui().tema), await E(() => __pruebas.ui().mezcla), await p.textContent('#activo')], ['clasica', l[1].nombre, 'marfil', mezclaClas, l[1].nombre]);
  await con(['boton', B.alt]); ok([(await est()).genre, await activo(), await E(() => __pruebas.ui().tema)], ['techno', 'Techno en Re menor', 'auto']);
  // Deshacer un cambio de género también regresa el preset activo
  await hw('boton', B.browser); await hw('pad', 10); ok([(await est()).genre, await activo()], ['house', null]); await hw('boton', B.alt); ok([(await est()).genre, await activo(), await p.textContent('#activo')], ['techno', 'Techno en Re menor', 'Techno en Re menor']);
  // Guardar encima del activo es directo; encima de otro pide repetir
  await hw('pad', 2); await con(['boton', B.browser], ['pad', 20]); l = await presets(); ok([l.length, l[0].musica.steps[0], l[0].lugar, await p.textContent('#activo')], [2, 2, 20, 'Techno en Re menor']);
  const idClas = l[1].id; await con(['pad', 21]); ok((await presets())[1].id, idClas, 'una vez no reemplaza'); await oledIgual(); await con(['pad', 21]); l = await presets(); ok([l.length, l[1].lugar, l[1].musica.genre], [2, 21, 'techno']); si(l[1].id !== idClas); ok(l[1].nombre, 'Techno en Re menor 2');
  ok(await aviso(), 'Se reemplazó “Clásica pura en Re menor armónica”.'); await p.click('#aviso [data-x=accion]'); l = await presets(); ok(l.map(x => [x.lugar, x.musica.genre]), [[0, 'clasica'], [20, 'techno'], [21, 'techno']]); ok(await activo(), 'Techno en Re menor 2'); ok(await aviso(), null);
  // La espera del reemplazo se olvida si pasa el tiempo o si cambias de modo
  await con(['pad', 0]); await hw('boton', B.step); await con(['boton', B.browser], ['pad', 0]); ok((await presets())[0].musica.genre, 'clasica'); await p.waitForTimeout(5100); await con(['pad', 0]); ok((await presets())[0].musica.genre, 'clasica');
  // Cargar sin dejar de sonar
  await hw('boton', B.play); await p.waitForTimeout(500); await hw('pad', 0); await p.waitForTimeout(500); ok(await E(() => [__pruebas.motor().sonando, __pruebas.motor().genero]), [true, 'clasica']); await hw('pad', 20); await p.waitForTimeout(300); ok(await E(() => [__pruebas.motor().sonando, __pruebas.motor().genero]), [true, 'techno']); await hw('boton', B.stop);
  // Los colores de los LED: el preset activo encendido y los vacíos casi apagados
  const leds = await E(() => __fire.pads.map(x => Math.max(x >> 16, x >> 8 & 127, x & 127))); si(leds[20] > 60 && leds[0] > 10 && leds[0] < leds[20] && leds[40] <= 2, String([leds[20], leds[0], leds[40]]));

  /* ── MIDI ── */
  const baja = async fn => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }), fn()]); const f = path.join(SAL, d.suggestedFilename()); await d.saveAs(f); return [d.suggestedFilename(), fs.readFileSync(f)]; };
  await hw('boton', B.step); let [nom, dat] = await baja(() => con(['boton', B.rec])); ok(nom, 'Techno en Re menor 132 BPM.mid'); ok(dat.subarray(0, 4).toString(), 'MThd'); ok(await E(() => __pruebas.motor().sonando), false);
  ok(await E(() => document.querySelector('#fire .graba').classList.contains('on')), false, 'SHIFT + REC no enciende grabar');
  await p.click('#ver-midi'); ok(await E(() => [document.getElementById('panel-midi').hidden, document.getElementById('panel-temas').hidden, document.getElementById('midi-suelta').hidden, document.getElementById('midi-zip').hidden]), [false, true, false, true]);
  const filas = () => E(() => [...document.querySelectorAll('#midi-pistas li')].map(x => x.children.length ? [x.children[0].textContent, x.children[2].textContent] : x.textContent));
  const f1 = await filas(); ok(f1.map(x => x[0]), ['Acordes', 'Bajo', 'Melodía', 'Batería']); await p.click('#midi-bateria [data-v=canales]'); si((await filas()).length > 4); await p.click('#midi-acordes [data-v=sostenidos]'); si(parseInt((await filas())[0][1]) < parseInt(f1[0][1]) || f1[0][1] === (await filas())[0][1]);
  [nom, dat] = await baja(() => p.click('#bajar-midi')); si(dat.length > 200);
  await hw('boton', B.solo4); ok((await filas()).some(x => x[0] === 'Melodía'), false, 'lo silenciado no sale'); for (const s of [1, 2, 3]) await hw('boton', B['solo' + s]); ok(await E(() => document.getElementById('bajar-midi').disabled), true); await con(['boton', B.rec]); si(/No hay nada que exportar/.test(await aviso())); for (const s of [1, 2, 3, 4]) await hw('boton', B['solo' + s]);
  for (let i = 0; i < 8; i++) { await p.click(`.estante button:nth-child(${i + 1})`); [nom] = await baja(() => p.click('#bajar-midi')); si(/^Akai Fire Composer - [\w ()&-]+ BPM\.mid$/.test(nom), nom); }
  ok(await E(() => document.getElementById('con-bateria').hidden), true, 'Clásica no trae batería');

  /* ── En la PC: guardar con nombre, borrar, recuperar, Ctrl+S ── */
  await p.click('#ver-presets'); ok(await p.getAttribute('#nombre-preset', 'placeholder'), 'Clásica pura en Re menor armónica 2'); await p.fill('#nombre-preset', '  Ñandú   <img src=x onerror=alert(1)>  '); await p.keyboard.press('Enter');
  l = await presets(); ok(l.map(x => x.lugar), [0, 1, 20, 21]); ok(l[1].nombre, 'Ñandú <img src=x onerror=alert(1)>'); ok(await E(() => document.querySelectorAll('img').length), 0); ok(await p.inputValue('#nombre-preset'), l[1].nombre);
  ok(await E(() => [...document.querySelectorAll('#presets > li')].length), 4); ok(await p.textContent('#presets li:nth-child(2) b'), l[1].nombre); ok(await p.getAttribute('#presets li:nth-child(2) [data-preset]', 'aria-pressed'), 'true');
  await p.fill('#nombre-preset', 'Vals'); await p.click('#actualizar'); ok((await presets())[1].nombre, 'Vals'); await p.click('#guardar-preset'); ok((await presets()).map(x => x.nombre)[2], 'Vals 2'); ok(await p.inputValue('#nombre-preset'), 'Vals 2');
  await p.keyboard.press('Escape'); await E(() => document.activeElement.blur()); await p.keyboard.press('Digit4'); si(/con cambios/.test(await p.textContent('#activo'))); await p.keyboard.press('Control+s'); ok(await p.textContent('#activo'), 'Vals 2');
  await p.focus('#nombre-preset'); await p.fill('#nombre-preset', 'Vals lento'); await p.keyboard.press('Control+s'); ok(await activo(), 'Vals lento');
  await p.click('#presets li:nth-child(3) [data-borra]'); ok((await presets()).length, 4); ok([await activo(), await aviso()], [null, 'Se borró “Vals lento”.']); await p.click('#aviso [data-x=accion]'); l = await presets(); ok([l.length, l[2].nombre, l[2].lugar, await activo()], [5, 'Vals lento', 2, 'Vals lento']);
  await p.click('#presets li:nth-child(1) [data-preset]'); ok(await activo(), 'Clásica pura en Re menor armónica'); ok(await E(() => document.activeElement.dataset.preset === undefined), true);
  await p.focus('#presets li:nth-child(4) [data-preset]'); await p.keyboard.press('Enter'); ok(await E(() => document.activeElement.dataset.preset === __pruebas.activo()), true, 'el foco se queda en la tarjeta');
  // SHIFT en pantalla vale para un toque
  await p.click('#fire .bajo button >> nth=4'); await p.click('.apila .t >> nth=0'); ok([(await est()).mode, await E(() => document.querySelector('#fire .bajo button:nth-child(5)').classList.contains('on'))], ['presets', false]);
  await p.click('#fire .bajo button >> nth=4'); await p.click('#fire .pad >> nth=63'); ok((await presets()).map(x => x.lugar), [0, 1, 2, 20, 21, 63]); ok(await E(() => document.querySelector('#fire .bajo button:nth-child(5)').classList.contains('on')), false);
  await p.click('#fire .bajo button >> nth=4'); await p.click('#fire .pad >> nth=1'); ok(await E(() => document.querySelector('#fire .bajo button:nth-child(5)').classList.contains('on')), true, 'espera la confirmación'); const antes1 = (await presets())[1].id; await p.click('#fire .pad >> nth=1'); si((await presets())[1].id !== antes1); ok(await E(() => document.querySelector('#fire .bajo button:nth-child(5)').classList.contains('on')), false);

  /* ── Copia en archivo: exportar, importar en otra computadora, archivos malos ── */
  await p.click('#ver-temas'); await p.click('#crear-tema'); await p.fill('#nombre-tema', 'Mío'); await p.click('#editor [type=submit]'); await p.click('#ver-presets'); await p.fill('#nombre-preset', 'Con tema mío'); await p.click('#guardar-preset');
  const mios = await presets(); si(mios.find(x => x.nombre === 'Con tema mío').temaPropio.nombre === 'Mío'); const [nj, dj] = await baja(() => p.click('#exportar')); ok(nj, 'Akai Fire Composer presets.json'); const J = JSON.parse(dj); ok([J.app, J.version, J.presets.length, J.temas.length], ['Fire Coach', 1, mios.length, 1]);
  const q = await nueva(), Q = ayudas(q); await q.click('#ver-presets'); ok(await Q.E(() => document.getElementById('exportar').disabled), true);
  const subir = async (f, pag = q) => { await pag.setInputFiles('#archivo', f); await pag.waitForTimeout(80); };
  await subir(path.join(SAL, nj)); ok(await Q.aviso(), `Se importaron ${mios.length} presets y 1 tema.`); ok(await Q.presets(), mios); await subir(path.join(SAL, nj)); ok(await Q.aviso(), 'Ese archivo no trae nada nuevo: ya tenías todo.'); ok((await Q.presets()).length, mios.length);
  for (const [t, m] of [['no soy json', /no se puede leer/], ['{"app":"Otra"}', /no es una copia/], ['[]', /no es una copia/], ['null', /no es una copia/], [JSON.stringify({ app: 'Fire Coach', presets: [null, 5, {}, { musica: { genre: 'polka' } }] }), /nada nuevo/]]) { await subir({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(t) }); si(m.test(await Q.aviso()), t); }
  ok(await Q.presets(), mios); await q.click(`[data-preset="${mios.find(x => x.nombre === 'Con tema mío').id}"]`); ok(await Q.E(() => __pruebas.propios().map(t => t.nombre)), ['Mío']);
  // Si se borró el tema, el preset lo trae de regreso
  await q.click('#ver-temas'); await q.click('[data-quita]'); ok(await Q.E(() => [__pruebas.propios().length, __pruebas.ui().tema]), [0, 'auto']); await q.click('#ver-presets'); await q.click(`[data-preset="${mios.find(x => x.nombre === 'Con tema mío').id}"]`); ok(await Q.E(() => [__pruebas.propios().length, __pruebas.ui().tema]), [1, mios.find(x => x.nombre === 'Con tema mío').tema]);
  // Arrastrar el archivo encima
  await Q.E(t => { const d = new DataTransfer(); d.items.add(new File([t], 'copia.json', { type: 'application/json' })); dispatchEvent(new DragEvent('drop', { dataTransfer: d, bubbles: true, cancelable: true })); }, JSON.stringify({ app: 'Fire Coach', version: 1, presets: [{ ...mios[0], id: 'otro', nombre: 'Soltado' }], temas: [] })); await q.waitForTimeout(80); ok(await Q.aviso(), 'Se importó 1 preset.'); si((await Q.presets()).some(x => x.nombre === 'Soltado' && x.lugar === 4));
  // Los 64 lugares llenos
  await subir({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'Fire Coach', version: 1, presets: Array.from({ length: 70 }, (_, i) => ({ ...mios[0], id: 'n' + i, lugar: i, mod: Date.now() + i, nombre: 'N' + i })), temas: [] })) }); const lleno = await Q.presets(); ok([lleno.length, new Set(lleno.map(x => x.lugar)).size], [64, 64]); ok(lleno.filter(x => mios.some(m => m.id === x.id)), mios); si(/no cupieron: solo hay 64 lugares/.test(await Q.aviso()), await Q.aviso()); si(mios.every(m => lleno.some(x => x.id === m.id)), 'los míos se quedan');
  await q.click('#guardar-preset'); si(/están llenos/.test(await Q.aviso())); ok((await Q.presets()).length, 64);

  /* ── Se queda al recargar, y al cambiar el archivo por una versión nueva en otra carpeta ── */
  await p.waitForTimeout(400); const guardado = await presets(), act = await activo(); const lista = pag => pag.waitForFunction(() => window.__pruebas?.est).then(() => pag.waitForTimeout(60)); await p.reload(); await lista(p); ok(await presets(), guardado); ok([await activo(), await p.textContent('#activo')], [act, act]);
  const copia = path.join(carpeta('otra carpeta'), 'Akai Fire Composer (1).html'); fs.copyFileSync(APP, copia); const p2 = await nueva({ contexto: p.context(), url: dir(copia) }); console.log('mismo guardado en otra carpeta:', (await ayudas(p2).presets()).length === guardado.length); await p2.close();
  // Guardado de la versión anterior (sin presets) y guardado dañado
  const viejo = await nueva({ ini: () => { if (!localStorage.getItem('fire-coach:v1')) localStorage.setItem('fire-coach:v1', JSON.stringify({ est: { genre: 'trap', key: 1, scale: 'menor', prog: 'pop', ext: 'septima', inv: 1, bpm: 141, bars: 2, steps: Array(16).fill(3), melody: Array(16).fill(-1), drums: Array(4).fill('1000100010001000'), macros: [.1, .2, .3, .4], sel: 3, melSel: 2, mode: 'ritmo' }, ui: { banco: 'macros', mezcla: [.5, .6, .7, .8], tema: 'pabc' }, propios: [{ id: 'pabc', nombre: 'Viejo', campo: '#123456', casco: '#111111', acento: '#ff0000', grados: ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffffff'], bateria: ['#ff0000', '#00ff00', '#0000ff', '#ffff00'] }] })); } });
  const V = ayudas(viejo); e = await V.est(); ok([e.genre, e.key, e.bpm, e.mode, e.sel, (await V.presets()).length, await V.E(() => __pruebas.propios().map(t => [t.id, t.nombre])), await V.E(() => __pruebas.ui().tema)], ['trap', 1, 141, 'ritmo', 3, 0, [['pabc', 'Viejo']], 'pabc']);
  ok(await V.E(() => [localStorage.getItem('fire-coach:v1') !== null, JSON.parse(localStorage.getItem('fire-coach:v2')).migrado]).catch(() => 0), [true, true]);
  const tarde = await nueva(), Ta = ayudas(tarde); await tarde.waitForTimeout(400); await Ta.E(() => localStorage.setItem('fire-coach:v1', JSON.stringify({ propios: [{ id: 'ptarde', nombre: 'Tardío', campo: '#224466', casco: '#101010', acento: '#ff8800', grados: ['#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffffff'], bateria: ['#ff0000', '#00ff00', '#0000ff', '#ffff00'] }] }))); let vueltas = 0; do { await tarde.waitForTimeout(200); await tarde.reload(); await lista(tarde); vueltas++; } while (vueltas < 8 && !(await Ta.E(() => __pruebas.propios().length))); console.log('tema de la versión anterior: apareció en la vuelta', vueltas); ok(await Ta.E(() => __pruebas.propios().map(t => t.nombre)), ['Tardío']); await tarde.click('#ver-temas'); await tarde.click('[data-quita]'); await tarde.waitForTimeout(400); await tarde.reload(); await lista(tarde); ok(await Ta.E(() => __pruebas.propios().length), 0, 'borrado no regresa'); await tarde.context().close();
  for (const malo of ['{"presets":5,"vistos":{},"borrados":7,"ui":{"midi":3}}', '{"presets":[{"musica":{"genre":"__proto__"}}],"activo":{"a":1}}', '{"est":{"genre":"toString"}}', '[1]', '"x"', '{"propios":[null,3,{"id":"<b>"}]}']) for (const k of ['v1', 'v2']) { const m = await nueva({ ini: `localStorage.setItem('fire-coach:${k}', ${JSON.stringify(malo)})` }); ok((await ayudas(m).est()).genre, 'techno', malo); ok((await ayudas(m).presets()).length, 0); await m.context().close(); }
  const enBase = (pag, cosas) => pag.evaluate(cosas => new Promise(si => { const r = indexedDB.open('fire-coach', 1); r.onsuccess = () => { const t = r.result.transaction('cosas', 'readwrite'), a = t.objectStore('cosas'); for (const [k, v] of cosas) v === null ? a.delete(k) : a.put(v, k); t.oncomplete = () => { r.result.close(); si(); }; }; }), cosas), deBase = pag => pag.evaluate(() => new Promise(si => { const r = indexedDB.open('fire-coach', 1); r.onsuccess = () => { const q = r.result.transaction('cosas').objectStore('cosas').getAllKeys(); q.onsuccess = () => { r.result.close(); si(q.result); }; }; }));
  const rota = await nueva(), Ro = ayudas(rota); await rota.waitForTimeout(400); await rota.evaluate(() => { onpagehide = null; }); await enBase(rota, [['preset-x', 5], ['preset-y', { musica: { genre: 'zz' } }], ['tema-q', null], ['tema-w', 'hola'], ['sesion', { t: 9e15, est: 7, ui: null, activo: [], vistos: 3 }], ['preset-buena', { ...mios[0], id: 'buena' }]]); await rota.reload(); await lista(rota); ok([(await Ro.est()).genre, (await Ro.presets()).map(x => x.id)], ['techno', ['buena']]);

  /* ── Lo que localStorage pierde en un archivo local, la base no ── */
  const seco = await nueva(), Se = ayudas(seco); await seco.click('#ver-presets'); let perdidos = 0, alVuelo = 0;
  for (let i = 0; i < 25; i++) { await seco.fill('#nombre-preset', 'Rec ' + i); await seco.click('#guardar-preset'); if (i % 2) await seco.waitForTimeout(40); await seco.reload(); await lista(seco); const x = await Se.presets(); if (!x.some(y => y.nombre === 'Rec ' + i)) { i % 2 ? perdidos++ : alVuelo++; await seco.click('#ver-presets'); await seco.fill('#nombre-preset', 'Rec ' + i); await seco.click('#guardar-preset'); await seco.waitForTimeout(100); await seco.click('#ver-presets'); } await seco.click('#ver-presets'); }
  console.log('recargar en el mismo instante de guardar: se perdieron', alVuelo, 'de 13; 40 ms después:', perdidos, 'de 12'); ok(perdidos, 0, 'recargar después de guardar'); await seco.evaluate(() => localStorage.clear()); await seco.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('lleno'); }; }); await seco.reload(); await lista(seco); ok((await Se.presets()).length, 25);
  // Dos pestañas: ninguna pisa a la otra, y al volver a una se ve lo que hizo la otra
  const otra = await nueva({ contexto: seco.context() }), Ot = ayudas(otra); await otra.click('#ver-presets'); await otra.fill('#nombre-preset', 'De la otra'); await otra.click('#guardar-preset'); await seco.bringToFront(); await seco.click('#ver-presets'); await seco.fill('#nombre-preset', 'De esta'); await seco.click('#guardar-preset'); await seco.evaluate(() => dispatchEvent(new Event('focus'))); await seco.waitForTimeout(150);
  ok((await Se.presets()).length, 27); si((await Se.presets()).some(x => x.nombre === 'De la otra')); await otra.evaluate(() => dispatchEvent(new Event('focus'))); await otra.waitForTimeout(150); ok((await Ot.presets()).map(x => x.id).sort(), (await Se.presets()).map(x => x.id).sort());
  await otra.click(`[data-borra="${(await Ot.presets()).find(x => x.nombre === 'De esta').id}"]`); await seco.evaluate(() => dispatchEvent(new Event('focus'))); await seco.waitForTimeout(150); ok((await Se.presets()).length, 26); await otra.reload(); await lista(otra); ok((await Ot.presets()).length, 26);
  // Sin base de datos se sigue guardando en el respaldo, y sin ninguno de los dos lo dice
  const sinb = await nueva({ ini: () => { indexedDB.open = () => { throw new Error('no'); }; } }), Sb = ayudas(sinb); await sinb.click('#ver-presets'); await sinb.fill('#nombre-preset', 'Respaldo'); await sinb.click('#guardar-preset'); await sinb.waitForTimeout(700); ok(await Sb.aviso(), null); await sinb.reload(); await lista(sinb); ok((await Sb.presets()).map(x => x.nombre), ['Respaldo']);
  const nada = await nueva({ ini: () => { indexedDB.open = () => { throw new Error('no'); }; Storage.prototype.setItem = () => { throw new Error('no'); }; } }); await nada.click('#ver-presets'); await nada.click('#guardar-preset'); await nada.waitForTimeout(100); si(/No se pudo guardar en este navegador/.test(await ayudas(nada).aviso()));
  for (const x of [rota, seco, sinb, nada]) await x.context().close();

  /* ── Cuenta (página publicada) ── */
  const mapa = p => p.evaluate(() => [...__cuenta.firme.keys()].sort()), espera = async (p, fn, m) => { for (let i = 0; i < 80; i++) { if (await p.evaluate(fn)) return; await p.waitForTimeout(50); } assert(false, 'no llegó: ' + m); };
  const cinco = guardado.slice(0, 5), arranque = JSON.stringify({ presets: cinco, propios: J.temas });
  const r = await nueva({ cuenta: true, ini: `if (!localStorage.getItem('fire-coach:v1')) localStorage.setItem('fire-coach:v1', ${JSON.stringify(arranque)}); window.__cuentaInicial = { 'preset-deotro': ${JSON.stringify({ ...guardado[0], id: 'deotro', nombre: 'Del celular', lugar: 0, mod: 5 })}, basura: { a: 1 } };` }), R = ayudas(r);
  await espera(r, () => __cuenta.firme.size === 8, 'subida inicial'); await r.waitForTimeout(200); ok((await R.presets()).length, 6); si((await R.presets()).some(x => x.nombre === 'Del celular')); ok(new Set((await R.presets()).map(x => x.lugar)).size, 6); ok(await R.E(() => [__cuenta.maxJuntas <= 3, __cuenta.encimadas || 0, __cuenta.escrituras.length]), [true, 0, 6], 'cada cosa se sube una sola vez');
  await r.click('#ver-presets'); si(/en tu cuenta/.test(await r.textContent('#nota-presets')));
  // Guardar varias veces seguidas manda solo lo último
  await R.E(() => { __cuenta.demora = 500; }); await r.fill('#nombre-preset', 'Rápido'); await r.click('#guardar-preset'); for (let i = 0; i < 6; i++) { await r.evaluate(() => document.querySelector('#fire .pad').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', button: 0 }))); await r.keyboard.press('Control+s'); } const idR = await R.E(() => __pruebas.activo()); await r.waitForTimeout(1600); await R.E(() => { __cuenta.demora = 60; });
  ok(await R.E(id => { const a = __cuenta.firme.get('preset-' + id), b = __pruebas.presets().find(x => x.id === id); return [a.mod === b.mod, __cuenta.escrituras.filter(x => x[0] === 'preset-' + id).length <= 3, __cuenta.encimadas || 0]; }, idR), [true, true, 0]);
  // Borrar aquí borra allá; deshacer rápido no lo pierde
  await r.click(`[data-borra="${idR}"]`); await r.click('#aviso [data-x=accion]'); await r.waitForTimeout(500); ok(await R.E(id => [__cuenta.firme.has('preset-' + id), __pruebas.presets().some(x => x.id === id)], idR), [true, true]);
  await r.click(`[data-borra="${idR}"]`); await r.waitForTimeout(30); await r.click('#aviso [data-x=accion]'); await r.waitForTimeout(500); ok(await R.E(id => [__cuenta.firme.has('preset-' + id), __pruebas.presets().some(x => x.id === id)], idR), [true, true]);
  await r.click(`[data-borra="${idR}"]`); await r.waitForTimeout(400); ok(await R.E(id => [__cuenta.firme.has('preset-' + id), __pruebas.presets().some(x => x.id === id), __pruebas.borrados.size], idR), [false, false, 0]);
  // Otro aparato borra, cambia y agrega
  const [uno, dos] = await R.presets(); await R.E(id => __cuenta.fuera('preset-' + id, null), uno.id); await r.waitForTimeout(100); si(!(await R.presets()).some(x => x.id === uno.id), 'borrado en otro aparato'); await R.E(d => __cuenta.fuera('preset-' + d.id, d), { ...dos, nombre: 'Cambiado allá', mod: Date.now() + 1000 }); await r.waitForTimeout(100); ok((await R.presets()).find(x => x.id === dos.id).nombre, 'Cambiado allá');
  // Un fallo al subir nunca borra lo local ni se queda reintentando
  await R.E(() => { __cuenta.falla = () => 'quota_exceeded'; __cuenta.escrituras.length = 0; }); await r.fill('#nombre-preset', 'No cabe'); await r.click('#guardar-preset'); await r.waitForTimeout(700); si(/ya no tiene espacio/.test(await R.aviso())); si((await R.presets()).some(x => x.nombre === 'No cabe')); ok(await R.E(() => __cuenta.escrituras.length), 1); await R.E(() => __cuenta.fuera('preset-zz', null)); await r.waitForTimeout(200); ok(await R.E(() => __cuenta.escrituras.length), 1); si((await R.presets()).some(x => x.nombre === 'No cabe'));
  await R.E(() => { let k = 0; __cuenta.falla = () => (k++ ? null : 'unavailable'); }); await r.fill('#nombre-preset', 'A la segunda'); await r.click('#guardar-preset'); await espera(r, () => [...__cuenta.firme.values()].some(x => x.nombre === 'A la segunda'), 'reintento');
  // Al volver a abrir, lo que faltaba sube
  await R.E(() => { __cuenta.falla = null; }); const firme = await R.E(() => Object.fromEntries(__cuenta.firme)); await r.waitForTimeout(400); const antesR = await R.presets(); await r.addInitScript(f => { window.__cuentaInicial = f; }, firme); await r.reload(); await lista(r); await espera(r, () => [...__cuenta.firme.values()].some(x => x.nombre === 'No cabe'), 'sube al volver'); ok((await R.presets()).map(x => x.id).sort(), antesR.map(x => x.id).sort());
  // Una cuenta vacía o de otra persona no borra lo que hay aquí
  await r.waitForTimeout(500); const quedan = (await R.presets()).map(x => x.id).sort(); si(quedan.length > 4); await r.addInitScript(() => { window.__cuentaInicial = {}; }); await r.reload(); await lista(r); await r.waitForTimeout(1200); ok((await R.presets()).map(x => x.id).sort(), quedan); ok(await R.E(() => [...__cuenta.firme.keys()].filter(k => /^preset/.test(k)).length), quedan.length);
  await r.addInitScript(x => { window.__usuario = 'u_2'; window.__cuentaInicial = { 'preset-deB': x }; }, { ...guardado[0], id: 'deB', nombre: 'De B', lugar: 50 }); await r.reload(); await lista(r); await r.waitForTimeout(1200); ok((await R.presets()).map(x => x.id).sort(), [...quedan, 'deB'].sort());
  // Descargas en la página publicada: ZIP y JSON
  await r.click('#ver-midi'); ok(await r.textContent('#bajar-midi'), 'Descargar MIDI en ZIP'); await r.click('#bajar-midi'); await r.waitForTimeout(50); const z = await R.E(() => __cuenta.guardados[0]); si(/\.zip$/.test(z.filename)); fs.writeFileSync(path.join(SAL, 'publicada.zip'), Buffer.from(z.data)); await r.click('#ver-presets'); await r.click('#exportar'); await r.waitForTimeout(50); ok(await R.E(() => __cuenta.guardados[1].filename), 'Akai Fire Composer presets.json');
  await R.E(() => { document.getElementById('aviso').hidden = true; __cuenta.negar = 'declined'; }); await r.click('#exportar'); await r.waitForTimeout(50); ok(await R.aviso(), null); await R.E(() => { __cuenta.negar = 'host_unavailable'; }); await r.click('#exportar'); await r.waitForTimeout(50); si(/no puede guardar archivos/.test(await R.aviso()));
  // Pierde la cuenta a medio camino, o quien la ve no puede guardar: se queda en el navegador y lo dice
  await R.E(() => __cuenta.error({ code: 'revoked' })); si(/en este navegador/.test(await r.textContent('#nota-presets'))); const cu = (await R.presets()).length; await r.fill('#nombre-preset', 'Solo aquí'); await r.click('#guardar-preset'); ok((await R.presets()).length, cu + 1);
  const s = await nueva({ cuenta: true }), S = ayudas(s); await s.waitForTimeout(200); await S.E(() => { __cuenta.falla = () => 'invalid_argument'; }); await s.click('#ver-presets'); await s.fill('#nombre-preset', 'Invitado'); await s.click('#guardar-preset'); await s.waitForTimeout(400); si((await S.presets()).some(x => x.nombre === 'Invitado')); si(/en este navegador/.test(await s.textContent('#nota-presets'))); ok(await S.E(() => __cuenta.escrituras.length), 1);
  const t = await nueva({ cuenta: true, ini: () => { window.__sinCapacidades = true; } }), T_ = ayudas(t); await t.click('#ver-presets'); await t.click('#guardar-preset'); ok((await T_.presets()).length, 1); si(/en este navegador/.test(await t.textContent('#nota-presets')));

  /* ── Mil eventos al azar con la vista de presets de por medio ── */
  await p.click('#conectar'); await p.waitForTimeout(100);
  await E(() => { let sem = 7; const az = n => (sem = (sem * 16807) % 2147483647) % n, B = [0x19, 0x1a, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2c, 0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34]; HTMLAnchorElement.prototype.click = () => {}; for (let i = 0; i < 3000; i++) { const x = az(20); if (x < 11) __fire.pad(az(64), 1 + az(127)); else if (x < 13) { __fire.tocar(0x90, 0x2f + az(2), 127); } else if (x < 15) __fire.tocar(0x80, 0x2f, 0); else if (x < 18) __fire.boton(B[az(20)]); else __fire.tocar(0xb0, [0x10, 0x11, 0x12, 0x13, 0x76][az(5)], az(2) ? 1 + az(20) : 127 - az(20)); } __fire.tocar(0x80, 0x2f, 0); __fire.boton(0x34); });
  await p.waitForTimeout(600); const fin = await presets(); ok(new Set(fin.map(x => x.lugar)).size, fin.length); ok(new Set(fin.map(x => x.id)).size, fin.length); si(fin.every(x => x.lugar >= 0 && x.lugar < 64)); console.log('presets tras el azar:', fin.length);
  ok(errores, []); console.log('archivos:', n, 'comprobaciones bien'); await b.close();
})().catch(e => { console.error('FALLA', e.message, '\n', (e.stack || '').split('\n').filter(x => /test\.js/.test(x)).join('\n')); process.exit(1); });
