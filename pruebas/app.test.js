// Prueba de punta a punta en Chrome con una Fire simulada
const { chromium } = require('playwright'), path = require('path'), assert = require('assert'), M = require('../src/fire-midi.js'), { chrome, APP, dir } = require('./entorno.js');
const URL_ = dir(APP);
let n = 0; const ok = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); }, si = (x, m) => { n++; assert(x, m); };
(async () => {
  const b = await chromium.launch({ ...chrome, args: ['--no-sandbox'] });
  const nueva = async (ini) => {
    const c = await b.newContext({ viewport: { width: 1280, height: 860 } }), p = await c.newPage(); p.errores = [];
    p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) { p.errores.push(m.text()); console.log('consola', m.text()); } });
    p.on('pageerror', e => { p.errores.push(e.message); console.log('ERROR', e.message, e.stack.split('\n')[1]); });
    await p.route(/fonts\.g/, r => r.abort()); await p.addInitScript(() => { window.__pruebas = {}; }); if (ini) await p.addInitScript(ini);
    await p.addInitScript({ path: path.join(__dirname, 'fire-falsa.js') }); await p.goto(URL_); await p.waitForFunction(() => window.__pruebas.est); await p.waitForTimeout(60); return p;
  };
  const p = await nueva(), E = f => p.evaluate(f), est = () => E(() => JSON.parse(JSON.stringify(__pruebas.est()))), hw = (f, ...a) => p.evaluate(([f, a]) => { __fire[f](...a); __pruebas.giros(); }, [f, a]);
  const B = M.BOTON, total = () => E(() => __pruebas.coach().total);

  // Estado inicial = preset Techno del handoff
  let e = await est(); ok([e.genre, e.key, e.scale, e.prog, e.ext, e.bpm], ['techno', 2, 'menor', 'epica', 'triada', 132]);
  // Conexión
  await p.click('#conectar'); await p.waitForTimeout(150);
  si((await p.textContent('#conectar')).includes('Fire conectada')); ok(await E(() => __fire.pads.filter(Boolean).length > 40), true);
  // La OLED física recibe lo mismo que se ve en pantalla
  const oledIgual = async () => {
    await p.waitForTimeout(260);
    const [msg, vis] = await E(() => { const c = document.getElementById('oled').getContext('2d').getImageData(0, 0, 512, 256).data, v = []; for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) v.push(c[((y * 4 + 2) * 512 + x * 4 + 2) * 4] > 128 ? 1 : 0); return [__fire.oled, v]; });
    const d = msg.slice(11, -1), fb = new Array(8192).fill(0);
    for (let X = 0; X < 1024; X++) for (let f = 0; f < 8; f++) { const r = M.MAPA[f][X % 7]; if (d[Math.floor(X / 7) * 8 + (r / 7 | 0)] >> r % 7 & 1) fb[((X >> 7) * 8 + f) * 128 + (X & 127)] = 1; }
    ok(fb, vis, 'OLED igual'); si(fb.some(Boolean));
  };
  await oledIgual();
  // Pads físicos: grados escriben acordes y avanzan
  await hw('pad', 4); await hw('pad', 3); e = await est(); ok([e.steps[0], e.steps[1], e.sel], [4, 3, 2]);
  await hw('pad', 7); e = await est(); ok([e.steps[2], e.sel], [3, 3]);                                     // ligar
  await hw('tocar', 0x90, B.shift, 127); await hw('pad', 0); await hw('tocar', 0x80, B.shift, 0); e = await est(); ok([e.steps.slice(3, 7), e.sel], [[0, 0, 0, 0], 7]);   // SHIFT + grado = 4 pasos
  // Deshacer y rehacer
  for (let i = 0; i < 4; i++) await hw('boton', B.alt); e = await est(); ok(e.steps, [0,0,0,0,5,5,5,5,2,2,2,2,6,6,6,6]);
  await hw('tocar', 0x90, B.shift, 127); await hw('boton', B.alt); await hw('tocar', 0x80, B.shift, 0); e = await est(); ok(e.steps[0], 4); await hw('boton', B.alt);
  // Fila 3 y 4 eligen paso y modo
  await hw('pad', 48 + 9); e = await est(); ok([e.mode, e.melSel], ['melodia', 9]); await hw('pad', 2); await hw('pad', 7); e = await est(); ok([e.melody[9], e.melody[10], e.melSel], [2, -1, 11]);
  await oledIgual(); await hw('pad', 32 + 5); e = await est(); ok([e.mode, e.sel], ['armonia', 5]);
  // Fila 2
  await hw('pad', 16 + 1); await hw('pad', 16 + 6); await hw('pad', 16 + 10); e = await est(); ok([e.ext, e.inv, e.prog, e.steps.slice(0, 5)], ['septima', 1, 'jazz', [1, 1, 1, 1, 4]]);
  // SELECT: tonalidad, escala, tempo, tema
  await hw('tocar', 0xb0, 0x76, 1); e = await est(); ok(e.key, 3); await hw('boton', 0x19); await hw('tocar', 0xb0, 0x76, 1); e = await est(); ok(e.scale, 'armonica');
  await hw('boton', 0x19); await hw('tocar', 0xb0, 0x76, 0x7f); e = await est(); ok(e.bpm, 131); await hw('boton', 0x19); await hw('tocar', 0xb0, 0x76, 1); ok(await E(() => __pruebas.ui().tema), 'techno'); await hw('tocar', 0xb0, 0x76, 0x7f); ok(await E(() => __pruebas.ui().tema), 'auto');
  // PATTERN y GRID
  await hw('boton', B.arriba); e = await est(); ok(e.bars, 4); await hw('boton', B.abajo); await hw('boton', B.abajo); await hw('boton', B.abajo); e = await est(); ok(e.bars, 1); const s0 = e.sel; await hw('boton', B.der); e = await est(); ok(e.sel, (s0 + 1) % 16);
  // Géneros desde los pads: carga todo y cambia el tema
  for (const [i, g] of ['techno', 'acid', 'house', 'lofi', 'invernadero', 'trap', 'dnb', 'clasica'].entries()) { await hw('pad', 8 + i); e = await est(); ok([e.genre, e.sel, e.inv], [g, 0, 0]); si(await total() >= 90); await oledIgual(); }
  ok((await p.textContent('#tono')), 'Re menor armónica'); ok(await E(() => [...document.querySelectorAll('.perilla')].map(x => x.children[1].textContent)), ['Expresión', 'Rubato', 'Sala', 'Pedal']);
  // Ritmo: las 4 filas son batería; en Clásica cambian de nombre
  await hw('boton', B.drum); ok(await E(() => [1, 2, 3, 4].map(i => [...document.querySelectorAll('.solo')][i - 1].firstChild.textContent)), ['Pedal', 'Acento', 'Arpegio', 'Pulso']);
  await p.click('.estante button:nth-child(1)'); await hw('boton', B.drum); await hw('pad', 16 + 4); e = await est(); ok(e.drums[1], '0000000000001000'); let t = await total(); await hw('pad', 16 + 4); si(await total() > t); await oledIgual();
  // SOLO en Ritmo silencia una fila; en Armonía, una pista
  await hw('boton', B.solo3); ok(await E(() => __pruebas.ui().mudasFila), [false, false, true, false]); ok(await E(() => __fire.luces[0x2a]), 3); await hw('boton', B.solo3);
  await hw('boton', B.step); await hw('boton', B.solo4); ok((await est()).capas, [true, true, true, false]); ok(await E(() => __fire.luces[0x2b]), 3); await hw('boton', B.solo4); ok((await est()).capas, [true, true, true, true]);
  // Perillas y mezcla
  const m0 = (await est()).macros[1]; await hw('tocar', 0xb0, 0x11, 3); e = await est(); si(Math.abs(e.macros[1] - m0 - .048) < 1e-6); await hw('boton', B.modo); await hw('tocar', 0xb0, 0x10, 0x7e); si(Math.abs(await E(() => __pruebas.ui().mezcla[0]) - .768) < 1e-6); ok(await E(() => __fire.luces[0x1b]), 0x12); await hw('boton', B.modo); ok(await E(() => [__fire.luces[0x1b], [...document.querySelectorAll('.perilla')].map(x => x.children[1].textContent)]), [0x14, ['Swing', 'Humano', 'Acento', 'Largo']]); await hw('tocar', 0xb0, 0x10, 25); si(Math.abs((await est()).toque[0] - .4) < 1e-6); await hw('boton', B.modo); ok(await E(() => __fire.luces[0x1b]), 0x11);
  // PLAY y cabeza de reproducción en pads físicos
  await hw('boton', B.play); await p.waitForTimeout(700); ok(await E(() => [__pruebas.motor().sonando, __fire.luces[0x33]]), [true, 4]); si(await E(() => __fire.pads.slice(32).filter(x => x === 0x7f7f7f).length >= 1)); const a1 = await E(() => __pruebas.motor().paso()); await p.waitForTimeout(400); si(await E(() => __pruebas.motor().paso()) !== a1);
  // Grabar: escribe en el paso que suena
  await hw('boton', B.note); await hw('boton', B.rec); const antes = await est(); const donde = await E(() => { const m = __pruebas.motor(); __fire.pad(5); return Teoria.pasoFrase(__pruebas.est(), m.pasoCercano().abs); }); e = await est(); ok([e.melody[donde], e.melSel], [5, antes.melSel]);
  await hw('boton', B.stop); ok(await E(() => __pruebas.motor().sonando), false);
  // Desde cero con SHIFT + STOP y coach desde los pads
  await hw('tocar', 0x90, B.shift, 127); await hw('boton', B.stop); await hw('tocar', 0x80, B.shift, 0); e = await est(); ok(e.melody, Array(16).fill(-1));
  await p.click('#cero'); t = await total(); si(t < 40, 'desde cero ' + t); ok(await p.textContent('#veredicto'), 'En bruto'); await oledIgual();
  const camino = [t]; for (let i = 0; i < 14; i++) { const hay = await E(() => !!__pruebas.sug()); if (!hay) break; const pr = await E(() => __pruebas.sug().nuevoTotal); await hw('boton', B.browser); const x = await total(); ok(x, pr, 'el medidor llega a lo prometido'); si(x > camino[camino.length - 1]); camino.push(x); }
  console.log('BROWSER desde cero:', camino.join(' → ')); si(camino.pop() >= 90);
  await hw('boton', B.perform); e = await est(); ok(e.mode, 'coach'); ok(await E(() => [...document.querySelectorAll('.solo')].map(x => x.firstChild.textContent)), ['Armonía', 'Melodía', 'Ritmo', 'Género']); await oledIgual(); await hw('boton', B.perform); e = await est(); si(e.mode !== 'coach');
  // Pantalla: controles de la PC
  await p.click('#octava button[data-v="10"]'); await p.click('#escalas button[data-v="menor"]'); ok(await p.textContent('#tono'), 'Si♭ menor'); await p.click('#progresiones button[data-v="canon"]'); e = await est(); ok(e.steps.slice(0, 4), [0, 0, 4, 4]);
  await hw('boton', B.step); await p.click('#fire .pad >> nth=36'); e = await est(); ok([e.mode, e.sel], ['armonia', 4]); await p.keyboard.press('Digit2'); e = await est(); ok(e.steps[4], 1); await p.keyboard.press('Control+z'); e = await est(); ok(e.steps[4], 5);
  await p.keyboard.press('Space'); ok(await E(() => __pruebas.motor().sonando), true, 'espacio toca'); await p.keyboard.press('Space'); ok(await E(() => __pruebas.motor().sonando), false, 'espacio para');
  // Acid: slide entre notas del mismo octavo y sin notas colgadas al parar
  await p.click('.estante button:nth-child(2)'); await hw('boton', B.play); await p.waitForTimeout(1200); si(await E(() => __pruebas.motor().vivas.size > 0)); await hw('boton', B.stop); await p.waitForTimeout(1500); ok(await E(() => __pruebas.motor().vivas.size), 0, 'voces colgadas'); await p.click('.estante button:nth-child(1)');
  // Temas: elegir, crear, guardar y que sobreviva a recargar; los pads físicos cambian
  if (await E(() => __pruebas.motor().sonando)) await hw('boton', B.stop);
  await hw('boton', B.step); const c0 = await E(() => __fire.pads[1]); await p.click('#ver-temas'); await p.click('[data-tema=neon]'); ok(await E(() => getComputedStyle(document.body).getPropertyValue('--campo').trim()), '#ff2e93'); si(await E(() => __fire.pads[1]) !== c0, 'el tema llega a los pads físicos');
  await p.click('#crear-tema'); await p.evaluate(() => { const i = document.getElementById('c-campo'); i.value = '#123456'; i.dispatchEvent(new Event('input', { bubbles: true })); const g = document.getElementById('c-g1'); g.value = '#00ff00'; g.dispatchEvent(new Event('input', { bubbles: true })); });
  si((await E(() => __fire.pads[1]) & 0xff00ff) === 0, 'vista previa en la Fire'); await p.fill('#nombre-tema', 'Mi <b>noche</b>'); await p.click('#editor [type=submit]'); ok(await E(() => __pruebas.propios().map(t => [t.nombre, t.campo, t.grados[1]])), [['Mi <b>noche</b>', '#123456', '#00ff00']]); ok(await E(() => document.querySelectorAll('#temas b').length), 0, 'el nombre es texto, no HTML');
  await p.click('#azar-tema', { force: true }).catch(() => {}); await p.waitForTimeout(400);
  const guardado = await est(); await p.reload(); await p.waitForTimeout(250); e = await est(); ok([e.key, e.scale, e.steps, e.melody, e.drums], [guardado.key, guardado.scale, guardado.steps, guardado.melody, guardado.drums]); ok(await E(() => [__pruebas.propios().length, getComputedStyle(document.body).getPropertyValue('--campo').trim()]), [1, '#123456']);
  await p.click('#ver-temas'); await p.click('.quita'); ok(await E(() => [__pruebas.propios().length, __pruebas.ui().tema]), [0, 'auto']);
  // Arrastrar en Ritmo pinta varios golpes
  await p.click('#ver-temas'); await p.click('.estante button:nth-child(4)'); await p.click('.bajo button:nth-child(3)'); const caja = i => p.locator('#fire .pad').nth(i).boundingBox(), x0 = await caja(48), x1 = await caja(52); await p.mouse.move(x0.x + 9, x0.y + 9); await p.mouse.down(); await p.mouse.move(x1.x + 9, x1.y + 9, { steps: 12 }); await p.mouse.up(); e = await est(); ok(e.drums[3].slice(0, 6), '111110');
  // Desconectar apaga todo
  await p.click('#conectar'); await p.waitForTimeout(150); await p.click('#conectar'); await p.waitForTimeout(250); ok(await E(() => [__fire.pads.every(x => !x), __fire.oled.slice(11, -1).every(x => !x)]), [true, true]); ok(p.errores, []);
  // Desconexión del cable y regreso
  await p.click('#conectar'); await p.waitForTimeout(150); await E(() => { const o = [...__fire.acc.outputs.values()][0]; o.state = 'disconnected'; __fire.acc.onstatechange(); }); si(!(await p.isHidden('#aviso'))); await E(() => { const o = [...__fire.acc.outputs.values()][0]; o.state = 'connected'; __fire.acc.onstatechange(); }); await p.waitForTimeout(150); si((await p.textContent('#conectar')).includes('conectada')); si(await p.isHidden('#aviso'));

  // Cambiar de género sin parar, y golpes al azar en todo el aparato mientras suena
  if (!await E(() => __pruebas.motor() && __pruebas.motor().sonando)) await hw('boton', B.play);
  for (let i = 0; i < 16; i++) { await hw('boton', B.step); await hw('pad', 8 + (i * 5) % 8); await p.waitForTimeout(140); }
  const azar = await E(async () => {
    let s = 11; const R = n => (s = (s * 1664525 + 1013904223) >>> 0) % n, notas = [0x19, 0x1a, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x2c, 0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35];
    for (let i = 0; i < 2500; i++) { const k = R(10); if (k < 5) __fire.pad(R(64), 32 + R(90)); else if (k < 8) __fire.boton(notas[R(notas.length)]); else if (k === 8) __fire.tocar(0xb0, 0x10 + R(4), R(2) ? 1 + R(6) : 127 - R(6)); else __fire.tocar(0xb0, 0x76, R(2) ? 1 : 127); if (i % 60 === 0) await new Promise(r => setTimeout(r, 25)); }
    const e = __pruebas.est(), c = __pruebas.coach(); return e.steps.every(x => x >= 0 && x < 7) && e.melody.every(x => x >= -1 && x < 7) && e.drums.every(x => /^[01]{16}$/.test(x)) && e.bpm >= 50 && e.bpm <= 190 && [1, 2, 4].includes(e.bars) && e.macros.every(x => x >= 0 && x <= 1) && c.total >= 0 && c.total <= 100 && (!__pruebas.can() || (__pruebas.can().orden.length <= 48 && __pruebas.can().orden.every(r => __pruebas.can().secc[r]) && JSON.stringify(Cancion.seccion(e)) === JSON.stringify(__pruebas.can().secc[__pruebas.can().rol])));
  }); si(azar, 'estado válido tras 2500 eventos'); await p.waitForTimeout(400); ok(p.errores, []); si(await E(() => __fire.recibido.every(b => b.slice(1, -1).every(x => x < 128))));
  await hw('boton', B.stop); if (await E(() => __pruebas.motor().sonando)) await hw('boton', B.stop); await p.waitForTimeout(2600); ok(await E(() => __pruebas.motor().vivas.size), 0, 'voces colgadas al final');

  // Mensajes cuando algo falla
  for (const [ini, txt] of [[() => { window.__ocupada = true; }, /FL Studio/], [() => { window.__vacia = true; }, /No veo la Fire/], [() => { window.__sinPermiso = true; }, /no dio permiso/]]) { const q = await nueva(ini); await q.click('#conectar'); await q.waitForTimeout(150); si(txt.test(await q.textContent('#aviso p')), await q.textContent('#aviso p')); ok(q.errores, []); await q.context().close(); }
  // Datos guardados dañados no rompen la app
  const q = await nueva(() => { localStorage.setItem('fire-coach:v1', '{"est":{"genre":"nada","steps":[99],"melody":"x","bpm":9999,"macros":[null,2,3,"a"]},"ui":{"tema":"noexiste","mezcla":[1]},"propios":[{"campo":"javascript:"},null]}'); }); ok((await q.evaluate(() => [__pruebas.est().genre, __pruebas.est().bpm, __pruebas.est().steps.length])), ['techno', 132, 16]); ok(q.errores, []);
  console.log(`app: ${n} comprobaciones bien`); await b.close();
})().catch(e => { console.error('FALLÓ', e.message, (e.stack || '').split('\n').filter(l => /app\.test/.test(l)).slice(0, 3).join('\n')); process.exit(1); });
