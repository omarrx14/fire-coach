// La guía, hecha como la haría alguien nuevo: en cada paso se toca solamente lo que se enciende.
// Si un paso no se puede terminar así, la prueba lo dice con su nombre.
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), fs = require('fs'), M = require('../src/fire-midi.js'), Guia = require('../src/guia.js'), T = require('../src/teoria.js'), O = require('../src/oled.js'), { chrome, APP, dir } = require('./entorno.js');
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); }, si = (x, m) => { n++; assert(x, m); };

/* ── Los textos ─────────────────────────────────────────── */
{
  const limpio = t => t.replace(/\*\*/g, ''), P = new O.Pantalla();
  // Cuántos renglones ocupa en la pantalla de la Fire, y si alguna palabra no cabe sola
  const renglones = t => { let l = '', r = 1; for (const w of t.split(' ')) { si(P.ancho(w) <= 128, 'palabra muy larga: ' + w); const q = l ? l + ' ' + w : w; if (P.ancho(q) <= 128) l = q; else { l = w; r++; } } return r; };
  for (const l of Guia.LECCIONES) {
    si(l.titulo && l.para && l.pasos.length, l.id);
    for (const p of [...l.pasos, ...(l.enClaude || [])]) {
      const de = `${l.id}: ${p.t}`; ok((p.t.match(/\*\*/g) || []).length % 2, 0, de); si(p.o && renglones(p.o) <= (p.listo || p.van ? 3 : 4), `cabe en la pantalla, ${p.o && renglones(p.o)} renglones: ${p.o}`); si(p.listo || p.h, 'hay forma de terminarlo: ' + de);
      for (const t of [p.t, p.d || '', p.r || '', p.o]) { si(!/[—–;]|--|\s\s|<|>(?! )/.test(limpio(t)), 'puntuación: ' + t); si(!/\b(presione|toque un|haga clic|gire|usted)\b/i.test(t), 'de tú: ' + t); }
    }
  }
  for (const [q, r] of Guia.FALLAS) { si(q && r); ok((r.match(/\*\*/g) || []).length % 2, 0, q); }
  // Lo que dice el texto es lo que hacen los pads
  ok(Object.keys(T.GENEROS).indexOf('house') + 9, 11, 'House es el pad 11'); ok(Object.values(T.EXTENSIONES).map(x => x.nombre).join(', ').toLowerCase(), 'tríada, séptima, novena, add9, sus4'); ok(Object.keys(T.PROGRESIONES).join(), 'epica,pop,jazz,andaluza,cadencia,groove,canon,pedal');
  ok(fs.readFileSync(path.join(__dirname, '../GUIA.md'), 'utf8'), Guia.markdown(), 'GUIA.md al día: node armar.js');
  // Lo guardado puede venir roto
  const nada = { hechas: [], lec: null, paso: 0, activa: false }; for (const x of [null, undefined, 3, 'a', [], {}, { lec: 'x', paso: 2, activa: true }, { hechas: 'loop' }]) ok(Guia.sanear(x), nada);
  ok(Guia.sanear({ hechas: ['loop', 'loop', 'x', 7], lec: 'fl', paso: 99, activa: true }), { hechas: ['loop'], lec: 'fl', paso: 5, activa: true }); ok(Guia.sanear({ lec: 'loop', paso: -4, activa: 1 }), { hechas: [], lec: 'loop', paso: 0, activa: false });
}

