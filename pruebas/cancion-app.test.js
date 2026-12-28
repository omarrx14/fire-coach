// Modo canción, toque, tensión y la frase por dentro, de punta a punta en Chrome y con una Fire simulada
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), assert = require('assert'), M = require('../src/fire-midi.js'), { chrome, carpeta, APP, dir } = require('./entorno.js');
const URL_ = dir(APP), SAL = carpeta('mid_cancion'), B = M.BOTON;
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); }, si = (x, m) => { n++; assert(x, m); };
(async () => {
  const b = await chromium.launch({ ...chrome, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }), errores = [];
  // Todo lo que se escribe en la OLED tiene que caber en 128 columnas
  const desborde = new Set(), vigilar = p => p.evaluate(() => { window.__desborde = new Set(); const f = Oled.Pantalla.prototype.texto; Oled.Pantalla.prototype.texto = function (t, x, y, e = 1, al = 0, v = 1) { const w = this.ancho(t, e), x0 = Math.round(x - w * al); if (x0 < 0 || x0 + w > 128) window.__desborde.add(`${t} (${w})`); return f.call(this, t, x, y, e, al, v); }; });
  const recarga = async p => { (await p.evaluate(() => [...window.__desborde])).forEach(x => desborde.add(x)); await p.reload(); await p.waitForFunction(() => window.__pruebas.est); await p.waitForTimeout(150); await vigilar(p); };
  const nueva = async ({ ini, contexto } = {}) => {
    const c = contexto || await b.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true }), p = await c.newPage();
    p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) { errores.push(m.text()); console.log('consola', m.text()); } });
    p.on('pageerror', e => { errores.push(e.message); console.log('ERROR', e.message, (e.stack || '').split('\n').slice(1, 3).join('\n')); });
    await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.__pruebas = {}; }); if (ini) await p.addInitScript(ini);
    await p.addInitScript({ path: path.join(__dirname, 'fire-falsa.js') }); await p.goto(URL_); await p.waitForFunction(() => window.__pruebas.est); await p.waitForTimeout(60);
    await vigilar(p);
    return p;
  };
  const p = await nueva(), E = (f, a) => p.evaluate(f, a), hw = (f, ...a) => p.evaluate(([f, a]) => { __fire[f](...a); __pruebas.giros(); }, [f, a]), bot = id => hw('boton', B[id]);
  const est = () => E(() => JSON.parse(JSON.stringify(__pruebas.est()))), can = () => E(() => JSON.parse(JSON.stringify(__pruebas.can()))), motor = () => E(() => { const m = __pruebas.motor(); return { sonando: m.sonando, plan: !!m.plan, u: m.u, abs: m.abs }; });
  const con = async (...pasos) => { await hw('tocar', 0x90, B.shift, 127); for (const [f, ...a] of pasos) await hw(f, ...a); await hw('tocar', 0x80, B.shift, 0); }, luz = id => E(k => __fire.luces[k], B[id]), espera = async (fn, m, t = 8000) => { try { await p.waitForFunction(fn, null, { timeout: t }); } catch { assert(false, 'no llegó: ' + m); } };
  const oledIgual = async () => {
    await p.waitForTimeout(240);
    const [msg, vis] = await E(() => { const c = document.getElementById('oled').getContext('2d').getImageData(0, 0, 512, 256).data, v = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) v.push(c[((y * 4 + 2) * 512 + x * 4 + 2) * 4] > 128 ? 1 : 0); return [__fire.oled, v]; });
    const d = msg.slice(11, -1), fb = new Array(8192).fill(0); for (let X = 0; X < 1024; X++) for (let f = 0; f < 8; f++) { const r = M.MAPA[f][X % 7]; if (d[Math.floor(X / 7) * 8 + (r / 7 | 0)] >> r % 7 & 1) fb[((X >> 7) * 8 + f) * 128 + (X & 127)] = 1; }
    ok(fb, vis, 'OLED igual');
  };
  const cuadra = async m => { const [e, k] = [await est(), await can()]; ok(Object.fromEntries(Object.keys(k.secc[k.rol]).map(x => [x, e[x]])), k.secc[k.rol], 'est es la parte elegida: ' + m); };
  await p.click('#conectar'); await p.waitForTimeout(150);

  /* ── Armar la canción desde la Fire ── */
  const loop = await est(); ok(await can(), null); await bot('song'); let e = await est(), k; ok([e.mode, await E(() => __pruebas.ui().cancion), await luz('song'), await can()], ['cancion', true, 4, null]); await p.waitForTimeout(800); await oledIgual();
  ok([await p.isVisible('#total'), await p.textContent('#veredicto'), await p.isVisible('#mira')], [false, 'Sin armar', false]); si(/Club/.test(await p.textContent('#c-vacia')));
  // PLAY sin canción toca el loop
  await bot('play'); ok((await motor()).plan, false); await bot('stop');
  // BROWSER arma la forma típica; todas las partes tienen lo suyo y tu loop queda intacto
  const promesa = await E(() => __pruebas.sugC().nuevoTotal); await bot('browser'); k = await can(); ok(k.orden.length, 24); ok([k.rol, await E(() => __pruebas.notaC().total)], ['coro', promesa]); for (const x of ['steps', 'melody', 'drums', 'macros', 'key', 'scale']) ok(k.secc.coro[x], loop[x]); await cuadra('al armar');
  ok(await E(() => __pruebas.mapa(-1).slice(8, 16).map(x => !!x.on)), [false, false, true, false, false, false, false, true]); ok(await p.textContent('#c-dura'), '2:55, 96 compases'); await oledIgual();
  // Deshacer quita la canción completa; rehacer la regresa
  await bot('alt'); ok(await can(), null); await con(['boton', B.alt]); ok(await can(), k);
  // Cada forma, desde su pad
  const largos = []; for (let i = 0; i < 7; i++) { await hw('pad', 8 + i); largos.push((await can()).orden.length); ok(await E(i => __pruebas.mapa(-1)[8 + i].on, i), true); await cuadra('forma ' + i); } si(new Set(largos).size > 3, largos.join()); await hw('pad', 8);
  k = await can(); ok(k.orden, ['intro', 'verso', 'verso', 'coro', 'coro', 'final']);

  /* ── Línea de tiempo ── */
  await hw('pad', 1); ok((await can()).rol, 'verso'); ok((await est()).capas, [true, true, true, false]); await cuadra('verso');
  await hw('pad', 16 + 8); ok((await can()).orden, [...k.orden, 'verso', 'verso', 'verso']); await bot('alt'); ok((await can()).orden, k.orden); ok((await can()).rol, 'verso', 'deshacer no cambia de parte si ya la estabas viendo');
  await hw('pad', 16 + 0); ok((await can()).orden[0], 'verso'); await hw('pad', 16 + 0); ok((await can()).orden, k.orden.slice(1)); await bot('alt'); await bot('alt'); ok((await can()).orden, k.orden);
  // Cursor, bloques, alargar y acortar
  await hw('pad', 16 + 5); await bot('alt'); ok(await E(() => __pruebas.cur()), 5); await bot('izq'); ok([await E(() => __pruebas.cur()), (await can()).rol], [4, 'coro']); await con(['boton', B.izq]); ok([await E(() => __pruebas.cur()), (await can()).rol], [1, 'verso']); await con(['boton', B.der], ['boton', B.der]); ok([await E(() => __pruebas.cur()), (await can()).rol], [5, 'final']);
  await con(['boton', B.izq]); await bot('arriba'); ok((await can()).orden, ['intro', 'verso', 'verso', 'coro', 'coro', 'coro', 'final']); await bot('abajo'); await bot('abajo'); await bot('abajo'); ok((await can()).orden, ['intro', 'verso', 'verso', 'final']); await cuadra('al quitar el coro'); for (let i = 0; i < 4; i++) await bot('alt'); ok((await can()).orden, k.orden);
  // Una parte nueva sale del loop; SHIFT la rehace; el loop base no se rehace
  await hw('pad', 6); ok((await can()).rol, 'puente'); si((await can()).secc.puente); ok(await E(() => __pruebas.mapa(-1).slice(16, 64).some(x => x.s)), true); await bot('step'); await hw('pad', 4); const roto = (await can()).secc.puente.steps; await bot('song'); ok([(await est()).mode, (await can()).rol], ['cancion', 'puente']); await con(['pad', 6]); si(String((await can()).secc.puente.steps) !== String(roto)); const antes = await can(); await hw('pad', 4); await con(['pad', 4]); ok((await can()).secc, antes.secc);
  // La cuadrícula completa: 48 pads y ni uno más
  await hw('pad', 63); ok((await can()).orden.length, 48); await oledIgual(); await bot('arriba'); ok((await can()).orden.length, 48); ok(await p.isDisabled('#c-mas'), true); await bot('alt'); await hw('pad', 15); ok((await can()).rellenos, false); await hw('pad', 15); ok((await can()).rellenos, true);

  /* ── Editar una parte no toca las otras; la tonalidad y las perillas mueven todo, con SHIFT solo una ── */
  await hw('pad', 1); k = await can(); await bot('step'); await hw('pad', 32); await hw('pad', 3); let q = await can(); ok(q.secc.verso.steps[0], 3); ok(q.secc.coro, k.secc.coro); ok(await luz('song'), 4, 'sigue en canción aunque edites');
  await hw('tocar', 0xb0, 0x76, 1); q = await can(); for (const r in q.secc) ok(q.secc[r].key, (k.secc[r].key + 1) % 12, 'todas suben: ' + r); await con(['tocar', 0xb0, 0x76, 1]); k = await can(); ok([k.secc.verso.key, k.secc.coro.key], [(q.secc.verso.key + 1) % 12, q.secc.coro.key]); await cuadra('tonalidad');
  await hw('tocar', 0xb0, 0x11, 5); q = await can(); for (const r in q.secc) si(Math.abs(q.secc[r].macros[1] - Math.min(1, k.secc[r].macros[1] + .08)) < 1e-9, 'filtro ' + r); await con(['tocar', 0xb0, 0x11, 0x7b]); k = await can(); si(Math.abs(k.secc.verso.macros[1] - q.secc.verso.macros[1] + .08) < 1e-9); ok(k.secc.coro.macros, q.secc.coro.macros);
  // Octava de la melodía y capas por parte; escribir en una capa apagada la enciende
  await con(['boton', B.arriba], ['boton', B.arriba]); ok((await est()).oct, 1); ok((await can()).secc.coro.oct, 0); await con(['boton', B.abajo], ['boton', B.abajo], ['boton', B.abajo]); ok((await est()).oct, -1); await con(['boton', B.arriba]); await bot('note'); ok((await est()).capas[3], false); await hw('pad', 2); ok([(await est()).capas[3], (await can()).secc.verso.capas[3]], [true, true]); await bot('alt'); ok((await est()).capas[3], false);
  await con(['boton', B.der]); si((await can()).rol !== 'verso'); await con(['boton', B.izq]); ok((await can()).rol, 'verso'); await bot('drum'); await bot('solo1'); ok([await E(() => __pruebas.ui().mudasFila[0]), (await est()).capas[0]], [true, true]); await bot('solo1');

  /* ── Tocar la canción ── */
  await bot('song'); await hw('pad', 8); await p.evaluate(() => { const r = document.getElementById('bpm'); r.value = 190; r.dispatchEvent(new Event('input', { bubbles: true })); }); await bot('play'); await p.waitForTimeout(500); let m = await motor(); ok([m.sonando, m.plan, m.u, await luz('play')], [true, true, 0, 4]); await espera(() => __fire.pads[16] === 0x7f7f7f, 'el pad que suena late en blanco', 1500);
  // En una vista de edición la cabeza solo aparece si suena esa parte
  await hw('pad', 4); await bot('step'); await p.waitForTimeout(200); ok(await E(() => __fire.pads.slice(32).includes(0x7f7f7f)), false); await con(['boton', B.izq], ['boton', B.izq], ['boton', B.izq], ['boton', B.izq], ['boton', B.izq]); let vueltas = 0; while ((await can()).rol !== 'intro' && vueltas++ < 9) await con(['boton', B.der]); await p.waitForTimeout(300); if ((await motor()).u === 0) ok(await E(() => __fire.pads.slice(32).includes(0x7f7f7f)), true);
  // Salir de la canción sin parar: repite la parte; volver a entrar sigue sin parar
  await bot('song'); await hw('pad', 4); await bot('song'); await p.waitForTimeout(200); m = await motor(); ok([m.sonando, m.plan, (await est()).mode, await luz('song')], [true, false, 'armonia', 2]); await bot('song'); await p.waitForTimeout(200); m = await motor(); ok([m.sonando, m.plan], [true, true]); ok((await can()).orden[m.u], 'coro', 'entra en la parte que estabas viendo');
  // Meter y quitar pads antes de lo que suena no lo mueve de lugar
  let u0 = (await motor()).u; await hw('pad', 0); await hw('pad', 16); m = await motor(); ok((await can()).orden[m.u], 'coro'); ok(m.u, u0 - 1); await bot('alt');
  // SHIFT + pad toca desde ahí; al llegar al final se detiene sola
  await con(['pad', 16 + 5]); await p.waitForTimeout(150); m = await motor(); ok([m.sonando, m.u], [true, 5]); await espera(() => !__pruebas.motor().sonando, 'final de la canción', 9000); await p.waitForTimeout(120); ok([await luz('play'), await E(() => document.querySelector('#fire .toca').classList.contains('on'))], [2, false]); await p.waitForTimeout(400); await oledIgual();
  await con(['boton', B.play]); await p.waitForTimeout(150); m = await motor(); ok([m.sonando, m.u], [true, 5], 'SHIFT + PLAY toca desde el cursor'); await bot('stop');
  // Grabar con la canción sonando escribe en la parte que se oye
  await hw('pad', 4); await con(['pad', 16 + 1]); await hw('pad', 4); await bot('note'); await bot('rec'); ok((await can()).rol, 'coro'); const donde = await E(() => { __fire.pad(5); return [__pruebas.can().rol, Teoria.pasoFrase(__pruebas.est(), __pruebas.motor().pasoCercano().abs)]; }); ok(donde[0], 'verso'); ok([(await est()).melody[donde[1]], (await est()).capas[3]], [5, true]); await cuadra('al grabar'); await bot('rec'); await bot('stop');

  /* ── Cambiar de género con una canción sin guardar pide confirmar ── */
  await bot('step'); await hw('pad', 10); ok((await est()).genre, 'techno'); si(await can()); await hw('pad', 10); ok([(await est()).genre, await can(), await E(() => __pruebas.ui().cancion)], ['house', null, false]); await bot('alt'); ok([(await est()).genre, !!(await can()), await E(() => __pruebas.ui().cancion)], ['techno', true, true]);
  await p.click('.estante button:nth-child(4)'); ok((await est()).genre, 'techno'); si(/quita tu canción/.test(await p.textContent('#aviso p'))); await p.click('#aviso [data-x=accion]'); ok([(await est()).genre, await can()], ['lofi', null]); await bot('alt');

  /* ── Presets con canción ── */
  const original = await can(); await p.click('#ver-presets'); await p.fill('#nombre-preset', 'Con canción'); await p.keyboard.press('Enter'); await E(() => document.activeElement.blur()); ok(await p.textContent('#activo'), 'Con canción'); si(/Canción de \d:\d\d/.test(await p.textContent('#presets li'))); ok(await E(() => document.querySelectorAll('#presets .cielito i').length), original.orden.length);
  await bot('song'); await hw('pad', 1); ok(await p.textContent('#activo'), 'Con canción', 'ver otra parte no es un cambio'); await hw('pad', 4); await bot('solo2'); si(/con cambios/.test(await p.textContent('#activo'))); await bot('solo2'); ok(await p.textContent('#activo'), 'Con canción');
  // Guardado y sin cambios, el género cambia sin preguntar; el preset regresa la canción completa
  await bot('step'); await hw('pad', 12); ok([(await est()).genre, await can()], ['invernadero', null]); await p.fill('#nombre-preset', 'Solo loop'); await p.click('#guardar-preset'); await p.click('#presets li:nth-child(1) [data-preset]'); q = await can(); ok([q.orden, q.secc], [original.orden, original.secc]); ok([(await est()).genre, await E(() => __pruebas.ui().cancion)], ['techno', true]); await cuadra('al cargar');
  await p.click('#presets li:nth-child(2) [data-preset]'); ok([(await est()).genre, await can(), await E(() => __pruebas.ui().cancion)], ['invernadero', null, false]); await bot('alt'); ok([(await can()).orden, await E(() => __pruebas.ui().cancion), await p.textContent('#activo')], [original.orden, true, 'Con canción']);
  // Sonando: de una canción a un loop y de regreso, sin quedarse callado
  await bot('play'); await p.waitForTimeout(250); await p.click('#presets li:nth-child(2) [data-preset]'); await p.waitForTimeout(250); m = await motor(); ok([m.sonando, m.plan], [true, false]); await p.click('#presets li:nth-child(1) [data-preset]'); await p.waitForTimeout(250); m = await motor(); ok([m.sonando, m.plan, m.u], [true, true, 0]); await bot('stop');
  // Recargar conserva todo; exportar e importar en otra computadora también
  await p.waitForTimeout(400); const antesDe = [await can(), await est()]; await recarga(p); ok([await can(), await est()], antesDe); await p.click('#conectar'); await p.waitForTimeout(150);
  await p.click('#ver-presets'); const [d] = await Promise.all([p.waitForEvent('download'), p.click('#exportar')]), json = path.join(SAL, 'copia.json'); await d.saveAs(json); const otra = await nueva(); await otra.click('#ver-presets'); await otra.setInputFiles('#archivo', json); await otra.waitForTimeout(80); await otra.click('#presets li:nth-child(1) [data-preset]'); ok(await otra.evaluate(() => { const c = __pruebas.can(); return [c.orden, c.secc]; }), [original.orden, original.secc]); await otra.context().close();
  // Presets de la versión anterior (sin toque, capas, octava ni canción) y canciones dañadas
  const viejo = JSON.parse(fs.readFileSync(json)), base = viejo.presets[0]; const v1 = JSON.parse(JSON.stringify(base)); delete v1.cancion; for (const x of ['toque', 'capas', 'oct']) delete v1.musica[x]; const malas = [{ rol: 'x', secc: {}, orden: ['coro'] }, { rol: 'coro', secc: { coro: 5 } }, { secc: { coro: {}, nada: {} }, orden: ['nada', 'coro', 7, null, '__proto__'] }, { secc: { coro: { steps: [9], capas: [0, 0, 0, 0], macros: 'x' } }, orden: Array(90).fill('coro'), rellenos: 0 }, 'hola', []];
  const pv = await nueva(); await pv.click('#ver-presets'); await pv.setInputFiles('#archivo', { name: 'v.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'Fire Coach', version: 1, temas: [], presets: [{ ...v1, id: 'v1', lugar: 0, nombre: 'Viejo' }, ...malas.map((c, i) => ({ ...base, id: 'm' + i, lugar: i + 1, nombre: 'Mala ' + i, cancion: c }))] })) }); await pv.waitForTimeout(100);
  for (let i = 1; i <= 7; i++) { await pv.click(`#presets li:nth-child(${i}) [data-preset]`); const r = await pv.evaluate(() => { const c = __pruebas.can(), e = __pruebas.est(); return [c && [Object.keys(c.secc), c.orden.length, c.rellenos], e.toque.length, e.capas, e.oct, __pruebas.coach().total > 0]; }); if (i === 1) ok(r, [null, 4, [true, true, true, true], 0, true]); if (i === 4) ok(r[0], [['coro'], 1, true]); if (i === 5) ok([r[0], r[2]], [[['coro'], 48, true], [true, true, true, true]]); } await pv.context().close();

  /* ── MIDI de la canción ── */
  const baja = async fn => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }), fn()]), f = path.join(SAL, d.suggestedFilename()); await d.saveAs(f); return [d.suggestedFilename(), fs.readFileSync(f)]; };
  let [nom, dat] = await baja(() => con(['boton', B.rec])); ok(nom, 'Con cancion 190 BPM.mid'); const todo = dat.length; si(['Intro', 'Groove', 'Drop', 'Outro'].every(x => dat.includes(Buffer.from(x))), 'marcadores'); await p.click('#ver-midi'); await p.waitForTimeout(250); ok(await p.isVisible('#midi-que'), true); si(/24 compases, 0:30/.test(await p.textContent('#midi-resumen')), await p.textContent('#midi-resumen'));
  await p.click('#midi-que [data-v=parte]'); await p.waitForTimeout(200); si(/^2 compases/.test(await p.textContent('#midi-resumen'))); [nom, dat] = await baja(() => p.click('#bajar-midi')); ok(nom, `Con cancion, ${await E(() => Cancion.nombre('techno', __pruebas.can().rol))} 190 BPM.mid`); si(dat.length < todo / 4); await p.click('#midi-que [data-v=cancion]'); await p.click('#midi-tiempo [data-v=rejilla]'); await p.waitForTimeout(250); [nom, dat] = await baja(() => p.click('#bajar-midi')); si(dat.length > todo * .8); await p.click('#ver-midi');

  /* ── En la PC ── */
  await p.click('#c-formas [data-v=pop]'); ok((await can()).orden.length, 16); await p.click('#cielo [data-i="1"]'); ok([(await can()).rol, await p.textContent('#c-nombre'), await p.textContent('#c-largo')], ['verso', 'Groove', 'Compases 5 a 12']); await p.click('#c-capas [data-v="1"]'); ok((await can()).secc.verso.capas[1], false); await p.click('#c-mas'); ok((await can()).orden.slice(0, 5), ['intro', 'verso', 'verso', 'verso', 'pre']); await p.click('#c-menos'); await p.click('#c-menos'); await p.click('#c-menos'); ok((await can()).orden.slice(0, 2), ['intro', 'pre']);
  await p.click('#c-partes [data-parte=verso]'); ok([await p.textContent('#c-largo'), await p.isDisabled('#c-menos')], ['No está en la línea de tiempo', true]); await p.click('#c-mas'); ok((await can()).orden.slice(0, 4), ['intro', 'pre', 'verso', 'coro']); ok(await p.textContent('#c-largo'), 'Compases 9 a 12');
  await p.click('#c-rehacer'); ok((await can()).secc.verso.capas[1], true); await p.click('#c-desde'); await p.waitForTimeout(150); ok((await motor()).u, 2); await p.click('#c-suena [data-v=no]'); await p.waitForTimeout(150); ok([(await motor()).plan, (await motor()).sonando], [false, true]); await p.click('#c-suena [data-v=si]'); await p.waitForTimeout(100); ok((await motor()).plan, true); await p.keyboard.press('Space'); ok((await motor()).sonando, false);
  await p.click('#mira [data-v=cancion]'); ok([(await est()).mode, await E(() => [...document.querySelectorAll('#medidores span')].map(x => x.textContent))], ['cancion', ['Partes', 'Forma', 'Contraste', 'Energía', 'Enlaces']]); await p.click('#mira [data-v=parte]'); si((await est()).mode !== 'cancion'); await p.click('#c-rellenos'); ok((await can()).rellenos, false); await p.click('#c-quitar'); ok(await can(), null); await bot('alt'); si(await can());
  // La tecla C entra y sale; Shift + flechas pasa de parte
  await p.keyboard.press('c'); ok((await est()).mode, 'cancion'); const r0 = (await can()).rol; await p.keyboard.press('ArrowRight'); await p.keyboard.press('Shift+ArrowRight'); await p.keyboard.press('c'); si((await est()).mode !== 'cancion'); await p.keyboard.press('Shift+ArrowLeft'); si(r0);

  /* ── La frase por dentro y la vista Tensión ── */
  await p.click('#c-quitar'); await p.click('.estante button:nth-child(8)'); ok(await E(() => [document.querySelectorAll('#f-acordes button').length, document.querySelectorAll('#f-tension i').length, document.querySelectorAll('#f-tension u').length, document.querySelectorAll('#f-melodia u').length]), [4, 16, 2, 2]); si(/cadencia auténtica/.test(await p.textContent('#t-tension'))); si(await E(() => document.querySelectorAll('#f-voces .sens').length === 2), 'la sensible y su resolución');
  await p.click('#f-acordes [data-ini="8"]'); ok((await est()).sel, 8); si(/De La a Rem/.test(await p.textContent('#t-voces')), await p.textContent('#t-voces')); await con(['boton', B.perform]); ok((await est()).mode, 'tension'); await p.waitForTimeout(900); await oledIgual(); await hw('pad', 5); ok((await est()).sel, 5);
  const col = await E(() => { const m = __pruebas.mapa(-1), t = Coach.tension(__pruebas.est()).pasos; return t.every((v, i) => { const h = [3, 2, 1, 0].filter(f => m[f * 16 + i].n > .1).length; return Math.abs(h - v / 25) <= 1.1 && h >= 1; }); }); si(col, 'la altura de la columna es la tensión'); await bot('play'); await p.waitForTimeout(500); ok(await E(() => document.getElementById('frase').classList.contains('suena')), true); await bot('stop'); await bot('step');

  /* ── Todos los géneros: nombres, OLED y nada desbordado ── */
  for (let g = 0; g < 8; g++) {
    await p.click(`.estante button:nth-child(${g + 1})`); if (!(await p.isHidden('#aviso'))) await p.click('#aviso [data-x=accion]'); await bot('song'); await bot('browser'); si(await E(() => __pruebas.notaC().total) >= 90); for (let r = 0; r < 8; r++) { await hw('pad', r); await cuadra(`${g} ${r}`); await p.waitForTimeout(30); await E(() => { const a = document.getElementById('aviso'); a.hidden = true; }); }
    await p.waitForTimeout(1400); await oledIgual(); for (const x of ['step', 'note', 'drum']) { await bot(x); await p.waitForTimeout(760); await oledIgual(); } await bot('perform'); await con(['boton', B.perform]); await hw('pad', 9); await con(['tocar', 0xb0, 0x10, 2], ['tocar', 0xb0, 0x76, 1]); await hw('tocar', 0xb0, 0x10, 2); await con(['boton', B.arriba], ['boton', B.der]); await bot('step');
  }
  /* ── Golpes al azar, con la canción sonando ── */
  await bot('song'); await bot('play');
  const azar = await E(async () => {
    let s = 23; const R = n => (s = (s * 1664525 + 1013904223) >>> 0) % n, notas = [0x19, 0x1a, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2c, 0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x32, 0x33, 0x35], K = Cancion; let malo = null, conCan = 0, shift = false;
    const bien = () => { const e = __pruebas.est(), c = __pruebas.can(), u = __pruebas.cur(); if (c) { conCan++; if (c.orden.length > 48 || c.orden.some(r => !c.secc[r]) || !c.secc[c.rol]) return 'canción'; if (JSON.stringify(K.seccion(e)) !== JSON.stringify(c.secc[c.rol])) return 'est no es la parte'; if (u < 0 || u > Math.max(0, c.orden.length - 1)) return 'cursor'; } return e.steps.every(x => x >= 0 && x < 7) && e.toque.every(x => x >= 0 && x <= 1) && e.capas.length === 4 && Math.abs(e.oct) <= 1 ? null : 'est'; };
    for (let i = 0; i < 4000 && !malo; i++) {
      const k = R(20); if (k < 10) __fire.pad(R(64), 32 + R(90)); else if (k < 15) { const b = notas[R(notas.length)]; if (b === 0x30) { shift = !shift; __fire.tocar(shift ? 0x90 : 0x80, 0x30, shift ? 127 : 0); } else __fire.boton(b); } else if (k < 18) __fire.tocar(0xb0, 0x10 + R(4), R(2) ? 1 + R(6) : 127 - R(6)); else __fire.tocar(0xb0, 0x76, R(2) ? 1 : 127);
      if (i % 400 === 399) { if (shift) { shift = false; __fire.tocar(0x80, 0x30, 0); } if (__pruebas.est().mode !== 'cancion') __fire.boton(0x32); __fire.pad(8 + R(7)); if (!__pruebas.motor().sonando) __fire.boton(0x33); }
      malo = bien(); if (malo) malo += ' en ' + i; if (i % 50 === 0) await new Promise(r => setTimeout(r, 20));
    } if (shift) __fire.tocar(0x80, 0x30, 0); return [malo, conCan];
  }); ok(azar[0], null); si(azar[1] > 500, 'con canción: ' + azar[1]); console.log('al azar: 4000 eventos,', azar[1], 'con canción armada');
  await p.waitForTimeout(400); if (await E(() => __pruebas.motor().sonando)) await bot('stop'); await p.waitForTimeout(400); const fin = [await est(), await can()]; await recarga(p); const vuelta = [await est(), await can()]; if (fin[0].mode === 'presets') fin[0].mode = vuelta[0].mode; if (!fin[0].capas.some(Boolean)) fin[0].capas = vuelta[0].capas; ok(vuelta[0], fin[0]); if (fin[1]) ok(vuelta[1].orden, fin[1].orden);
  console.log('textos que no caben en la OLED:', desborde.size ? [...desborde] : 'ninguno'); ok(errores, []);
  console.log(`canción en la app: ${n} comprobaciones bien`); await b.close();
})().catch(e => { console.error('FALLÓ', e.message, (e.stack || '').split('\n').filter(l => /cancion-app/.test(l)).slice(0, 2).join('\n')); process.exit(1); });