(async () => {
  const b = await chromium.launch({ ...chrome, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }), URL_ = dir(APP);
  const nueva = async (ini, op = {}) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true, ...op }), p = await c.newPage(); p.errores = [];
    p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) { p.errores.push(m.text()); console.log('consola', m.text()); } }); p.on('pageerror', e => { p.errores.push(e.message); console.log('ERROR', e.message, e.stack.split('\n')[1]); });
    await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.__pruebas = {}; });
    // La OLED se vigila siempre: nada puede salirse de 128 px ni quedar encimado
    await p.addInitScript(() => { window.__anchos = new Set(); const v = setInterval(() => { if (typeof Pantalla === 'undefined') return; clearInterval(v); const t = Pantalla.prototype.texto; Pantalla.prototype.texto = function (s, x, y, e = 1, al = 0, ...r) { const w = this.ancho(String(s), e), x0 = Math.round(x - w * al); if (x0 < 0 || x0 + w > 129 || y + 7 * e > 64) window.__anchos.add(`${s} (${x0}…${x0 + w}, y ${y})`); return t.call(this, s, x, y, e, al, ...r); }; }, 1); });
    if (ini) await p.addInitScript(ini); await p.addInitScript({ path: path.join(__dirname, 'fire-falsa.js') }); await p.goto(URL_); await p.waitForFunction(() => window.__pruebas.est); await p.waitForTimeout(60); return p;
  };
  const hw = (p, f, ...a) => p.evaluate(([f, a]) => { __fire[f](...a); __pruebas.giros(); }, [f, a]), foto = p => p.evaluate(() => { const g = __pruebas.guia(), m = __pruebas.marcas(); return { lec: g.lec, paso: g.paso, activa: g.activa, m, hecho: document.getElementById('guia').classList.contains('bien') }; });
  const NOTA = id => (id === 'select' ? 0x19 : M.BOTON[id]);
  // Toca lo que esté encendido, en el orden en que lo haría una mano: SHIFT primero, luego botones, pads o perillas
  const vistas = new Map(); let raton = false;
  // Lo mismo, pero en la pantalla y con el mouse
  async function clic(p, v, vuelta) {
    const { m } = v, paso = Guia.leccion(v.lec).pasos[v.paso], rueda = async (sel, d) => { await p.hover(sel); await p.mouse.wheel(0, d); await p.waitForTimeout(25); }, boton = async id => p.locator('.t.guia', { hasText: { arriba: '▲', abajo: '▼' }[id] || (id.startsWith('solo') ? 'SOLO ' + id.slice(4) : { step: 'STEP', note: 'NOTE', drum: 'DRUM', perform: 'PERFORM', shift: 'SHIFT', alt: 'ALT', song: 'PATT/SONG', play: 'PLAY', stop: 'STOP', rec: 'REC', modo: 'MODE', browser: 'BROWSER' }[id]) }).first().click({ timeout: 4000 });
    if (m.b.includes('shift')) { await boton('shift'); si(!(await foto(p)).m.b.includes('shift')); } const otros = m.b.filter(x => x !== 'shift');
    if (otros.length) await boton(otros[vuelta % otros.length]); else if (m.pads.length) await p.click(`#fire .pad >> nth=${m.pads[vuelta % m.pads.length]}`); else if (m.k.length) await rueda(`.perilla >> nth=${m.k[vuelta % m.k.length]}`, vuelta % 2 ? 100 : -100);
    else if (m.sel) await (/Presiona SELECT/.test(m.o) ? p.click('#fire .select') : rueda('#fire .select', -100)); else if (paso.listo) { if (/^#ver-/.test(m.el)) await p.click(m.el); await p.click('#g-listo'); } else if (m.el) await p.click(m.el); else if (m.van) await p.click(`#fire .pad >> nth=${paso.juega[vuelta % paso.juega.length]}`); else return false; return true;
  }
  async function toca(p, v, vuelta) {
    if (raton) return clic(p, v, vuelta);
    const { m } = v, conShift = m.b.includes('shift'), otros = m.b.filter(x => x !== 'shift'), paso = Guia.leccion(v.lec).pasos[v.paso]; if (conShift) await hw(p, 'tocar', 0x90, M.BOTON.shift, 127);
    // Con SHIFT ya apretado solo sigue encendido el segundo control
    if (conShift) { const w = await foto(p); si(!w.m.b.includes('shift'), `${v.lec} ${v.paso + 1}: SHIFT ya no parpadea`); }
    let hizo = true;
    if (otros.length) await hw(p, 'boton', NOTA(otros[vuelta % otros.length])); else if (m.pads.length) await hw(p, 'pad', m.pads[vuelta % m.pads.length], 90); else if (m.k.length) await hw(p, 'tocar', 0xb0, 0x10 + m.k[vuelta % m.k.length], vuelta % 2 ? 0x7c : 4);
    else if (m.sel) await (/Presiona SELECT/.test(m.o) ? hw(p, 'boton', 0x19) : hw(p, 'tocar', 0xb0, 0x76, 1)); else if (m.el && !paso.listo) { if (/^#ver-|^#conectar$/.test(m.el)) await p.click(m.el); else hizo = false; } else if (paso.listo) await hw(p, 'boton', 0x19); else if (m.van) await hw(p, 'pad', paso.juega[vuelta % paso.juega.length], 90); else hizo = false;
    if (conShift) await hw(p, 'tocar', 0x80, M.BOTON.shift, 0); return hizo;
  }
  async function leccion(p, id, { max = 60, corre = false } = {}) {
    const total = Guia.leccion(id).pasos.length; let vuelta = 0, ult = '', dados = 0;
    for (let i = 0; i < max * total; i++) {
      const v = await foto(p); if (v.lec !== id || !v.activa || v.paso >= total) break;
      if (v.hecho) { if (corre) await p.evaluate(() => __pruebas.siguiente()); else await p.waitForTimeout(120); continue; }
      const k = `${v.lec} ${v.paso + 1}`; if (k !== ult) { ult = k; vuelta = 0; dados = 0; }
      // Todo lo encendido se ve también en la Fire física, y cabe en su pantalla
      const luz = await p.evaluate(() => ({ dom: document.querySelectorAll('.pad.guia').length, marcas: __pruebas.marcas().pads.length })); ok(luz.dom, luz.marcas, k + ': pads encendidos');
      const paso = Guia.leccion(id).pasos[v.paso]; si(paso.listo || (paso.juega && v.m.van) || v.m.pads.length || v.m.b.length || v.m.k.length || v.m.sel || v.m.el, k + ': algo se enciende');
      const hizo = await toca(p, v, vuelta++); si(hizo, k + ': lo encendido se puede tocar'); vistas.set(k, Math.max(vistas.get(k) || 0, ++dados)); si(dados < 40, `${k}: sigue sin terminar. ${JSON.stringify(v.m)}`); await p.waitForTimeout(30);
    }
    const v = await foto(p); ok([v.lec, v.paso], [id, total], id + ' termina'); si((await p.evaluate(() => __pruebas.guia().hechas)).includes(id)); return v;
  }

  /* ── La guía completa, de corrido, desde la Fire ──────── */
  const p = await nueva(), E = f => p.evaluate(f), est = () => E(() => JSON.parse(JSON.stringify(__pruebas.est())));
  si(await p.isHidden('#guia')); si(await p.isVisible('#coach')); const alEmpezar = await est();
  await p.click('#ver-guia'); ok(await E(() => [...document.querySelectorAll('#lecciones h3')].map(x => x.textContent)), Guia.LECCIONES.map((l, i) => `${i + 1}. ${l.titulo}`)); ok(await E(() => document.querySelectorAll('#lecciones ol li').length), Guia.LECCIONES.reduce((s, l) => s + l.pasos.length, 0), 'se pueden leer todos los pasos');
  await p.click('#g-leer'); ok(await E(() => document.querySelectorAll('#lecciones details[open]').length), 9); await p.waitForTimeout(60); ok(await p.textContent('#g-leer'), 'Cerrar todo'); await p.click('#g-leer'); ok(await E(() => document.querySelectorAll('#lecciones details[open]').length), 0); await p.waitForTimeout(60); ok(await p.textContent('#g-leer'), 'Leer todo');
  await p.click('[data-lec=conectar]'); si(await p.isVisible('#guia')); si(await p.isHidden('#panel-guia')); ok(await p.textContent('#g-num'), 'Paso 1 de 3'); si(await p.isVisible('#g-listo')); await p.click('#g-listo'); ok(await p.textContent('#g-num'), 'Paso 2 de 3');
  si(await E(() => document.getElementById('conectar').classList.contains('guia'))); await p.click('#conectar'); await p.waitForTimeout(1100); ok(await p.textContent('#g-num'), 'Paso 3 de 3'); si(await E(() => !document.getElementById('conectar').classList.contains('guia')));
  // Regresar a un paso que ya se cumple no rebota: espera a que toques algo
  await p.evaluate(() => document.getElementById('g-atras').click()); await p.waitForTimeout(900); ok(await p.textContent('#g-num'), 'Paso 2 de 3'); await p.click('#g-saltar'); ok(await p.textContent('#g-num'), 'Paso 3 de 3');
  // Los pads de la Fire parpadean de verdad: en un tic van en blanco y en el otro con su color
  const destellos = await E(async () => { const v = []; for (let i = 0; i < 14; i++) { v.push(__fire.pads[15] === 0x7f7f7f); await new Promise(r => setTimeout(r, 100)); } return v; }); si(destellos.includes(true) && destellos.includes(false), 'parpadea: ' + destellos);
  await p.click('#fire .pad >> nth=20'); await p.waitForTimeout(60); ok((await foto(p)).hecho, false, 'pide un toque en la Fire, no en la pantalla'); await hw(p, 'pad', 33); si((await foto(p)).hecho); await p.waitForTimeout(900); ok(await p.textContent('#g-num'), 'Terminada');
  // Al terminar, SELECT sigue con la siguiente
  for (const l of Guia.LECCIONES.slice(1)) {
    await hw(p, 'boton', 0x19); ok((await foto(p)).lec, l.id, 'SELECT pasa a ' + l.id); ok(await p.textContent('#g-titulo'), l.titulo); const baja = l.id === 'fl' ? p.waitForEvent('download', { timeout: 30000 }) : null; await leccion(p, l.id); if (baja) si((await baja).suggestedFilename().endsWith('.mid'));
  }
  console.log('toques por paso:', [...vistas].map(([k, v]) => `${k}=${v}`).join(', '));
  ok(await p.textContent('#g-listo'), 'Cerrar la guía'); await p.screenshot({ path: path.join(require('os').tmpdir(), 'guia-fin.png') });
  // Los botones de la Fire también parpadean, y al cerrar todo se apaga
  await hw(p, 'boton', 0x19); await p.waitForTimeout(80); si(await p.isHidden('#guia')); ok(await E(() => document.querySelectorAll('.guia').length), 0, 'nada se queda encendido'); si(await p.isVisible('#aviso')); si((await p.textContent('#aviso')).includes('Regresar a lo que tenía'));
  await p.click('#aviso button'); const quedo = await est(); for (const k of ['genre', 'key', 'scale', 'prog', 'ext', 'inv', 'bpm', 'bars', 'steps', 'melody', 'drums', 'macros', 'toque', 'capas', 'oct']) ok(quedo[k], alEmpezar[k], 'regresó ' + k); ok(await E(() => __pruebas.can()), null);
  await p.click('#ver-guia'); ok(await p.textContent('#g-cuantas'), '9 de 9 hechas'); si(await p.isHidden('#g-mio')); ok(p.errores, []); ok(await E(() => [...__anchos]), [], 'todo cabe en la OLED'); await p.context().close();

  /* ── Cada lección desde cualquier estado ──────────────── */
  const prueba = async (nombre, prepara, ids = Guia.IDS.slice(1), conFire = true) => {
    const p = await nueva(); if (conFire) await p.click('#conectar'); await p.waitForTimeout(120); await prepara(p); const antes = await p.evaluate(() => JSON.stringify([__pruebas.est().steps, __pruebas.est().melody, __pruebas.est().drums, __pruebas.est().genre, __pruebas.can() && __pruebas.can().orden]));
    for (const id of ids) { await p.evaluate(id => { if (document.getElementById('panel-guia').hidden) document.getElementById('ver-guia').click(); document.querySelector(`[data-lec=${id}]`).click(); }, id); if (id === 'fl') p.once('download', () => {}); try { await leccion(p, id, { corre: true }); } catch (e) { e.message = `${nombre}: ${e.message}`; throw e; } }
    await p.click('#g-cerrar'); await p.waitForTimeout(60); const mio = await p.$('#aviso button'); if (mio && await mio.isVisible()) await mio.click(); ok(await p.evaluate(() => JSON.stringify([__pruebas.est().steps, __pruebas.est().melody, __pruebas.est().drums, __pruebas.est().genre, __pruebas.can() && __pruebas.can().orden])), antes, nombre + ': regresa lo suyo');
    ok(p.errores, [], nombre); ok(await p.evaluate(() => [...__anchos]), [], nombre + ': OLED'); await p.context().close();
  };
  const generos = Object.keys(T.GENEROS);
  for (const [i, g] of generos.entries()) await prueba(T.GENEROS[g].nombre, async p => { await hw(p, 'pad', 8 + i); });
  await prueba('Con canción y tocando', async p => { await hw(p, 'pad', 10); await hw(p, 'boton', M.BOTON.song); await hw(p, 'boton', M.BOTON.browser); await hw(p, 'boton', M.BOTON.play); await p.waitForTimeout(200); });
  await prueba('En blanco', async p => { await p.click('#cero'); await p.waitForTimeout(50); });
  await prueba('Capas apagadas, 4 compases, melodía arriba', async p => { for (const s of ['solo1', 'solo2', 'solo4']) await hw(p, 'boton', M.BOTON[s]); await hw(p, 'boton', M.BOTON.arriba); await hw(p, 'boton', M.BOTON.arriba); await hw(p, 'tocar', 0x90, M.BOTON.shift, 127); await hw(p, 'boton', M.BOTON.arriba); await hw(p, 'tocar', 0x80, M.BOTON.shift, 0); await hw(p, 'boton', M.BOTON.modo); await hw(p, 'boton', 0x19); await hw(p, 'boton', M.BOTON.perform); });

  raton = true; await prueba('Con el mouse, sin Fire', async () => {}, Guia.IDS.slice(1), false); await prueba('Con el mouse, Clásica', async p => { await p.click('.estante button:last-child'); }, Guia.IDS.slice(1), false); raton = false;

  /* ── A medias: recargar, regresar un paso, saltar y lo tuyo ── */
  {
    const p = await nueva(), E = f => p.evaluate(f); await p.click('#conectar'); await hw(p, 'pad', 13); await hw(p, 'boton', M.BOTON.song); await hw(p, 'boton', M.BOTON.browser); await hw(p, 'boton', M.BOTON.play); await p.waitForTimeout(150);
    const mia = await E(() => JSON.stringify([__pruebas.can().orden, __pruebas.can().rol, __pruebas.est().bpm, __pruebas.ui().cancion])); si(await E(() => __pruebas.can().orden.length) > 4);
    await p.click('#ver-guia'); await p.click('[data-lec=acordes]'); ok(await E(() => __pruebas.can()), null, 'la canción se queda a un lado'); ok(await E(() => __pruebas.motor().sonando), true, 'no se detiene');
    ok(await p.textContent('#g-num'), 'Paso 1 de 7'); ok((await foto(p)).m.pads, [32], 'ya estaba en Armonía'); await hw(p, 'pad', 32); ok(await p.textContent('#g-num'), 'Bien'); await p.waitForTimeout(900); ok(await p.textContent('#g-num'), 'Paso 2 de 7');
    // SHIFT encendido, y al sostenerlo solo queda el grado
    ok((await foto(p)).m, { pads: [0], b: ['shift'], k: [], sel: false, el: null, o: 'SHIFT + grado 1: llena 4 pasos', van: 0 }); await hw(p, 'tocar', 0x90, M.BOTON.shift, 127); ok((await foto(p)).m.b, []); await hw(p, 'pad', 0); await hw(p, 'tocar', 0x80, M.BOTON.shift, 0); ok((await foto(p)).m.pads, [3]);
    // Si se pierde el lugar, primero lo regresa
    await hw(p, 'boton', M.BOTON.der); ok((await foto(p)).m.o, 'Regresa al paso 5, en la fila 3'); await hw(p, 'boton', M.BOTON.note); ok((await foto(p)).m, { pads: [], b: ['step'], k: [], sel: false, el: null, o: 'Primero presiona STEP', van: 0 }); ok(await p.textContent('#g-falta'), 'Primero presiona STEP'); await hw(p, 'boton', M.BOTON.step);
    await p.waitForTimeout(500); await p.reload(); await p.waitForFunction(() => window.__pruebas.est); await p.waitForTimeout(80); si(await p.isVisible('#guia')); ok([await p.textContent('#g-titulo'), await p.textContent('#g-num')], ['Acordes', 'Paso 2 de 7'], 'sigue donde iba al recargar'); si(await E(() => document.querySelectorAll('.pad.guia').length === 1));
    await p.click('#g-saltar'); ok(await p.textContent('#g-num'), 'Paso 3 de 7'); ok((await foto(p)).m.b, ['play'], 'para escuchar, primero PLAY'); si(await p.isHidden('#g-listo')); await p.click('.t.guia'); si(await p.isVisible('#g-listo')); await p.waitForTimeout(1000); ok(await p.textContent('#g-num'), 'Paso 3 de 7', 'te deja escuchar'); await p.click('#g-listo'); ok(await p.textContent('#g-num'), 'Paso 4 de 7');
    // Mientras sigas probando colores no te saca del paso; al soltar, pasa
    await p.click('#fire .pad >> nth=17'); ok(await p.textContent('#g-num'), 'Paso 4 de 7. Van 1 de 2'); await p.click('#fire .pad >> nth=18'); ok(await p.textContent('#g-num'), 'Bien'); await p.waitForTimeout(700); await p.click('#fire .pad >> nth=19'); await p.waitForTimeout(900); ok(await p.textContent('#g-num'), 'Bien'); await p.waitForTimeout(800); ok(await p.textContent('#g-num'), 'Paso 5 de 7');
    for (const k of [4, 3, 2, 1]) { await p.click('#g-atras'); ok(await p.textContent('#g-num'), `Paso ${k} de 7`); } await p.waitForTimeout(1000); ok(await p.textContent('#g-num'), 'Paso 1 de 7'); si(await p.isDisabled('#g-atras'));
    await p.click('#g-lista'); si(await p.isVisible('#panel-guia')); ok(await p.textContent('[data-lec=acordes]'), 'Practicar'); await p.click('#g-saltar'); await p.click('#g-saltar'); ok(await p.textContent('[data-lec=acordes]'), 'Seguir en el paso 3'); await p.click('[data-lec=melodia]'); ok(await p.textContent('#g-titulo'), 'Melodía');
    // Con el foco en la tarjeta, el espacio sigue siendo PLAY
    { const s = await E(() => __pruebas.motor().sonando); await p.keyboard.press('Space'); ok(await E(() => __pruebas.motor().sonando), !s); await p.click('#g-saltar'); ok(await p.textContent('#g-num'), 'Paso 2 de 5'); await p.keyboard.press('Space'); ok([await E(() => __pruebas.motor().sonando), await p.textContent('#g-num')], [s, 'Paso 2 de 5'], 'el espacio no salta pasos'); }
    await p.click('#g-cerrar'); await p.click('#aviso button'); ok(await E(() => JSON.stringify([__pruebas.can().orden, __pruebas.can().rol, __pruebas.est().bpm, __pruebas.ui().cancion])), mia, 'regresa la canción'); ok(await E(() => __pruebas.previo()), null); await p.click('#deshacer'); ok(await E(() => __pruebas.can()), null, 'y se puede deshacer'); await p.click('#rehacer'); ok(await E(() => JSON.stringify([__pruebas.can().orden, __pruebas.can().rol, __pruebas.est().bpm, __pruebas.ui().cancion])), mia);
    ok(p.errores, []); await p.context().close();
  }
  /* ── Al azar, con la guía abierta ─────────────────────── */
  {
    const p = await nueva(); await p.click('#conectar'); await p.waitForTimeout(100);
    const r = await p.evaluate(async () => {
      let s = 7; const az = n => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9e3779b9 >>> 0) % n, B = [0x1a, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2c, 0x2d, 0x2e, 0x2f, 0x31, 0x32, 0x33, 0x34, 0x35, 0x19], vio = new Set(); let abierta = 0;
      document.getElementById('ver-guia').click(); const lec = () => { if (document.getElementById('panel-guia').hidden) document.getElementById('ver-guia').click(); const l = document.querySelectorAll('#lecciones [data-lec]'), x = l[az(l.length)]; x.dataset.paso = az(12); x.click(); }; lec();
      for (let i = 0; i < 2500; i++) {
        const q = az(40); if (q === 0) { lec(); abierta++; } else if (q === 1) document.getElementById('g-atras').click(); else if (q === 2) document.getElementById('g-saltar').click(); else if (q === 3 && az(6) === 0) document.getElementById('g-cerrar').click(); else if (q < 6) __pruebas.siguiente();
        else { const sh = az(4) === 0; if (sh) __fire.tocar(0x90, 0x30, 127); if (q < 22) __fire.pad(az(64), 1 + az(127)); else if (q < 34) { const b = B[az(B.length)]; if (!(sh && b === 0x35)) __fire.boton(b); } else { __fire.tocar(0xb0, az(2) ? 0x76 : 0x10 + az(4), az(2) ? 3 : 0x7d); __pruebas.giros(); } if (sh) __fire.tocar(0x80, 0x30, 0); }
        const g = __pruebas.guia(); if (g.activa) vio.add(g.lec + g.paso); if (i % 50 === 0) await new Promise(r => setTimeout(r, 12));
      } return { vio: vio.size, abierta };
    });
    console.log('al azar con la guía:', r); si(r.vio >= 50, 'pasa por casi todos los pasos'); ok(p.errores, [], 'al azar'); ok(await p.evaluate(() => [...__anchos]), [], 'al azar: OLED'); await p.context().close();
  }
  /* ── Soltar la Fire, y las filas en silencio ──────────── */
  {
    const p = await nueva(), E = f => p.evaluate(f); await p.click('#conectar'); await p.waitForTimeout(120); await hw(p, 'boton', M.BOTON.drum); await hw(p, 'boton', M.BOTON.solo1); ok(await E(() => __pruebas.ui().mudasFila), [true, false, false, false]);
    await p.click('#ver-guia'); await p.evaluate(() => { const b = document.querySelector('[data-lec=fl]'); b.dataset.paso = 4; b.click(); }); ok(await E(() => __pruebas.ui().mudasFila), [false, false, false, false]); ok(await p.textContent('#g-num'), 'Paso 5 de 5'); si(await p.isVisible('#g-listo')); await p.click('#conectar'); await p.waitForTimeout(900); ok(await p.textContent('#g-num'), 'Terminada'); ok(await p.textContent('#conectar'), 'Conectar Fire');
    await hw(p, 'pad', 3); await p.click('#fire .pad >> nth=8'); await p.click('#g-cerrar'); await p.click('#aviso button'); ok(await E(() => __pruebas.ui().mudasFila), [true, false, false, false], 'regresa la fila en silencio'); ok(p.errores, []); await p.context().close();
  }
  /* ── Los botones de la Fire física parpadean y luego quedan como iban ── */
  {
    const p = await nueva(), luz = async cc => p.evaluate(async cc => { const s = new Set(); await new Promise(r => setTimeout(r, 350)); for (let i = 0; i < 40; i++) { s.add(__fire.luces[cc]); await new Promise(r => setTimeout(r, 25)); } return [...s].sort(); }, cc), va = async (id, n) => { await p.evaluate(([id, n]) => { if (document.getElementById('panel-guia').hidden) document.getElementById('ver-guia').click(); const b = document.querySelector(`[data-lec=${id}]`); b.dataset.paso = n; b.click(); }, [id, n]); };
    await p.click('#conectar'); await p.waitForTimeout(120); ok(await luz(M.BOTON.play), [2]); await va('loop', 1); ok(await luz(M.BOTON.play), [0, 4], 'PLAY parpadea'); await hw(p, 'boton', M.BOTON.play); ok(await luz(M.BOTON.play), [4], 'y queda encendido'); await p.waitForTimeout(300);
    await va('ritmo', 2); ok(await luz(0x1b), [0x11, 0x17], 'MODE parpadea'); await hw(p, 'boton', M.BOTON.modo); await hw(p, 'boton', M.BOTON.modo); ok(await luz(0x1b), [0x14]); await va('ritmo', 1); await hw(p, 'boton', M.BOTON.drum); ok(await luz(M.BOTON.solo3), [0, 2], 'SOLO parpadea'); await p.click('#g-cerrar'); ok(await luz(M.BOTON.solo3), [1]);
    // El paso elegido se queda fijo mientras hay guía, y vuelve a parpadear al cerrarla
    const pad = async i => (await p.evaluate(async i => { const s = new Set(); await new Promise(r => setTimeout(r, 350)); for (let k = 0; k < 40; k++) { s.add(__fire.pads[i]); await new Promise(r => setTimeout(r, 25)); } return s.size; }, i)); await hw(p, 'boton', M.BOTON.stop); await hw(p, 'boton', M.BOTON.step); await hw(p, 'pad', 40); ok(await pad(40), 2); await va('acordes', 0); await hw(p, 'boton', M.BOTON.der); const sel = await p.evaluate(() => __pruebas.est().sel); ok(await pad(32 + sel), 1, 'el elegido, fijo'); ok(await pad(32), 2, 'el que sigue, parpadea'); ok(p.errores, []); await p.context().close();
  }
  /* ── Al grabar, brillan las notas del acorde que suena ── */
  {
    const p = await nueva(), E = f => p.evaluate(f); await hw(p, 'pad', 0); await p.click('.bajo .t >> nth=1'); await p.click('.bajo .t >> nth=9'); await p.click('.bajo .t >> nth=7');
    const v = await E(async () => { const s = new Set(); let mal = 0; for (let i = 0; i < 160; i++) { await new Promise(r => setTimeout(r, 25)); const d = __pruebas.motor().donde(); if (!d || d.abs < 0) continue; const e = __pruebas.est(), k = Teoria.pasoFrase(e, d.abs), m = __pruebas.mapa(d.abs).slice(0, 7).map(x => x.n > .5), q = [0, 1, 2, 3, 4, 5, 6].map(g => Coach.encuentro(e, k, g).dentro); if (String(m) !== String(q)) mal++; s.add(String(m)); } return { mal, distintos: s.size }; });
    ok(v.mal, 0); si(v.distintos >= 3, 'cambian con el acorde: ' + v.distintos); ok(p.errores, []); await p.context().close();
  }
  /* ── En el celular, lo que sigue se trae a la vista ───── */
  {
    const p = await nueva(null, { viewport: { width: 390, height: 844 } }); await p.click('#ver-guia'); await p.click('[data-lec=loop]'); await p.waitForTimeout(900); const r = await p.evaluate(() => { const a = document.querySelectorAll('#fire .pad')[8].getBoundingClientRect(); return [a.left, a.right]; }); si(r[0] >= 16 && r[1] <= 374, 'pad 9 a la vista: ' + r); si(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); ok(p.errores, []); await p.context().close();
  }
  /* ── Dentro de Claude no hay MIDI: la primera lección lo dice ── */
  {
    const p = await nueva(fs.readFileSync(path.join(__dirname, 'cuenta-falsa.js'), 'utf8')); await p.waitForTimeout(150); await p.click('#ver-guia'); await p.click('[data-lec=conectar]'); ok(await p.textContent('#g-num'), 'Paso 1 de 1'); si((await p.textContent('#g-texto')).includes('Akai Fire Composer.html')); await p.click('#g-listo'); ok(await p.textContent('#g-num'), 'Terminada'); ok(p.errores, []); await p.context().close();
  }

  console.log('guía: ' + n + ' comprobaciones bien'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
