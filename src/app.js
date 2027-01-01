/* ───────────────────────────────────────────────────────────
   APP: estado, acciones y pintura. Los pads dibujados y los físicos
   pasan por las mismas funciones, así que siempre hacen lo mismo.
   ─────────────────────────────────────────────────────────── */
{
  const T = Teoria, B = Biblioteca, K = Cancion, $ = id => document.getElementById(id);
  const { GENEROS, ESCALAS, PROGRESIONES, EXTENSIONES } = T;
  const LG = Object.keys(GENEROS), LS = Object.keys(ESCALAS), LP = Object.keys(PROGRESIONES), LE = Object.keys(EXTENSIONES), LF = Object.keys(K.FORMAS);
  const INV = ['Fundamental', '1ª inversión', '2ª inversión'];
  const PISTA_MOTOR = [3, 1, 0, 2];                                 // dónde va cada capa en el motor (acordes, bajo, melodía, batería)
  const AREA_FILA = ['armonia', 'melodia', 'ritmo', 'genero'];
  const BANCOS = ['macros', 'mezcla', 'toque'];
  const EDITAN = ['armonia', 'melodia', 'ritmo'], VISTAS = ['coach', 'tension', 'presets'];         // modos que escriben, y vistas de las que se regresa
  const CORTO_GEN = { techno: 'Techno', acid: 'Acid', house: 'House', lofi: 'Lo-fi', invernadero: 'Inver.', trap: 'Trap', dnb: 'DnB', clasica: 'Clás.' };
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const lim = (x, a, b) => Math.max(a, Math.min(b, x));

  /* ── Estado ─────────────────────────────────────────────── */
  let est = { ...T.preset('techno'), mode: 'armonia' };                            // lo que estás editando: tu loop, o la parte elegida de la canción
  let can = null, cur = 0;                                                         // la canción { rol, secc, orden, rellenos }, y en qué pad de su línea de tiempo está el cursor
  let ui = { banco: 'macros', mezcla: [.8, .8, .8, .8], mudasFila: [false, false, false, false], cancion: false, tema: 'auto', metro: false, midi: { acordes: 'suena', bateria: 'fpc', tiempo: 'suena', que: 'cancion' } };
  let propios = [], borrador = null;
  let presets = [], activo = null, confirma = { i: -1, g: -1, hasta: 0 };                  // presets propios y el que está cargado
  const vistos = new Set(), borrados = new Set(); let vistosDe = '', migrado = false;                // para sincronizar con la cuenta
  let rec = false, shift = false, param = 0, modoPrevio = 'armonia', modoEdita = 'armonia';
  let coach, sug, delta = null, aviso = null, brillaHasta = 0, nuevos = [];
  let notaC = null, sugC, deltaC = null;                                           // lo mismo, pero de la canción completa. La sugerencia se calcula cuando hace falta
  const MUSICA = ['genre', 'key', 'scale', 'prog', 'ext', 'inv', 'bpm', 'bars', 'steps', 'melody', 'drums', 'macros', 'toque', 'capas', 'oct'];
  const foto = () => Object.fromEntries(MUSICA.map(k => [k, Array.isArray(est[k]) ? est[k].slice() : est[k]]));
  const pasado = [], futuro = []; let grupo = '', tGrupo = 0;
  const capas = () => T.nombreCapas(est.genre), rellenos = () => (est.genre === 'clasica' ? ['Respiros', 'Resp.', 'Respirar entre partes'] : ['Rellenos', 'Rell.', 'Rellenos entre partes']);
  const hayCancion = () => !!can && can.orden.length > 0, enCancion = () => ui.cancion && hayCancion(), viendo = () => est.mode === 'cancion', parte = (r = can.rol) => K.nombre(est.genre, r);

  let guia = Guia.sanear(null), previo = null;                                     // la lección y el paso en que vas, y lo que tenías antes de practicar
  // Cuántas veces ha pasado cada cosa: así la guía sabe que hiciste lo que pide el paso, vengas de donde vengas
  const sucesos = { genero: 0, acorde: 0, color: 0, inv: 0, prog: 0, nota: 0, silencio: 0, grabada: 0, golpe: 0, solo: 0, deshacer: 0, sugerencia: 0, desde: 0, guardado: 0, midi: 0 };

  const paquete = () => ({ t: Date.now(), migrado, est, can, ui, guia, previo, propios, presets, activo, vistos: [...vistos], borrados: [...borrados], vistosDe });
  let tGuarda = 0;
  function guardar() { clearTimeout(tGuarda); tGuarda = setTimeout(guardarYa, 300); }
  function guardarYa() { clearTimeout(tGuarda); return Guardado.sesion(paquete()); }
  function cargar(d) {
    if (!d || typeof d !== 'object') return;
    const e = d.est || {}, paso = v => (Number.isInteger(v) && v >= 0 && v < 16 ? v : 0);
    est = { ...B.sanearMusica(d.est), sel: paso(e.sel), melSel: paso(e.melSel), mode: [...EDITAN, 'coach', 'tension', 'cancion'].includes(e.mode) ? e.mode : 'armonia' };
    can = B.sanearCancion(d.can, est); if (can) Object.assign(est, K.seccion(can.secc[can.rol]));
    if (d.ui) ui = { ...ui, cancion: d.ui.cancion === true, tema: String(d.ui.tema || 'auto'), mezcla: Array.isArray(d.ui.mezcla) && d.ui.mezcla.length === 4 ? d.ui.mezcla.map(x => lim(+x || 0, 0, 1)) : ui.mezcla,
      midi: { acordes: d.ui.midi?.acordes === 'sostenidos' ? 'sostenidos' : 'suena', bateria: d.ui.midi?.bateria === 'canales' ? 'canales' : 'fpc', tiempo: d.ui.midi?.tiempo === 'rejilla' ? 'rejilla' : 'suena', que: d.ui.midi?.que === 'parte' ? 'parte' : 'cancion' } };
    if (Array.isArray(d.propios)) propios = d.propios.map(B.sanearTema).filter(Boolean).slice(0, 60);
    if (Array.isArray(d.presets)) presets = B.acomodar(d.presets.map(B.sanear).filter(Boolean));
    activo = presets.some(p => p.id === d.activo) ? d.activo : null;
    for (const [de, a] of [[d.vistos, vistos], [d.borrados, borrados]]) if (Array.isArray(de)) de.forEach(k => a.add(String(k)));
    vistosDe = typeof d.vistosDe === 'string' ? d.vistosDe : ''; migrado = d.migrado === true;
    guia = Guia.sanear(d.guia); const v = d.previo; if (v && typeof v === 'object' && v.musica) { const musica = B.sanearMusica(v.musica); previo = { musica, cancion: B.sanearCancion(v.cancion, musica), enCancion: v.enCancion === true, activo: typeof v.activo === 'string' ? v.activo : null, tema: String(v.tema || 'auto'), mezcla: Array.isArray(v.mezcla) && v.mezcla.length === 4 ? v.mezcla.map(x => lim(+x || 0, 0, 1)) : ui.mezcla.slice(), mudas: [0, 1, 2, 3].map(i => Array.isArray(v.mudas) && v.mudas[i] === true), cierre: String(v.cierre || '') }; }
  }

  /* ── Sonido ─────────────────────────────────────────────── */
  let motor = null, pideClic = false;
  function audio() {
    if (!motor) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
      motor = new Sonido.Motor(new C({ latencyHint: 'interactive' })); alMotor(); motor.preparar(est.genre);
    }
    if (motor.ctx.state !== 'running') {
      motor.ctx.resume().catch(() => {});
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) { pideClic = true; decir('Haz clic en cualquier parte de esta página para activar el sonido.'); }
    }
    return motor;
  }
  // Pone al motor al día con lo que hay en pantalla, y lo pasa del loop a la canción o al revés sin detenerlo
  function alMotor() {
    if (!motor) return;
    const cambia = motor.genero !== est.genre, mezcla = PISTA_MOTOR.map((_, m) => ui.mezcla[PISTA_MOTOR.indexOf(m)]); motor.metro = ui.metro;
    if (suena() && enCancion()) { const P = K.plan(est, can); if (motor.plan) motor.ponerCancion(P, mezcla, ui.mudasFila); else { motor.mezcla = mezcla; motor.mudasFila = ui.mudasFila; motor.seguirCon(P, Math.max(0, can.orden[cur] === can.rol ? cur : can.orden.indexOf(can.rol)), est); } }
    else { motor.mezcla = mezcla; motor.mudasFila = ui.mudasFila; if (suena() && motor.plan) motor.seguirCon(null, 0, est); else motor.poner(est); }
    if (cambia) motor.preparar(est.genre);
  }
  const suena = () => !!(motor && motor.sonando);
  function tocar(u = 0) { const m = audio(); if (!m) return avisar('Sonido', 'No hay audio'); if (suena()) m.parar(); alMotor(); m.arrancar(enCancion() ? K.plan(est, can) : null, u); pintar(); }
  function parar() { if (motor) { motor.parar(); alMotor(); } rec = false; pintar(); }
  // Lo que se oye en este instante: paso de la frase, pad de la canción y si es la parte que estás viendo
  function ahora() {
    const d = motor && motor.donde(), U = d && d.u >= 0 && motor.plan ? motor.plan[d.u] : null; if (!d) return { abs: -1, u: -1, k: 0, e: est, aqui: true };
    return U ? { abs: d.abs, u: d.u, k: d.k, e: U.e, aqui: !!can && U.rol === can.rol } : { abs: d.abs, u: -1, k: d.k, e: est, aqui: true };
  }
  const holgura = () => { if (suena()) motor.tic(.9); };                             // antes de un cálculo largo, deja programado casi un segundo

  /* ── Cambios con deshacer ───────────────────────────────── */
  /* solo: toca nada más la parte que estás viendo (con SHIFT); si no, tonalidad, escala y perillas mueven toda la canción.
     cancion: la reemplaza. mueve: [pad, cuántos] se metieron o quitaron ahí, para no perder el lugar que está sonando. */
  function cambiar(parche, { junta = '', silencioso = false, con = null, solo = shift, cancion, mueve } = {}) {
    const antes = foto(), canAntes = can, total = coach ? coach.total : null, totalC = notaC ? notaC.total : null, t = performance.now();
    Object.assign(est, parche);
    if (MUSICA.every(k => String(est[k]) === String(antes[k])) && (cancion === undefined || (K.firma(cancion) === K.firma(can) && (cancion && cancion.rol) === (can && can.rol)))) return false;
    sucesos.color += est.ext !== antes.ext; sucesos.inv += est.inv !== antes.inv; sucesos.prog += 'prog' in parche;
    if (cancion !== undefined) can = cancion; else if (can) can = solo ? K.guardarParte(can, est) : K.propagar(can, antes, est);
    if (!(junta && junta === grupo && t - tGrupo < 900)) { pasado.push({ m: antes, can: canAntes, con }); if (pasado.length > 200) pasado.shift(); }
    grupo = junta; tGrupo = t; futuro.length = 0; cur = lim(cur, 0, Math.max(0, can ? can.orden.length - 1 : 0));
    if (mueve && motor && motor.plan && motor.u >= mueve[0] + (mueve[1] < 0 ? 1 : 0)) motor.u = Math.max(0, motor.u + mueve[1]);
    calcular(); delta = silencioso || total === null ? null : coach.total - total; deltaC = silencioso || totalC === null || !notaC ? null : notaC.total - totalC;
    alMotor(); guardar(); return true;
  }
  // Reemplaza la canción y deja a la vista la parte que trae elegida
  const conCancion = (c, op) => cambiar(c ? K.seccion(c.secc[c.rol]) : {}, { ...op, cancion: c });
  // Lo que cambia junto con la música al cargar un preset: el preset activo, si se toca la canción y, si es propio, tema y mezcla
  const lleva = todo => ({ activo, cancion: ui.cancion, ...(todo && { tema: ui.tema, mezcla: ui.mezcla.slice() }) });
  function volver(de, a) {
    if (!de.length) return avisar('Deshacer', 'Nada más');
    if (de === pasado) sucesos.deshacer++; const x = de.pop(); a.push({ m: foto(), can, con: x.con && lleva(!!x.con.tema) }); Object.assign(est, x.m); can = x.can; cur = lim(cur, 0, Math.max(0, can ? can.orden.length - 1 : 0)); grupo = ''; const t = coach.total, tC = notaC ? notaC.total : null;
    if (x.con) { activo = presets.some(p => p.id === x.con.activo) ? x.con.activo : null; ui.cancion = x.con.cancion; if (x.con.tema) { ui.tema = x.con.tema; ui.mezcla = x.con.mezcla.slice(); } } calcular(); delta = coach.total - t; deltaC = notaC && tC !== null ? notaC.total - tC : null; alMotor(); guardar(); pintar(); return true;
  }
  const deshacer = () => volver(pasado, futuro) && avisar('Deshacer', 'Listo');
  const rehacer = () => volver(futuro, pasado) && avisar('Rehacer', 'Listo');
  // Una parte de la canción se califica por lo que trae: a una intro sin melodía no se le reclama la melodía
  const opcionesParte = () => (can ? K.opciones(est.genre, can.rol, est.capas) : {});
  function calcular() { const op = opcionesParte(); coach = Coach.analizar(est, op); sug = Coach.sugerir(est, undefined, op); coach.ten = Coach.tension(est); notaC = hayCancion() ? K.analizar(est, can) : null; sugC = undefined; }
  function sugerirCancion() { if (sugC === undefined) { holgura(); sugC = K.sugerir(est, can); } return sugC; }

  function avisar(t, v, barra = null, ms = 1300) { aviso = { t, v, barra, hasta: performance.now() + ms }; pintarOled(); }
  function destello(pads) { nuevos = pads; brillaHasta = performance.now() + 900; for (const i of pads) { const e = padsDom[i]; e.classList.remove('nuevo'); void e.offsetWidth; e.classList.add('nuevo'); } }

  /* ── Acciones ───────────────────────────────────────────── */
  const acorde = d => T.acordeDe(est, d);
  const nota = g => T.deletrear(est.key, est.scale)[g].nombre;
  function cargarGenero(i) {
    const g = LG[i]; if (!g) return; sucesos.genero++;
    audio(); const con = lleva(false); ui.cancion = false; ui.mudasFila = [false, false, false, false]; if (viendo()) est.mode = modoPrevio = modoEdita;
    cambiar({ ...T.preset(g) }, { silencioso: true, con, cancion: null }); alMotor(); activo = null; avisar('Script preset', GENEROS[g].nombre); pintar();
  }
  // Cambiar de género empieza un loop nuevo. Si eso se lleva una canción que no has guardado, primero lo confirma
  function pedirGenero(i, enPC) {
    if (!hayCancion() || (elActivo() && !modificado())) return cargarGenero(i); const n = GENEROS[LG[i]].nombre;
    if (enPC) return decir(`${n} empieza con un loop nuevo y quita tu canción, que no está guardada como preset.`, { boton: `Cambiar a ${n}`, fn: () => cargarGenero(i) });
    if (confirma.g === i && performance.now() < confirma.hasta) { confirma.g = -1; return cargarGenero(i); }
    confirma = { i: -1, g: i, hasta: performance.now() + 5000 }; avisar('Repite: quita la canción', n, null, 5000); pintar();
  }
  // Si escribes en una capa que esta parte traía apagada, se enciende: es para oírla
  const prende = f => (est.capas[f] || (f === 2 && est.capas[1]) ? {} : { capas: est.capas.map((v, i) => i === f || v) });
  // Al grabar con la canción sonando, lo que tocas se escribe en la parte que se está oyendo
  function pasoGrabado() { const x = motor.pasoCercano(), U = x.u >= 0 && motor.plan ? motor.plan[x.u] : null; if (U && can && can.secc[U.rol]) elegirParte(U.rol); return T.pasoFrase(est, x.abs); }
  function pulsarGrado(d, vel = 100) {
    const m = audio(), graba = rec && suena();
    if (graba) sucesos.grabada++; if (est.mode === 'melodia') {
      sucesos.nota++; const i = graba ? pasoGrabado() : est.melSel, x = est.melody.slice(); x[i] = d;
      cambiar({ melody: x, ...prende(3) }); if (!graba) est.melSel = (i + 1) % 16; m && m.probarNota(est, d, lim(.62 + (vel - 32) / 95 * .36, .55, 1));
      const e = Coach.encuentro(est, i, d); avisar(`Paso ${i + 1}`, `${nota(d)}  ${e.dentro ? 'del acorde' : e.choque ? 'choca' : 'de paso'}`);
    } else if (est.mode === 'armonia') {
      sucesos.acorde++; const i = graba ? pasoGrabado() : est.sel, n = shift && !graba ? 4 : 1, x = est.steps.slice();
      for (let k = 0; k < n && i + k < 16; k++) x[i + k] = d;
      cambiar({ steps: x, ...prende(2) }); if (!graba) est.sel = (i + n) % 16; m && m.probarAcorde(est, d); avisar(`${acorde(d).romano}  ${T.NOMBRE_FUNCION[acorde(d).funcion]}`, acorde(d).nombre);
    } else if (m) { m.probarAcorde(est, d); avisar(acorde(d).romano, acorde(d).nombre); }
    pintar();
  }
  function silencio() {
    if (est.mode === 'melodia') { sucesos.silencio++; const x = est.melody.slice(); x[est.melSel] = -1; cambiar({ melody: x }); avisar(`Paso ${est.melSel + 1}`, 'Silencio'); est.melSel = (est.melSel + 1) % 16; }
    else if (est.mode === 'armonia') { const x = est.steps.slice(), d = x[(est.sel + 15) % 16]; x[est.sel] = d; cambiar({ steps: x }); avisar('Ligar', `${acorde(d).romano}  ${acorde(d).base}`); est.sel = (est.sel + 1) % 16; }
    pintar();
  }
  function golpe(f, i, valor) {
    const v = valor ?? (est.drums[f][i] === '1' ? '0' : '1'); if (est.drums[f][i] === v) return; sucesos.golpe++;
    const d = est.drums.slice(); d[f] = d[f].slice(0, i) + v + d[f].slice(i + 1);
    const m = audio(); cambiar({ drums: d, ...(v === '1' && prende(0)) }, { junta: valor === undefined ? '' : 'pinta' }); if (v === '1' && m && !suena()) m.probarGolpe(f, est);
    avisar(T.nombreFilas(est.genre)[f], `${v === '1' ? 'Paso' : 'Quita'} ${i + 1}`); pintar();
  }
  function modo(m) {
    if (!VISTAS.includes(m)) modoPrevio = m; if (EDITAN.includes(m)) modoEdita = m; est.mode = m; confirma.i = confirma.g = -1; guardar();
    avisar(can && EDITAN.includes(m) ? parte() : 'Modo', { armonia: 'Armonía', melodia: 'Melodía', ritmo: 'Ritmo', coach: 'Coach', presets: 'Mis presets', tension: 'Tensión', cancion: 'Canción' }[m], null, 700); pintar();
  }
  function aplicarSugerencia(area) {
    if (!area && viendo()) return aplicarCancion();
    const s = area ? Coach.sugerir(est, area, opcionesParte()) : sug;
    if (!s) { avisar(area ? Coach.NOMBRE_AREA[area] : 'Coach', area ? (coach.area[area] === null ? 'No va aquí' : 'Está bien') : 'Nada urgente'); return; }
    sucesos.sugerencia++; const antes = coach.total; cambiar(s.cambio);
    if (EDITAN.includes(est.mode) && s.modo && (s.modo === 'ritmo') !== (est.mode === 'ritmo')) est.mode = modoPrevio = modoEdita = s.modo;
    if (s.modo === 'melodia') est.melSel = s.pads[0] - 48; if (s.modo === 'armonia') est.sel = s.pads[0] - 32;
    avisar(`Coach  ${antes} → ${coach.total}`, s.corto, null, 2200); pintar(); if (EDITAN.includes(est.mode)) destello(s.pads);
  }

  /* ── Canción: partes y línea de tiempo ──────────────────── */
  const bloqueDe = j => (can ? K.grupos(can.orden).find(x => j >= x.ini && j < x.ini + x.n) : null) || null;
  const compas = j => j * K.UNIDAD + 1, dura = () => K.reloj(K.segundos(est, can));
  function ponerEnCancion(si) { if (ui.cancion === si) return; ui.cancion = si; alMotor(); guardar(); }
  // PATTERN/SONG: entra a la canción; desde ahí, regresa a repetir la parte que estás viendo
  function botonCancion() { const sale = viendo() && ui.cancion; ponerEnCancion(!sale); modo(sale ? modoEdita : 'cancion'); if (sale) avisar('Suena solo', can ? parte() : 'Tu loop', null, 1500); }
  // Cambia la parte que estás viendo. No es un cambio en la música, así que no entra a deshacer
  function elegirParte(rol) {
    if (!can || !can.secc[rol] || can.rol === rol) return false;
    can = { ...can, rol }; Object.assign(est, K.seccion(can.secc[rol])); grupo = ''; calcular(); delta = deltaC = null; if (!(suena() && motor.plan)) alMotor(); guardar(); return true;
  }
  const oirParte = () => { const m = audio(); if (m && !suena() && est.capas[2]) m.probarAcorde(est, est.steps[0]); };
  function otraParte(d) {
    const l = K.ROLES.filter(r => can && can.secc[r]); if (l.length < 2) return avisar('Partes', can ? 'Solo hay una' : 'Es un loop');
    elegirParte(l[T.mod(l.indexOf(can.rol) + d, l.length)]); const i = can.orden.indexOf(can.rol); if (i >= 0) cur = i; avisar('Parte', parte()); oirParte(); pintar();
  }
  // Toca una parte para verla; si no existe la arma a partir de tu loop. Con SHIFT la vuelve a armar
  function padParte(rol) {
    const n = parte(rol); audio();
    if (!can) { conCancion(K.nueva(est, rol)); avisar('Tu loop ahora es', n, null, 1800); }
    else if (can.secc[rol] && !shift) { elegirParte(rol); const k = can.orden.filter(r => r === rol).length, i = can.orden.indexOf(rol); if (i >= 0 && can.orden[cur] !== rol) cur = i; avisar(k ? `${k * K.UNIDAD} compases` : 'Todavía no la usas', n); oirParte(); }
    else if (can.secc[rol] && rol === K.principal(est.genre)) return avisar(n, 'Es tu loop base');
    else { const ya = !!can.secc[rol]; holgura(); conCancion(K.crear(est, can, rol), { solo: false }); avisar(ya ? 'Rehecha' : 'Parte nueva', n, null, 1800); oirParte(); }
    pintar();
  }
  function armarForma(f) {
    audio(); holgura(); const { can: c } = K.formar(est, can, f); if (!viendo()) est.mode = modoPrevio = 'cancion'; ui.cancion = true; cur = Math.max(0, c.orden.indexOf(c.rol)); conCancion(c); alMotor();
    avisar(`${dura()}, ${c.orden.length * K.UNIDAD} compases`, K.FORMAS[f].nombre, null, 1800); guardar(); pintar(); destello([8 + LF.indexOf(f)]);
  }
  const ponerRellenos = () => { if (!can) return avisar(rellenos()[0], 'Elige una forma'); conCancion({ ...can, rellenos: !can.rellenos }); avisar(rellenos()[0], can.rellenos ? 'Encendidos' : 'Apagados'); pintar(); };
  // Pinta la línea de tiempo con la parte elegida: después del final alarga, encima de otra la cambia y encima de sí misma la quita
  function pintarLinea(j) {
    if (!can) conCancion(K.nueva(est)); const o = can.orden.slice(), rol = can.rol; let i = j, n = 0;
    if (j >= o.length) { i = o.length; n = j + 1 - i; o.push(...Array(n).fill(rol)); } else if (o[j] === rol) { o.splice(j, 1); n = -1; } else o[j] = rol;
    cur = Math.min(j, Math.max(0, o.length - 1)); conCancion({ ...can, orden: o }, { mueve: [i, n] });
    avisar(n < 0 ? `Quita el compás ${compas(j)}` : n > 1 ? `Compases ${compas(i)} a ${compas(j) + 3}` : `Compás ${compas(j)}`, parte()); pintar();
  }
  // Alarga o acorta 4 compases el bloque donde está el cursor
  function alargar(d) {
    if (!hayCancion()) return avisar('Canción', 'Elige una forma'); const o = can.orden.slice(), rol = o[cur]; if (d > 0 && o.length >= K.MAX) return avisar('Canción', 'Está llena');
    if (d > 0) o.splice(cur, 0, rol); else o.splice(cur, 1); const i = cur; if (d > 0) cur++; else if (o[cur] !== rol && o[cur - 1] === rol) cur--;
    conCancion({ ...can, orden: o }, { mueve: [i, d] }); const g = bloqueDe(cur); avisar(parte(rol), g && g.rol === rol ? `${g.n * K.UNIDAD} compases` : 'Quitada'); if (hayCancion()) elegirParte(can.orden[cur]); pintar();
  }
  // El cursor recorre la canción pad por pad, o de bloque en bloque con SHIFT, y te deja viendo esa parte
  function moverCursor(d) {
    if (!hayCancion()) return avisar('Canción', 'Elige una forma'); const n = can.orden.length;
    if (shift) { const G = K.grupos(can.orden), k = G.findIndex(x => x.ini === bloqueDe(cur).ini); cur = G[T.mod(k + d, G.length)].ini; } else cur = T.mod(cur + d, n);
    elegirParte(can.orden[cur]); avisar(`Compás ${compas(cur)} de ${n * K.UNIDAD}`, parte()); pintar();
  }
  function tocarDesde(j) { if (!hayCancion()) return tocar(); sucesos.desde++; cur = lim(j, 0, can.orden.length - 1); elegirParte(can.orden[cur]); ui.cancion = true; tocar(cur); avisar(`Desde el compás ${compas(cur)}`, parte()); pintar(); }
  function aplicarCancion() {
    const s = sugerirCancion(); if (!s) return avisar('Coach', 'Nada urgente'); sucesos.sugerencia++; if (s.forma) return armarForma(s.forma);
    const antes = notaC.total; holgura(); conCancion({ ...s.can, rol: s.rol || s.can.rol }, s.n ? { mueve: [s.i, s.n] } : {}); const i = s.n ? s.i : can.orden.indexOf(can.rol); if (i >= 0) cur = i;
    avisar(`Coach  ${antes} → ${notaC.total}`, s.corto, null, 2200); pintar(); destello(s.n ? Array.from({ length: s.n }, (_, k) => 16 + i + k) : [K.ROLES.indexOf(can.rol), ...can.orden.flatMap((r, k) => (r === can.rol ? [16 + k] : []))]);
  }
  function soloElLoop() { cambiar(K.seccion(can.secc[K.principal(est.genre)] || can.secc[can.rol]), { cancion: null }); cur = 0; }
  function vaciarCancion() { if (!can) return avisar('Canción', 'No hay'); soloElLoop(); avisar('Canción vacía', 'Queda tu loop', null, 1800); pintar(); }
  function padCancion(i) {
    if (i < 8) return padParte(K.ROLES[i]); if (i < 15) return armarForma(LF[i - 8]); if (i === 15) return ponerRellenos();
    if (!shift) { audio(); return pintarLinea(i - 16); }
    if (hayCancion() && i - 16 < can.orden.length) tocarDesde(i - 16); else avisar('Tocar desde aquí', 'Pad vacío');
  }

  function desdeCero(que, todo) {
    const p = {};
    if (que !== 'melodia' && que !== 'ritmo') p.steps = Array(16).fill(0);
    if (que !== 'armonia' && que !== 'ritmo') p.melody = Array(16).fill(-1);
    if (que !== 'armonia' && que !== 'melodia') p.drums = Array(4).fill('0'.repeat(16));
    est.sel = est.melSel = 0; if (todo) { ui.cancion = false; if (viendo()) est.mode = modoPrevio = modoEdita; } cambiar(p, todo ? { cancion: null } : {}); avisar(can ? parte() : 'Empezar de cero', que === 'melodia' ? 'Melodía' : que === 'ritmo' ? 'Ritmo' : que === 'armonia' ? 'Armonía' : can ? 'Vacía' : 'Todo'); pintar();
  }
  const perilla = (n, d) => tocaste('perilla', 'perilla', () => girarPerilla(n, d));
  function girarPerilla(n, d) {
    if (ui.banco === 'mezcla') { ui.mezcla[n] = lim(ui.mezcla[n] + d, 0, 1); alMotor(); guardar(); }
    else { const k = ui.banco, x = est[k].slice(); x[n] = lim(x[n] + d, 0, 1); cambiar({ [k]: x }, { junta: k + n + shift, silencioso: true }); }
    verPerilla(n); pintar();
  }
  const valorPerilla = n => (ui.banco === 'mezcla' ? ui.mezcla[n] : est[ui.banco][n]);
  const nombrePerilla = n => (ui.banco === 'macros' ? GENEROS[est.genre].macros[n] : ui.banco === 'mezcla' ? capas()[n] : T.nombreToque(est.genre)[n]);
  const verPerilla = n => avisar(nombrePerilla(n) + (can && ui.banco === 'macros' ? shift ? `, solo ${K.corto(est.genre, can.rol)}` : ', toda' : ''), Math.round(valorPerilla(n) * 100), valorPerilla(n));

  const PARAM = ['Tonalidad', 'Escala', 'Tempo', 'Tema'];
  const listaTemas = () => ['auto', ...Object.keys(Temas.PRESETS), ...propios.map(t => t.id)];
  const nombreTema = id => (id === 'auto' ? 'Del género' : (Temas.PRESETS[id] || propios.find(t => t.id === id) || { nombre: 'Del género' }).nombre);
  function verParam() { avisar(PARAM[param] + (can && param < 2 && shift ? `, solo ${K.corto(est.genre, can.rol)}` : ''), [T.nombreTonica(est.key, est.scale), ESCALAS[est.scale].nombre, est.bpm + ' BPM', nombreTema(ui.tema)][param]); }
  const girarSelect = d => tocaste('select', 'giro', () => cambiarParam(d));
  function cambiarParam(d) {
    const s = Math.sign(d);
    if (param === 0) cambiar({ key: T.mod(est.key + s, 12) }, { junta: 'key' + shift });
    else if (param === 1) cambiar({ scale: LS[T.mod(LS.indexOf(est.scale) + s, 8)] }, { junta: 'scale' + shift });
    else if (param === 2) cambiar({ bpm: lim(est.bpm + d, 50, 190) }, { junta: 'bpm' });
    else { const l = listaTemas(); ponerTema(l[T.mod(l.indexOf(ui.tema) + s, l.length)]); }
    giro += s * 18; verParam(); pintar();
  }
  let giro = 0;
  function mover(d) { if (viendo()) return moverCursor(d); if (shift) return otraParte(d); if (est.mode === 'melodia') est.melSel = T.mod(est.melSel + d, 16); else est.sel = T.mod(est.sel + d, 16); guardar(); pintar(); }
  function octava(d) { cambiar({ oct: lim(est.oct + d, -1, 1) }); avisar('Melodía', est.oct ? `Octava ${est.oct > 0 ? 'arriba' : 'abajo'}` : 'Octava normal'); const g = est.melody.find(x => x >= 0), m = audio(); if (m && !suena() && g !== undefined) m.probarNota(est, g); pintar(); }
  function compases(d) { if (shift) return octava(d); if (viendo()) return alargar(d); const l = [1, 2, 4], n = l[lim(l.indexOf(est.bars) + d, 0, 2)]; cambiar({ bars: n }); avisar('La frase dura', n === 1 ? '1 compás' : n + ' compases'); pintar(); }
  // Las capas son de cada parte: así la intro puede entrar sin batería
  function capa(f, si = !est.capas[f]) { cambiar({ capas: est.capas.map((v, i) => (i === f ? si : v)) }, { junta: 'capas' }); }
  function muda(f) {
    if (est.mode === 'coach') return aplicarSugerencia(AREA_FILA[f]); sucesos.solo++;
    if (est.mode === 'ritmo') { ui.mudasFila[f] = !ui.mudasFila[f]; alMotor(); avisar(T.nombreFilas(est.genre)[f], ui.mudasFila[f] ? 'En silencio' : 'Suena'); }
    else { capa(f); avisar(can ? `${parte()}: ${capas()[f].toLowerCase()}` : capas()[f], est.capas[f] ? 'Suena' : 'En silencio'); }
    pintar();
  }

  // Los 20 botones y el SELECT, iguales para la Fire dibujada y la física
  const boton = (id, abajo) => (abajo && id !== 'shift' ? tocaste('boton', id, () => presionar(id, abajo)) : presionar(id, abajo));
  function presionar(id, abajo) {
    if (id === 'shift') { shift = abajo; pintar(); return; }
    if (!abajo) return;
    ({
      step: () => modo('armonia'), note: () => modo('melodia'), drum: () => modo('ritmo'), perform: () => { const v = shift ? 'tension' : 'coach'; modo(est.mode === v ? modoPrevio : v); },
      play: () => (shift && hayCancion() ? tocarDesde(cur) : suena() ? parar() : tocar()), stop: () => (!shift ? parar() : viendo() ? vaciarCancion() : desdeCero(EDITAN.includes(est.mode) ? est.mode : '')),
      rec: () => { if (shift) return bajarMidi(); rec = !rec; avisar('Grabar', rec ? (suena() ? 'Toca un grado' : 'Listo, dale PLAY') : 'Apagado'); pintar(); },
      song: () => { if (!shift) return botonCancion(); ui.metro = !ui.metro; alMotor(); avisar('Metrónomo', ui.metro ? 'Encendido' : 'Apagado'); pintar(); },
      alt: () => (shift ? rehacer() : deshacer()), browser: () => (est.mode === 'presets' ? modo(modoPrevio) : shift ? modo('presets') : aplicarSugerencia()),
      arriba: () => compases(1), abajo: () => compases(-1), izq: () => mover(-1), der: () => mover(1),
      modo: () => { ui.banco = BANCOS[(BANCOS.indexOf(ui.banco) + 1) % 3]; avisar('Perillas', { macros: 'Macros', mezcla: 'Mezcla', toque: 'Toque' }[ui.banco]); pintar(); },
      solo1: () => muda(0), solo2: () => muda(1), solo3: () => muda(2), solo4: () => muda(3),
      select: () => { if (guia.activa && conListo()) return listo(); param = (param + 1) % PARAM.length; verParam(); pintar(); },
    })[id]?.();
  }
  const pad = (i, vel) => tocaste('pad', i, () => tocarPad(i, vel));
  function tocarPad(i, vel) {
    const f = i >> 4, c = i & 15;
    if (est.mode === 'ritmo') return golpe(f, c);
    if (est.mode === 'coach') return aplicarSugerencia(AREA_FILA[f]);
    if (est.mode === 'presets') return padPreset(i);
    if (est.mode === 'cancion') return padCancion(i);
    if (est.mode === 'tension') { est.sel = c; const m = audio(), a = acorde(est.steps[c]); if (m && !suena()) m.probarAcorde(est, a.d); avisar(`Paso ${c + 1}: tensión ${Math.round(coach.ten.pasos[c])}`, `${a.romano} ${a.base}`, null, 2200); guardar(); return pintar(); }
    if (f === 0) { if (c < 7) return pulsarGrado(c, vel); if (c === 7) return silencio(); return pedirGenero(c - 8); }
    if (f === 1) {
      if (c < 5) { cambiar({ ext: LE[c] }); avisar('Color', EXTENSIONES[LE[c]].nombre); }
      else if (c < 8) { cambiar({ inv: c - 5 }); avisar('Inversión', INV[c - 5]); }
      else { const p = LP[c - 8]; cambiar({ prog: p, steps: T.expandir(p) }); avisar('Progresión', PROGRESIONES[p].nombre); }
      const m = audio(); if (m && !suena()) m.probarAcorde(est, est.steps[est.sel]);
      return pintar();
    }
    if (f === 2) { est.mode = modoPrevio = modoEdita = 'armonia'; est.sel = c; const m = audio(); if (m && !suena()) m.probarAcorde(est, est.steps[c]); }
    else { est.mode = modoPrevio = modoEdita = 'melodia'; est.melSel = c; const m = audio(); if (m && !suena() && est.melody[c] >= 0) m.probarNota(est, est.melody[c]); }
    guardar(); pintar();
  }

  /* ── Presets propios ────────────────────────────────────── */
  const enLugar = i => presets.find(p => p.lugar === i), elActivo = () => presets.find(p => p.id === activo);
  const firmaDe = (m, k) => (k ? K.firma(k) + [m.genre, m.bpm, m.toque] : JSON.stringify(m));                     // en una canción no cuenta qué parte estás viendo
  const modificado = () => { const p = elActivo(); return !!p && (firmaDe(foto(), can) !== firmaDe(p.musica, p.cancion) || p.tema !== ui.tema || String(p.mezcla) !== String(ui.mezcla)); };
  function armarPreset(base) {
    const propio = propios.find(t => t.id === ui.tema);
    return { ...base, mod: Date.now(), musica: foto(), cancion: can && JSON.parse(JSON.stringify(can)), tema: propio || Temas.PRESETS[ui.tema] ? ui.tema : 'auto', temaPropio: propio ? { ...propio } : null, mezcla: ui.mezcla.slice(), puntaje: (notaC || coach).total };
  }
  function ponerPreset(p) {
    presets = [...presets.filter(x => x.id !== p.id && x.lugar !== p.lugar), p].sort((a, b) => a.lugar - b.lugar); activo = p.id; confirma.i = -1; sucesos.guardado++;
    const respaldo = guardarYa(); anotar('preset-' + p.id, p).then(si => { if (!si && !respaldo && !cuenta.lista) decir('No se pudo guardar en este navegador. Exporta tus presets para no perderlos.'); });
    avisar('Guardado', p.nombre, null, 1800); pintar(); destelloPreset(p.lugar);
  }
  // Lleva la cuenta de lo que se crea y se borra aquí, para que la copia de la cuenta no lo regrese ni lo quite
  function anotar(k, datos) {
    vistos.delete(k); if (datos) { borrados.delete(k); cuenta.subir(k, datos); } else { borrados.add(k); cuenta.quitar(k); }
    return datos ? Guardado.poner(k, datos) : Guardado.quitar(k);
  }
  function ponerPropio(t) { propios = [...propios.filter(x => x.id !== t.id), t]; anotar('tema-' + t.id, t); }
  function quitarPropio(id) { propios = propios.filter(t => t.id !== id); anotar('tema-' + id, null); if (ui.tema === id) ui.tema = 'auto'; guardar(); }
  const destelloPreset = i => { if (est.mode === 'presets') destello([i]); };
  // Nuevo preset: sin lugar, va al primero libre; sin nombre, se nombra solo
  function guardarNuevo(nombre = '', lugar = B.libre(presets)) {
    if (lugar < 0) { avisar('Mis presets', 'Están llenos'); return decir(`Los ${B.LUGARES} lugares están llenos. Borra alguno o reemplázalo para guardar otro.`); }
    const viejo = enLugar(lugar); if (viejo) olvidarPreset(viejo);
    ponerPreset(armarPreset({ id: B.nuevoId('s'), lugar, nombre: B.unico(B.limpio(nombre) || B.nombreBase(foto()), presets) }));
    if (viejo) decir(`Se reemplazó “${viejo.nombre}”.`, { boton: 'Recuperarlo', fn: () => recuperar(viejo, false) });
  }
  function guardarCambios(nombre) { const p = elActivo(); if (!p) return guardarNuevo(nombre); ponerPreset(armarPreset({ id: p.id, lugar: p.lugar, nombre: B.limpio(nombre) || p.nombre })); }
  function cargarPreset(p) {
    audio(); const con = lleva(true); if (p.temaPropio && !propios.some(t => t.id === p.temaPropio.id)) ponerPropio({ ...p.temaPropio });
    confirma.i = confirma.g = -1; borrador = null; $('editor').hidden = true; ui.tema = p.tema; ui.mezcla = p.mezcla.slice(); ui.mudasFila = [false, false, false, false]; activo = p.id; est.sel = est.melSel = 0;
    const x = JSON.parse(JSON.stringify(p)), seguia = suena(); if (seguia && (x.cancion || motor.plan)) motor.parar();
    ui.cancion = !!(x.cancion && x.cancion.orden.length); cur = Math.max(0, x.cancion ? x.cancion.orden.indexOf(x.cancion.rol) : 0); if (viendo() && !x.cancion) est.mode = modoPrevio = modoEdita;
    cambiar(x.musica, { silencioso: true, con, cancion: x.cancion || null }); delta = deltaC = null; alMotor(); if (seguia && !suena()) tocar(); guardar(); avisar(`Preset ${p.lugar + 1}`, p.nombre, null, 1800); pintar();
  }
  function olvidarPreset(p) { presets = presets.filter(x => x.id !== p.id); if (activo === p.id) activo = null; anotar('preset-' + p.id, null); guardar(); }
  function borrarPreset(id) {
    const p = presets.find(x => x.id === id); if (!p) return; const era = activo === id; olvidarPreset(p); pintar();
    decir(`Se borró “${p.nombre}”.`, { boton: 'Deshacer', fn: () => recuperar(p, era) });
  }
  // Regresa un preset borrado o reemplazado: a su pad si sigue libre, o al primero que haya
  function recuperar(p, eraActivo) {
    const lugar = enLugar(p.lugar) ? B.libre(presets) : p.lugar, a = activo; if (lugar < 0) return decir('No hay lugar libre para recuperarlo.');
    ponerPreset({ ...p, lugar, mod: Date.now() }); activo = eraActivo ? p.id : a; huella = ''; guardar(); pintar();
  }
  // En la Fire: un toque carga; SHIFT + pad guarda ahí, y si está ocupado pide un segundo toque
  function padPreset(i) {
    const p = enLugar(i);
    if (!shift) return p ? cargarPreset(p) : avisar(`Pad ${i + 1} vacío`, 'SHIFT + pad guarda aquí', null, 1800);
    if (!p) return guardarNuevo('', i);
    if (p.id === activo) return guardarCambios();
    if (confirma.i === i && performance.now() < confirma.hasta) return guardarNuevo('', i);
    confirma = { i, g: -1, hasta: performance.now() + 5000 }; avisar('Repite para reemplazar', p.nombre, null, 5000); pintar();
  }

  /* ── Archivos: MIDI y copia de presets ──────────────────── */
  let descargas = null; const publicada = !!window.claude?.use;
  async function bajar(filename, data, type) {
    if (publicada) {
      const no = 'Esta vista no permite descargar archivos.';
      if (!descargas) descargas = await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(r, 6000, null))]);
      if (!descargas) { decir(no); return false; }
      try { await descargas.save({ filename, data }); return true; }
      catch (e) {
        const m = { declined: '', rate_limited: 'Ya hay una descarga esperando tu respuesta.', host_unavailable: 'Esta app no puede guardar archivos. Abre la página en el navegador de tu computadora.', unavailable: no, not_granted: no, capability_disabled: no, capability_removed: no }[e.code] ?? 'No se pudo descargar el archivo. Inténtalo otra vez.';
        if (m) decir(m); return false;
      }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    return true;
  }
  const todaEnMidi = () => hayCancion() && ui.midi.que === 'cancion';
  const opcionesMidi = () => ({ ...ui.midi, mudasFila: ui.mudasFila, plan: todaEnMidi() ? K.plan(est, can).map(u => ({ ...u, nombre: parte(u.rol) })) : null });
  async function bajarMidi() {
    holgura(); const op = opcionesMidi(), e = op.plan ? op.plan[0].e : est; if (!Midi.pistas(e, op).pistas.length) { avisar('MIDI', 'No hay notas'); return decir('No hay nada que exportar: todas las pistas están vacías o en silencio.'); }
    const p = elActivo(), que = !can ? '' : op.plan ? ', cancion' : `, ${Midi.ascii(parte())}`, nombre = p ? `${Midi.ascii(p.nombre).replace(/&/g, 'and').replace(/[^\w .-]/g, '').trim() || 'Preset'}${can && !op.plan ? que : ''} ${est.bpm} BPM` : Midi.nombreArchivo(e, que), datos = Midi.archivo(e, op);
    if (await (publicada ? bajar(nombre + '.zip', Midi.zip(nombre + '.mid', datos), 'application/zip') : bajar(nombre + '.mid', datos, 'audio/midi'))) { sucesos.midi++; avisar('MIDI', 'Descargado', null, 1600); guiar(); }
  }
  const exportarPresets = () => bajar('Akai Fire Composer presets.json', B.empacar(presets, propios), 'application/json');
  async function importarPresets(archivo) {
    let d; try { d = B.desempacar(await archivo.text()); } catch (e) { return decir(e.message); }
    const f = B.fusionar(presets, d.presets), temas = d.temas.filter(t => !propios.some(x => x.id === t.id)); presets = f.lista;
    temas.forEach(ponerPropio); for (const p of presets) if (f.cambiaron.has(p.id)) anotar('preset-' + p.id, p);
    guardarYa(); huella = ''; pintar();
    const { fuera } = f, n = f.cambiaron.size, cuantos = (x, una, varios) => (x ? [`${x} ${x === 1 ? una : varios}`] : []), que = [...cuantos(n, 'preset', 'presets'), ...cuantos(temas.length, 'tema', 'temas')];
    const sobra = fuera ? ` ${fuera === 1 ? 'Uno no cupo' : fuera + ' no cupieron'}: solo hay ${B.LUGARES} lugares.` : '';
    decir((que.length ? `Se ${n + temas.length === 1 ? 'importó' : 'importaron'} ${que.join(' y ')}.` : fuera ? '' : 'Ese archivo no trae nada nuevo: ya tenías todo.') + sobra);
  }

  // Otra pestaña con la app pudo guardar o borrar algo: al volver a esta se pone al día
  async function alDia() {
    const g = await Guardado.cosas(); if (!g) return; const firma = l => l.map(x => x.id + ':' + x.mod).sort().join();
    const ps = g.presets.map(B.sanear).filter(Boolean), ts = g.propios.map(B.sanearTema).filter(Boolean); if (firma(ps) === firma(presets) && firma(ts) === firma(propios)) return;
    presets = B.acomodar(ps); propios = ts; if (!elActivo()) activo = null; huella = ''; pintar();
  }

  /* ── Cuenta: en la página publicada los presets y temas te siguen ── */
  const cuenta = new B.Cuenta({
    alLlegar(todo, firmes) {
      const remoto = new Map([...todo].filter(([k]) => /^(preset|tema)-/.test(k))), local = new Map([...presets.map(p => ['preset-' + p.id, p]), ...propios.map(t => ['tema-' + t.id, t])]);
      // Otra cuenta, o una que llega vacía, nunca borra lo de aquí: se vuelve a subir
      if (vistosDe !== cuenta.id || !remoto.size) vistos.clear(); vistosDe = cuenta.id;
      const r = B.comparar(local, remoto, vistos, borrados, k => cuenta.quieta(k));
      for (const k of r.quitarAqui) { presets = presets.filter(p => 'preset-' + p.id !== k); propios = propios.filter(t => 'tema-' + t.id !== k); Guardado.quitar(k); }
      for (const k of r.bajar) {
        if (k.startsWith('preset-')) { const p = B.sanear(remoto.get(k)); if (p) { presets = [...presets.filter(x => x.id !== p.id), p]; Guardado.poner(k, p); } }
        else { const t = B.sanearTema(remoto.get(k)); if (t) { propios = [...propios.filter(x => x.id !== t.id), t]; Guardado.poner(k, t); } }
      }
      presets = B.acomodar(presets); if (!elActivo()) activo = null;
      r.subir.forEach(k => cuenta.subir(k, local.get(k))); r.quitarAlla.forEach(k => cuenta.quitar(k));
      // "Visto" es solo lo confirmado arriba: si algo que apenas va subiendo contara, un fallo al subirlo parecería que lo borraste en otro lado
      vistos.clear(); for (const k of remoto.keys()) if (firmes.has(k) && !borrados.has(k)) vistos.add(k); for (const k of [...borrados]) if (!remoto.has(k)) borrados.delete(k);
      if (r.bajar.length || r.quitarAqui.length) { huella = ''; pintar(); } guardar(); notaPresets();
    },
    alFallar(e) { notaPresets(); if (e && e.code === 'quota_exceeded') decir('Tu cuenta ya no tiene espacio para más presets. Este quedó guardado solo en este navegador.'); },
  });

  /* ── Tema ───────────────────────────────────────────────── */
  let tema, colorParte, idTema = '';
  function calcularTema() {
    const t = borrador || (ui.tema !== 'auto' && (Temas.PRESETS[ui.tema] || propios.find(x => x.id === ui.tema))) || Temas.PRESETS[est.genre], id = JSON.stringify(t);
    if (id === idTema) return false;
    idTema = id; tema = Temas.completo(t); colorParte = Temas.partes(tema); mezclas.clear();
    const r = document.documentElement.style;
    Object.entries({ campo: tema.campo, tinta: tema.tinta, casco: tema.casco, tc: tema.tintaCasco, plano: tema.plano, hueco: tema.hueco, acento: tema.acento, ta: tema.tintaAcento, canto: Temas.mezcla(tema.casco, '#000000', tema.claro ? .28 : .5) }).forEach(([k, v]) => r.setProperty('--' + k, v));
    return true;
  }
  function ponerTema(id) { ui.tema = id; borrador = null; $('editor').hidden = true; guardar(); pintar(); }
  const { vivo } = Temas;

  /* ── Qué muestra cada pad ───────────────────────────────── */
  const NEUTRO = '#dfe6ff';
  function mapa(paso, u = -1, k = 0) {
    const p = new Array(64), modo = est.mode, iF = paso < 0 ? -1 : T.pasoFrase(est, paso), i16 = paso < 0 ? -1 : paso % 16;
    const pon = (i, c, n, t = '', a = '', x) => { p[i] = { c, n, t, a, ...x }; };
    if (modo === 'ritmo') {
      const filas = T.nombreFilas(est.genre);
      for (let f = 0; f < 4; f++) for (let i = 0; i < 16; i++) {
        const v = est.drums[f][i] === '1', k = ui.mudasFila[f] ? .35 : est.capas[0] ? 1 : .45;
        pon(f * 16 + i, v ? tema.bateria[f] : NEUTRO, (v ? .9 : i % 4 ? .05 : .13) * k, '', `${filas[f]}, paso ${i + 1}${v ? ', activo' : ''}`, { on: v, h: i === i16 && v });
        if (i === i16 && !v) p[f * 16 + i].n = .42;
      }
      return p;
    }
    if (modo === 'coach') {
      AREA_FILA.forEach((a, f) => {
        const v = coach.area[a]; if (v === null) { for (let i = 0; i < 16; i++) pon(f * 16 + i, NEUTRO, .05, i ? '' : '–', i ? '' : `${Coach.NOMBRE_AREA[a]}: esta parte no la trae`); return; }
        const n = Math.round(v / 100 * 16), c = v < 50 ? '#ff3b30' : v < 65 ? '#ff8a1f' : v < 78 ? '#ffd23f' : v < 90 ? '#8be04e' : '#2ee6a6';
        for (let i = 0; i < 16; i++) pon(f * 16 + i, i < n ? c : NEUTRO, i < n ? .9 : .05, i === Math.max(0, n - 1) ? String(v) : '', i ? '' : `${Coach.NOMBRE_AREA[a]}: ${v} de 100. Toca para aplicar la sugerencia`);
      });
      return p;
    }
    if (modo === 'presets') {
      for (let i = 0; i < 64; i++) {
        const q = enLugar(i), va = q && q.id === activo;
        if (q) pon(i, vivo(B.campoDe(q)), va ? 1 : .62, B.etiqueta(q), `Pad ${i + 1}: ${q.nombre}. ${shift ? va ? 'Toca para guardar los cambios' : 'Toca dos veces para reemplazarlo' : 'Toca para cargarlo'}`, { s: va || confirma.i === i, on: !!va });
        else pon(i, NEUTRO, shift ? .3 : .05, shift ? '+' : '', shift ? `Guardar en el pad ${i + 1}` : `Pad ${i + 1}, vacío`);
      }
      return p;
    }
    // Tensión: una columna por paso, del color de su acorde. Cada pad es un cuarto de la escala
    if (modo === 'tension') {
      est.steps.forEach((d, i) => {
        const v = coach.ten.pasos[i], a = acorde(d), alto = Math.min(3, Math.floor(v / 25)), entra = !i || est.steps[i - 1] !== d;
        for (let q = 0; q < 4; q++) {
          const x = lim((v - q * 25) / 25, 0, 1), hay = x > .08 || !q;
          pon((3 - q) * 16 + i, hay ? tema.grados[d] : NEUTRO, hay ? .16 + .76 * x : .05, q === alto && (i % 4 === 0 || entra) ? String(Math.round(v)) : !q && entra ? a.romano : '', `Paso ${i + 1}: ${a.romano}, ${a.nombre}, tensión ${Math.round(v)}`, { s: !q && i === est.sel, h: i === iF && hay && q <= alto });
        }
      });
      return p;
    }
    // Canción: arriba las partes, las formas y los rellenos; abajo la línea de tiempo, un pad por cada 4 compases
    if (modo === 'cancion') {
      const forma = hayCancion() ? K.formaDe(est.genre, can.orden) : null;
      K.ROLES.forEach((r, i) => { const hay = can && can.secc[r], va = !!hay && r === can.rol; pon(i, colorParte[r], va ? 1 : hay ? .6 : shift || !can ? .22 : .1, K.corto(est.genre, r), `${parte(r)}: ${hay ? shift ? 'tócala para rehacerla desde tu loop' : 'tócala para verla' : 'todavía no existe, tócala para armarla'}`, { s: va, on: va }); });
      LF.forEach((f, i) => pon(8 + i, NEUTRO, f === forma ? 1 : f === K.TIPICA[est.genre] ? .42 : .24, K.FORMAS[f].nombre, `Forma ${K.FORMAS[f].nombre}: ${K.FORMAS[f].nota}`, { on: f === forma }));
      pon(15, tema.bateria[0], can && can.rellenos ? .95 : .14, rellenos()[1], `${rellenos()[2]}: ${can && can.rellenos ? 'encendidos' : 'apagados'}`, { on: !!(can && can.rellenos) });
      for (let j = 0; j < K.MAX; j++) {
        const r = can && can.orden[j]; if (!r) { pon(16 + j, NEUTRO, can && j === can.orden.length ? .16 : j % 4 ? .04 : .09, '', `Compás ${compas(j)}, vacío`); continue; }
        pon(16 + j, colorParte[r], r === can.rol ? .95 : .5, j && can.orden[j - 1] === r ? '' : K.corto(est.genre, r), `Compás ${compas(j)}: ${parte(r)}`, { s: j === cur && u < 0, h: j === u && k % 4 < 2 });           // el que suena late con el pulso
      }
      return p;
    }
    const mel = modo === 'melodia', actual = est.steps[mel ? est.melSel : est.sel], sonando = iF >= 0 ? est.steps[iF] : -1;
    for (let d = 0; d < 7; d++) {
      const a = acorde(d), en = mel && Coach.encuentro(est, rec && iF >= 0 ? iF : est.melSel, d).dentro;                        // al grabar, las del acorde que está sonando
      pon(d, tema.grados[d], mel ? (en ? 1 : .24) : d === (iF >= 0 ? sonando : actual) ? 1 : .72, mel ? nota(d) : a.romano, `Grado ${d + 1}: ${mel ? nota(d) + (en ? ', nota del acorde' : ', nota de paso') : a.romano + ', ' + a.nombre}`);
    }
    pon(7, NEUTRO, .3, mel ? 'Sil.' : 'Ligar', mel ? 'Silencio' : 'Ligar: alarga el acorde anterior');
    LG.forEach((g, i) => pon(8 + i, vivo(Temas.PRESETS[g].campo), g === est.genre ? 1 : .34, CORTO_GEN[g], `Script preset ${GENEROS[g].nombre}`, { on: g === est.genre }));
    LE.forEach((e, i) => pon(16 + i, NEUTRO, e === est.ext ? 1 : .2, EXTENSIONES[e].corto, `Color: ${EXTENSIONES[e].nombre}`, { on: e === est.ext }));
    ['Fund.', '1ª', '2ª'].forEach((t, i) => pon(21 + i, tema.bateria[1], i === est.inv ? 1 : .2, t, `Inversión: ${INV[i]}`, { on: i === est.inv }));
    LP.forEach((k, i) => { const on = k === est.prog && String(T.expandir(k)) === String(est.steps); pon(24 + i, tema.bateria[3], on ? 1 : .22, PROGRESIONES[k].corto || PROGRESIONES[k].nombre, `Progresión ${PROGRESIONES[k].nombre}`, { on }); });
    const calla = f => (est.capas[f] ? 1 : .45);                              // una capa apagada se ve tenue
    est.steps.forEach((d, i) => pon(32 + i, tema.grados[d], (mel ? .4 : .8) * (est.capas[2] || est.capas[1] ? 1 : .45), acorde(d).romano, `Acordes, paso ${i + 1}: ${acorde(d).romano}, ${acorde(d).nombre}`, { s: !mel && i === est.sel, h: i === iF }));
    est.melody.forEach((g, i) => pon(48 + i, g < 0 ? NEUTRO : tema.grados[g], g < 0 ? (i % 4 ? .05 : .12) : (mel ? .92 : .6) * calla(3), g < 0 ? '' : nota(g), `Melodía, paso ${i + 1}: ${g < 0 ? 'silencio' : nota(g)}`, { s: mel && i === est.melSel, h: i === iF }));
    return p;
  }

  /* ── Pintura ────────────────────────────────────────────── */
  const padsDom = [], botDom = {}, perDom = []; let viejos = [];
  const mezclas = new Map();
  function colorPad(c, n) {
    const k = c + n.toFixed(2); if (mezclas.has(k)) return mezclas.get(k);
    const b = Temas.mezcla(tema.claro ? Temas.mezcla(tema.hueco, '#000000', .1) : tema.hueco, c, n >= 1 ? 1 : Math.min(1, n ** .8));
    let f = Temas.tintaPara(b); if (n < .5 && n > 0 && Temas.contraste(vivo(c), b) >= 4.5) f = vivo(c);
    const r = { b, f }; mezclas.set(k, r); return r;
  }
  function led({ c, n, s, h }, tic) {
    if (h) return 0x7f7f7f;
    if (n <= 0) return 0;
    let x = Temas.rgb(c).map(v => (v / 255) ** 2.1), k = n >= 1 ? 1 : n ** 1.7;
    if (s && tic) { x = x.map(v => .35 + v * .65); k = 1; }                  // el paso elegido parpadea hacia blanco
    const v = x.map(q => Math.round(127 * q * k)); if (!Math.max(...v)) v[x.indexOf(Math.max(...x))] = 1;
    return v[0] << 16 | v[1] << 8 | v[2];
  }
  let pasoPintado = -2; const llave = A => (A.abs < 0 ? -1 : (A.u + 1) * 64 + A.k % 64);
  function pintarPads(A, forzar) {
    const m = mapa(A.aqui ? A.abs : -1, A.u, A.k), marca = !guia.activa && sug && EDITAN.includes(est.mode) && (sug.modo === 'ritmo') === (est.mode === 'ritmo') ? sug.pads : [], sigue = marcas.pads;
    m.forEach((x, i) => {
      const cab = x.h ? 1 : 0, col = cab ? { b: tema.claro ? '#1a1714' : '#ffffff', f: tema.claro ? '#ffffff' : '#0a0a0c' } : colorPad(x.c, x.n);
      const cls = (x.n > .55 && !cab ? 'prende ' : '') + (x.s ? 'sel ' : '') + (marca.includes(i) ? 'sug' : sigue.includes(i) ? 'guia' : ''), id = col.b + col.f + x.t + cls + x.a + x.on;
      if (!forzar && viejos[i] === id) return;
      viejos[i] = id; const e = padsDom[i];
      e.style.setProperty('--b', col.b); e.style.setProperty('--f', col.f); if (e.textContent !== x.t) e.textContent = x.t;
      e.className = 'pad ' + cls + (nuevos.includes(i) && performance.now() < brillaHasta ? ' nuevo' : ''); e.setAttribute('aria-label', x.a || 'Sin función'); e.title = est.mode === 'presets' || est.mode === 'cancion' || i < 32 && est.mode !== 'ritmo' ? x.a : '';
      if (x.on === undefined) e.removeAttribute('aria-pressed'); else e.setAttribute('aria-pressed', x.on);
    });
    if (fire.lista) { const tic = Math.floor(performance.now() / 320) % 2; fire.pads(m.map((x, i) => { if (!guia.activa) return led(x, tic); const v = led(x, !sigue.includes(i)); return tic && sigue.includes(i) ? (v === 0x7f7f7f ? 0 : 0x7f7f7f) : v; })); }
  }

  const pantalla = new Oled.Pantalla();
  function pintarOled(A = ahora()) {
    const P = pantalla.limpiar(), paso = A.aqui ? A.abs : -1, iF = paso < 0 ? -1 : T.pasoFrase(est, paso);
    if (aviso && performance.now() < aviso.hasta) {
      P.texto(aviso.t, 0, 2); P.rect(0, 13, 128, 1); const alto = aviso.barra === null ? 26 : 20;
      const v = String(aviso.v), k = v.indexOf(' '), a = v.slice(0, k), b = v.slice(k + 1);
      if (P.ancho(v, 2) <= 128) P.ajustar(v, 0, alto, 128, 3);
      else if (k > 0 && P.ancho(a, 2) <= 128 && P.ancho(b, 2) <= 128) { P.texto(a, 0, 19, 2); P.texto(b, 0, 39, 2); } else P.parrafo(v, 0, alto, 128, 3, 11);
      if (aviso.barra !== null) { P.marco(0, 52, 128, 10); P.rect(2, 54, Math.round(aviso.barra * 124), 6); }
    } else if (guia.activa) { aviso = null; oledGuia(P); } else {
      aviso = null;
      // Con canción, arriba va el nombre de la parte; si no, la tonalidad completa
      const tono = T.nombreTono(est.key, est.scale); if (can) { P.texto(parte(), 0, 0); P.texto(`${T.nombreTonica(est.key, est.scale)}${ESCALAS[est.scale].int[2] === 3 ? 'm' : ''}  ${est.bpm}`, 128, 0, 1, 1); } else { P.texto(tono, 0, 0); P.texto(est.bpm, 128, 0, 1, 1); } P.rect(0, 10, 128, 1);
      const total = String(coach.total), pone = (y, e) => { P.texto(total, 128, y, e, 1); };
      if (viendo()) oledCancion(P, A);
      else if (est.mode === 'tension') {
        const i = iF >= 0 ? iF : est.sel, a = acorde(est.steps[i]); P.texto(Math.round(coach.ten.pasos[i]), 128, 14, 2, 1); P.texto('tensión', 128, 31, 1, 1); P.ajustar(a.romano, 128, 43, 30, 2, 1);
        coach.ten.pasos.forEach((v, k) => { const h = Math.max(1, Math.round(v * .44)), x = k * 6; if (k === i) P.rect(x, 60 - h, 5, h); else { P.marco(x, 60 - h, 5, h); } }); P.rect(i * 6, 62, 5, 2);
      } else if (est.mode === 'coach') {
        pone(16, 3); P.texto('coach', 128, 43, 1, 1);
        AREA_FILA.forEach((a, i) => { P.texto(Coach.NOMBRE_AREA[a], 0, 15 + i * 12); if (coach.area[a] === null) return P.rect(48, 18 + i * 12, 36, 1); P.marco(48, 15 + i * 12, 36, 7); P.rect(48, 15 + i * 12, Math.round(coach.area[a] * .36), 7); });
      } else if (est.mode === 'presets') {
        const q = elActivo(); P.limpiar(); P.texto('Mis presets', 0, 0); P.texto(`${presets.length}/${B.LUGARES}`, 128, 0, 1, 1); P.rect(0, 10, 128, 1);
        if (q) { P.texto(`Pad ${q.lugar + 1}${modificado() ? ', con cambios' : ''}`, 0, 14); P.parrafo(q.nombre, 0, 26, 128, 2, 10); } else P.parrafo(presets.length ? 'Toca un pad para cargarlo' : 'Todavía no guardas ninguno', 0, 20, 128, 3, 11);
        P.rect(0, 52, 128, 12); P.texto(shift ? 'Toca dónde guardar' : 'SHIFT + pad guarda', 64, 55, 1, .5, 0);
      } else if (est.mode === 'ritmo') {
        pone(16, total.length > 2 ? 2 : 3); P.texto('coach', 128, 40, 1, 1);
        est.drums.forEach((f, k) => [...f].forEach((v, i) => { const x = i * 5 + (i >> 2) * 2, y = 16 + k * 10; if (v === '1') P.rect(x, y, 4, 7); else P.rect(x + 1, y + 3, 2, 1); if (paso >= 0 && i === paso % 16) P.rect(x, y + 8, 4, 1); }));
        P.texto(GENEROS[est.genre].nombre, 0, 57);
      } else {
        const mel = est.mode === 'melodia', i = iF >= 0 ? iF : mel ? est.melSel : est.sel, d = est.steps[i], a = acorde(d), g = est.melody[i];
        P.texto(mel ? (g < 0 ? '-' : nota(g)) : a.romano, 0, 14, 3); pone(14, total.length > 2 ? 2 : 3); P.texto('coach', 128, 38, 1, 1);
        if (P.ancho(a.nombre, 2) < 92 && !mel) P.texto(a.nombre, 0, 36, 2); else P.texto(mel ? `${a.romano}  ${a.base}` : a.nombre, 0, 41);
        for (let k = 0; k < 16; k++) {
          const v = mel ? est.melody[k] : est.steps[k], x = k * 8, sel = k === (mel ? est.melSel : est.sel);
          if (v >= 0) { const h = mel ? 2 : v + 1; P.rect(x, 62 - (mel ? v + 2 : h), 7, h); } else P.rect(x + 3, 60, 1, 1);
          if (k === iF) P.rect(x, 63, 7, 1); else if (sel && iF < 0) P.rect(x, 63, 7, 1);
        }
      }
    }
    const c = lienzo.getContext('2d'), im = c.createImageData(128, 64); let j = 0;
    for (const v of P.fb) { im.data[j++] = v ? 232 : 4; im.data[j++] = v ? 244 : 6; im.data[j++] = v ? 255 : 10; im.data[j++] = 255; }
    chico.getContext('2d').putImageData(im, 0, 0); c.imageSmoothingEnabled = false; c.drawImage(chico, 0, 0, 512, 256);
    if (fire.lista) fire.oled(P.fb);
  }
  // La canción en la OLED: qué parte, en qué compás, su puntaje y el perfil de energía
  function oledCancion(P, A) {
    P.limpiar(); if (!hayCancion()) {
      P.texto('Canción', 0, 0); P.texto(est.bpm, 128, 0, 1, 1); P.rect(0, 10, 128, 1);
      if (can) P.parrafo(`${parte()} es tu loop. Toca abajo dónde va, o elige una forma`, 0, 16, 128, 3, 11); else P.parrafo('Tu loop todavía no es canción. Elige una forma en los pads 9 a 15', 0, 16, 128, 3, 11);
      P.rect(0, 52, 128, 12); P.texto('BROWSER la arma', 64, 55, 1, .5, 0); return;
    }
    const n = can.orden.length, va = A.u >= 0 && A.u < n, j = va ? A.u : cur, r = can.orden[j], s = x => K.reloj(x * K.UNIDAD * 240 / est.bpm);
    P.texto(va ? `${K.reloj(Math.floor((j + A.k / 64) * K.UNIDAD * 240 / est.bpm))} de ${s(n)}` : `Canción  ${s(n)}`, 0, 0); P.texto(est.bpm, 128, 0, 1, 1); P.rect(0, 10, 128, 1);
    P.texto(notaC.total, 128, 14, notaC.total > 99 ? 2 : 3, 1); P.ajustar(parte(r), 0, 14, 84, 2); P.texto(`Compás ${compas(j) + (va ? A.k >> 4 : 0)}`, 0, 32);
    can.orden.forEach((x, k) => {
      const a = Math.round(k * 128 / n), b = Math.round((k + 1) * 128 / n) - (can.orden[k + 1] === x ? 0 : 1), h = Math.max(2, Math.round((notaC.M.por[x] ? notaC.M.por[x].energia : 30) * .17)), y = 61 - h;
      if (k !== j) P.rect(a, y, Math.max(1, b - a), h); else { for (let q = a; q < b; q++) for (let w = y; w < 61; w++) if (q + w & 1) P.px(q, w); P.rect(a, 62, Math.max(2, b - a), 2); }
    });
  }
  const chico = document.createElement('canvas'); chico.width = 128; chico.height = 64; let lienzo;

  function pintarTeclas(A) {
    const e0 = A.e, C = e0.capas, i = A.abs >= 0 ? T.pasoFrase(e0, A.abs) : est.mode === 'melodia' ? est.melSel : est.sel, d = e0.steps[i], v = T.voces(e0)[i], g = e0.melody[i], E = T.deletrear(e0.key, e0.scale), oye = A.abs >= 0;
    const on = new Map(), nom = m => (E.find(x => x.pc === T.mod(m, 12)) || {}).nombre || '';
    const c = tema.grados[d], f = Temas.tintaPara(c);
    [...(!oye || C[1] ? [v.bajo] : []), ...(!oye || C[2] ? v.notas : [])].forEach(m => on.set(m, [c, f])); if (g >= 0 && (!oye || C[3])) on.set(T.notaMelodia(e0, g), [tema.acento, tema.tintaAcento]);
    for (const [m, e] of teclasDom) {
      const x = on.get(m), id = x ? x[0] + nom(m) : ''; if (e.dataset.id === id) continue; e.dataset.id = id;
      e.classList.toggle('on', !!x); if (x) { e.style.setProperty('--b', x[0]); e.style.setProperty('--f', x[1]); e.dataset.n = nom(m); }
    }
    const marcado = est.mode === 'melodia' ? g : d; gradosDom.forEach((e, k) => e.classList.toggle('suena', k === marcado && A.aqui));
    const va = A.abs >= 0 && A.aqui; $('frase').classList.toggle('suena', va); if (va) $('frase').style.setProperty('--i', i); $('cielo').style.setProperty('--x', A.u >= 0 && hayCancion() ? (A.u + A.k / 64) / can.orden.length : -1);
  }
  const teclasDom = new Map(); let gradosDom = [];

  const pulsa = (e, si) => e.setAttribute('aria-pressed', si);
  // Qué hace cada botón en este momento: con SHIFT, en la canción o en presets cambia
  const alterna = id => shift && id in CON_SHIFT && (id !== 'play' || hayCancion()) && !(id === 'browser' && est.mode === 'presets');
  function rotulo(id) {
    if (id === 'browser' && est.mode === 'presets') return ['Volver', 'Volver al modo anterior'];
    if (alterna(id)) return id === 'stop' && viendo() ? ['Vaciar', 'Quitar la canción y quedarte con tu loop'] : (viendo() && CON_SHIFT_CANCION[id]) || CON_SHIFT[id];
    return (!shift && viendo() && EN_CANCION[id]) || [NOMBRE[id][0], LARGO[id] || NOMBRE[id][0]];
  }
  function luces() {
    const M = est.mode, s = suena(), rit = M === 'ritmo', co = M === 'coach', filas = co ? AREA_FILA.map(a => Coach.NOMBRE_AREA[a]) : rit ? T.nombreFilas(est.genre) : capas(), mud = rit ? ui.mudasFila : est.capas.map(x => !x);
    const L = { step: M === 'armonia', note: M === 'melodia', drum: rit, perform: co || M === 'tension', shift, song: ui.cancion, play: s, rec, browser: M === 'presets' }, hay = viendo() ? sugerirCancion() : sug;
    for (const id in botDom) if (!/^solo/.test(id)) {
      const e = botDom[id], [a, b] = rotulo(id); e.classList.toggle('alterno', alterna(id)); if (e.dataset.r === a + b) continue; e.dataset.r = a + b;
      e.firstChild.textContent = a; e.setAttribute('aria-label', b); e.title = b === a ? '' : b;
    }
    for (const id in botDom) {
      if (!/^solo/.test(id)) { if (id in L) { botDom[id].classList.toggle('on', L[id]); pulsa(botDom[id], !!L[id]); } }
      if (fire.lista && id !== 'modo' && !/^solo/.test(id) && !marcas.b.includes(id)) fire.luz(id, alterna(id) ? 2 : id === 'browser' ? (hay || L.browser ? 2 : 0) : id === 'alt' ? (pasado.length ? 1 : 0) : id === 'stop' ? (s ? 2 : 1) : id in L ? (L[id] ? 2 : 1) : 1);
    }
    for (let f = 0; f < 4; f++) {
      const e = botDom['solo' + (f + 1)], m = !co && mud[f]; e.firstChild.textContent = filas[f]; e.classList.toggle('muda', m); e.setAttribute('aria-label', co ? `Aplicar sugerencia de ${filas[f]}` : `${filas[f]}: ${m ? 'en silencio' : 'suena'}`); pulsa(e, !m);
      if (fire.lista) { if (!marcas.b.includes('solo' + (f + 1))) fire.luz('solo' + (f + 1), m ? 0 : 1); fire.fila(f, m ? 3 : 4); }
    }
    if (fire.lista && !marcas.b.includes('modo')) fire.bancos({ macros: 1, mezcla: 2, toque: 4 }[ui.banco]);
  }

  let huella = '';
  function pintar() {
    const nuevoTema = calcularTema(), A = ahora(); guiar();
    pintarPads(A, nuevoTema); pintarOled(A); luces(); pintarTeclas(A); pasoPintado = llave(A);
    perDom.forEach((p, n) => { const v = valorPerilla(n), r = Math.round(v * 100); p.giro.style.setProperty('--v', v); p.nom.textContent = nombrePerilla(n); p.val.textContent = r; p.e.setAttribute('aria-valuenow', r); p.e.setAttribute('aria-label', nombrePerilla(n)); });
    [...bancoDom.children].forEach((e, i) => e.classList.toggle('on', BANCOS[i] === ui.banco));
    selDom.nom.textContent = PARAM[param]; selDom.val.textContent = [T.nombreTonica(est.key, est.scale), ESCALAS[est.scale].nombre.replace('Menor ', 'M. '), est.bpm, nombreTema(ui.tema)][param]; selDom.rueda.style.setProperty('--g', giro + 'deg');
    selDom.e.setAttribute('aria-valuetext', `${PARAM[param]}: ${selDom.val.textContent}`);
    $('deshacer').disabled = !pasado.length; $('rehacer').disabled = !futuro.length;

    const pa = elActivo(), h = JSON.stringify([foto(), can && can.rol, cur, est.mode, est.sel, est.melSel, ui, idTema, activo, presets.length, pa && pa.mod, suena(), shift]) + K.firma(can); if (h === huella) return; huella = h;
    $('activo').textContent = pa ? pa.nombre + (modificado() ? ', con cambios' : '') : '';
    // Coach: de la parte que estás viendo, o de la canción completa si estás en ella
    const V = viendo(), N = V ? notaC || K.analizar(est, { orden: [], secc: {} }) : coach, dl = V ? deltaC : delta, S = V ? sugerirCancion() : sug, vacia = V && !notaC;
    $('mira').hidden = !can; if (can) { relleno($('mira'), `<button type="button" data-v="parte" aria-pressed="${!V}"><span>${parte()} <b>${coach.total}</b></span></button><button type="button" data-v="cancion" aria-pressed="${V}"><span>Canción <b>${notaC ? notaC.total : '–'}</b></span></button>`); }
    $('total').hidden = vacia; $('total').textContent = N.total; $('veredicto').textContent = N.veredicto;
    $('delta').textContent = vacia ? 'Elige una forma para empezar' : dl === null ? 'Cada cambio mueve este número' : dl > 0 ? `+${dl} con tu último cambio` : dl < 0 ? `−${-dl} con tu último cambio` : 'Tu último cambio no lo movió';
    const medidas = Object.entries(N.sub).filter(([, v]) => v !== null), nombres = V ? K.MEDIDORES : Coach.NOMBRES, debil = [...medidas].sort((a, b) => a[1] - b[1])[0][0];
    $('medidores').innerHTML = vacia ? '' : medidas.map(([k, v]) => `<li class="${k === debil && v < 90 ? 'debil' : ''} ${k === 'melodia' || k === 'color' || k === 'forma' ? 'corte' : ''}"><span>${nombres[k]}</span><div class="riel"><i style="--w:${v}%"></i></div><output>${v}</output></li>`).join('');
    $('sug-texto').textContent = S ? S.texto : 'Nada urgente.'; $('sug-porque').textContent = S ? S.porque : V ? 'La canción tiene forma, sube y descansa. Lo que sigue es gusto.' : 'La estructura está completa. Lo que sigue es gusto.';
    $('aplicar').hidden = !S; if (S) $('aplicar').textContent = S.forma ? `Armarla, empieza en ${S.nuevoTotal}` : `Aplicar, sube a ${S.nuevoTotal}`;
    $('consejos').innerHTML = N.consejos.map(c => `<li>${esc(c.texto)}</li>`).join('');
    pintarFrase(); pintarCancion();
    // Controles
    $('bpm').value = est.bpm; $('bpm-n').textContent = est.bpm; elegir('bars', est.bars);
    $('tono').textContent = T.nombreTono(est.key, est.scale); $('nota-tono').hidden = !can; if (can) $('nota-tono').textContent = `Tonalidad y escala mueven toda la canción. Con SHIFT, solo ${parte()}.`;
    [...$('octava').children].forEach(e => { const k = +e.dataset.v; pulsa(e, k === est.key); e.textContent = T.nombreTonica(k, est.scale); });
    elegir('escalas', est.scale); elegir('extensiones', est.ext); elegir('inversiones', est.inv);
    elegir('progresiones', String(T.expandir(est.prog)) === String(est.steps) ? est.prog : '');
    [...$('estante').children].forEach((e, i) => { const on = LG[i] === est.genre, t = Temas.completo(Temas.PRESETS[LG[i]]); pulsa(e, on); e.style.background = on ? 'var(--campo)' : t.campo; e.style.color = on ? 'var(--tinta)' : t.tinta; });
    const mel = est.mode === 'melodia';
    gradosDom.forEach((e, d) => {
      const a = acorde(d), c = tema.grados[d], en = mel && Coach.encuentro(est, est.melSel, d); e.style.setProperty('--b', c); e.style.setProperty('--f', Temas.tintaPara(c));
      e.innerHTML = mel ? `<b>${nota(d)}</b><strong>Grado ${d + 1}</strong><span></span><span>${en.dentro ? 'Nota del acorde' : en.choque ? `Choca con ${en.choque.contra}` : 'Nota de paso'}</span>`
        : `<b>${a.romano}</b><strong>${a.nombre}</strong><span>${a.notas.join(' ')}</span><span>${T.NOMBRE_FUNCION[a.funcion]}</span>`;
    });
    if (!$('panel-guia').hidden) pintarLecciones(); if (!$('panel-temas').hidden) pintarTemas(); if (!$('panel-presets').hidden) pintarPresets(); if (!$('panel-midi').hidden) { if (todaEnMidi()) { clearTimeout(tMidi); tMidi = setTimeout(pintarMidi, 140); } else pintarMidi(); }
  }
  let tMidi = 0, hFrase = '', hCancion = '';
  // La frase por dentro: solo se vuelve a dibujar si cambió lo que muestra
  function pintarFrase() {
    const i = est.mode === 'melodia' ? est.melSel : est.sel, h = JSON.stringify([est.genre, est.key, est.scale, est.ext, est.inv, est.bars, est.steps, est.melody, idTema, i, can && can.rol]); if (h === hFrase) return; hFrase = h;
    const F = Coach.frase(est, i), v = Figura.voces(est, F), E = $('frase');
    E.style.setProperty('--compases', est.bars); $('f-titulo').textContent = can ? `${parte()} por dentro` : 'La frase por dentro';
    relleno($('f-acordes'), Figura.acordes(est, tema)); $('f-tension').innerHTML = Figura.tension(est, tema, F); $('f-voces').innerHTML = v.manos; $('f-voces').style.setProperty('--filas', v.filas); $('f-bajo').innerHTML = v.bajo; $('f-melodia').innerHTML = Figura.melodia(est, tema, F);
    $('t-tension').textContent = F.tension; $('t-voces').textContent = F.voces; $('t-melodia').textContent = F.motivo;
  }
  // La canción de lado a lado, sus partes, sus capas y sus formas
  function pintarCancion() {
    const h = JSON.stringify([can && can.rol, cur, ui.cancion, idTema, est.genre, est.bpm, est.macros, est.capas, suena()]) + K.firma(can); if (h === hCancion) return; hCancion = h;
    const hay = hayCancion(), n = hay ? can.orden.length : 0, f = hay ? K.formaDe(est.genre, can.orden) : null;
    $('c-dura').textContent = hay ? `${dura()}, ${n * K.UNIDAD} compases` : ''; $('c-vacia').hidden = hay; $('c-hay').hidden = !hay; $('c-suena').hidden = !hay;
    relleno($('c-formas'), LF.map(k => `<button type="button" data-v="${k}" aria-pressed="${k === f}"${!hay && k === K.TIPICA[est.genre] ? ' class="comun"' : ''} title="${K.FORMAS[k].nota}"><span>${K.FORMAS[k].nombre}</span></button>`).join(''));
    $('c-vacia').textContent = `Tu loop ya puede ser una canción. Elige una forma y la app arma las partes que faltan a partir de lo que tienes. En ${GENEROS[est.genre].nombre} la más común es ${K.FORMAS[K.TIPICA[est.genre]].nombre}.`;
    if (!hay) return;
    relleno($('c-suena'), [['si', 'Toda la canción'], ['no', `Solo ${parte()}`]].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${(v === 'si') === ui.cancion}"><span>${t}</span></button>`).join(''));
    const C = $('cielo'); C.style.setProperty('--n', n); C.style.minWidth = n * 25 + 'px'; relleno(C, Figura.cielo(est, can, colorParte, cur));
    relleno($('c-partes'), K.ROLES.map(r => { const x = !!can.secc[r]; return `<button type="button" data-parte="${r}" aria-pressed="${r === can.rol}" class="${x ? '' : 'falta'}" style="--c:${colorParte[r]};--f:${Temas.tintaPara(colorParte[r])}" title="${x ? 'Ver esta parte' : 'Armarla a partir de tu loop'}"><span>${x ? '' : '+ '}${parte(r)}</span></button>`; }).join(''));
    const g = bloqueDe(cur), enSuLugar = g && g.rol === can.rol;
    $('c-nombre').textContent = parte(); $('c-largo').textContent = enSuLugar ? `Compases ${compas(g.ini)} a ${compas(g.ini + g.n) - 1}` : 'No está en la línea de tiempo';
    relleno($('c-capas'), capas().map((t, i) => `<button type="button" data-v="${i}" aria-pressed="${est.capas[i]}"><span>${t}</span></button>`).join(''));
    $('c-mas').textContent = enSuLugar ? '4 compases más' : `Ponerla después de ${parte(can.orden[cur])}`; $('c-mas').disabled = n >= K.MAX; $('c-menos').disabled = !enSuLugar; $('c-desde').disabled = !enSuLugar; $('c-rehacer').disabled = can.rol === K.principal(est.genre); pulsa($('c-rellenos'), can.rellenos); $('c-rellenos').firstChild.textContent = rellenos()[2];
  }
  function relleno(e, html) {
    const f = e.contains(document.activeElement) ? { ...document.activeElement.dataset } : null; e.innerHTML = html; if (!f) return;
    for (const k in f) { const x = [...e.querySelectorAll(`[data-${k}]`)].find(y => y.dataset[k] === f[k]); if (x) x.focus({ preventScroll: true }); }
  }
  function elegir(id, v) { for (const e of $(id).children) pulsa(e, e.dataset.v === String(v)); }

  /* ── Construcción de la pantalla ────────────────────────── */
  const crear = (tag, cls = '', html = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
  const NOMBRE = { step: ['Armonía', 'STEP'], note: ['Melodía', 'NOTE'], drum: ['Ritmo', 'DRUM'], perform: ['Coach', 'PERFORM'], shift: ['Shift', 'SHIFT'], alt: ['Deshacer', 'ALT'], song: ['Canción', 'PATT/SONG'], play: ['Tocar', 'PLAY'], stop: ['Parar', 'STOP'], rec: ['Grabar', 'REC'],
    modo: ['Perillas', 'MODE'], arriba: ['Más', 'PATT ▲'], abajo: ['Menos', 'PATT ▼'], browser: ['Sugerencia', 'BROWSER'], izq: ['Paso', 'GRID ◄'], der: ['Paso', 'GRID ►'] };
  const LARGO = { song: 'Canción: partes y línea de tiempo', arriba: 'Frase más larga', abajo: 'Frase más corta', browser: 'Aplicar la sugerencia del coach', izq: 'Paso anterior', der: 'Paso siguiente', modo: 'Perillas: macros, mezcla o toque' };
  const CON_SHIFT = { browser: ['Presets', 'Mis presets'], alt: ['Rehacer', 'Rehacer'], stop: ['Vaciar', 'Vaciar el modo en el que estás'], rec: ['MIDI', 'Descargar MIDI'], song: ['Metrón.', 'Metrónomo'], perform: ['Tensión', 'Ver la tensión de la frase'],
    play: ['Desde aquí', 'Tocar la canción desde el cursor'], arriba: ['8va +', 'Subir la melodía una octava'], abajo: ['8va −', 'Bajar la melodía una octava'], izq: ['Parte', 'Parte anterior'], der: ['Parte', 'Parte siguiente'] };
  // Lo que cambia dentro de la vista Canción
  const EN_CANCION = { arriba: ['Más', 'Alargar esta parte 4 compases'], abajo: ['Menos', 'Acortar esta parte 4 compases'], izq: ['Pad', 'Pad anterior de la canción'], der: ['Pad', 'Pad siguiente de la canción'] };
  const CON_SHIFT_CANCION = { izq: ['Parte', 'Bloque anterior'], der: ['Parte', 'Bloque siguiente'] };
  let bancoDom, selDom, pegado = false;
  // En pantalla, SHIFT vale para el siguiente toque; si hay que confirmar un reemplazo, espera
  function soltarShift() { if (pegado && !(confirma.i >= 0 && performance.now() < confirma.hasta)) { pegado = false; boton('shift', false); } }
  function hacerBoton(id) {
    const [a, b] = NOMBRE[id] || ['', 'SOLO ' + id.slice(-1)], e = crear('button', 't ' + ({ rec: 'graba', play: 'toca' }[id] || '') + (/^solo/.test(id) ? 'solo' : ''));
    e.append(crear('span', '', a), crear('small', '', b)); e.type = 'button'; if (LARGO[id]) { e.title = LARGO[id]; e.setAttribute('aria-label', LARGO[id]); }
    e.onclick = id === 'shift' ? () => { pegado = !shift; boton('shift', !shift); } : () => { boton(id, true); soltarShift(); };
    return botDom[id] = e;
  }
  // Arrastrar en vertical, rueda del ratón o flechas
  function girable(e, fn, paso, alClic) {
    let y = 0, quieto = true, resto = 0;
    e.tabIndex = 0;
    e.addEventListener('pointerdown', v => { y = v.clientY; quieto = true; resto = 0; e.setPointerCapture(v.pointerId); });
    e.addEventListener('pointermove', v => { if (!e.hasPointerCapture(v.pointerId)) return; resto += (y - v.clientY) * paso.arrastre; y = v.clientY; const d = paso.entero ? Math.trunc(resto) : resto; if (d) { quieto = false; resto -= d; fn(d); } });
    e.addEventListener('pointerup', () => { if (quieto && alClic) alClic(); else if (!quieto) soltarShift(); });
    e.addEventListener('wheel', v => { v.preventDefault(); fn(-Math.sign(v.deltaY) * paso.rueda); }, { passive: false });
    e.addEventListener('keydown', v => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[v.key]; if (d) { v.preventDefault(); v.stopPropagation(); fn(d * paso.rueda); } else if (alClic && (v.key === 'Enter' || v.key === ' ')) { v.preventDefault(); v.stopPropagation(); alClic(); } });
  }
  function construir() {
    const F = $('fire'), alto = crear('div', 'alto'), per = crear('div', 'grupo perillas'), vis = crear('div', 'grupo visor');
    const banco = crear('div', 'banco'); bancoDom = crear('ul', '', '<li>Macros</li><li>Mezcla</li><li>Toque</li>'); banco.append(hacerBoton('modo'), bancoDom); per.append(banco);
    for (let n = 0; n < 4; n++) {
      const e = crear('div', 'perilla'), g = crear('div', 'giro', '<i></i>'), nom = crear('div', 'nom'), val = crear('output'); e.append(g, nom, val); e.setAttribute('role', 'slider'); e.setAttribute('aria-valuemin', 0); e.setAttribute('aria-valuemax', 100);
      girable(e, d => perilla(n, d), { arrastre: .006, rueda: .04 }, () => { verPerilla(n); }); perDom.push({ e, giro: g, nom, val }); per.append(e);
    }
    const ap = crear('div', 'apila'), dos = crear('div'); dos.append(hacerBoton('abajo'), hacerBoton('arriba')); ap.append(hacerBoton('browser'), dos);
    lienzo = crear('canvas'); lienzo.id = 'oled'; lienzo.width = 512; lienzo.height = 256; lienzo.setAttribute('role', 'img'); lienzo.setAttribute('aria-label', 'Pantalla OLED de la Fire');
    const se = crear('div', 'select'), ru = crear('div', 'rueda'), sn = crear('div'), sv = crear('strong'); se.append(ru, sn, sv); se.setAttribute('role', 'spinbutton'); se.setAttribute('aria-label', 'SELECT'); se.title = 'Gira para cambiar, haz clic para pasar a otro parámetro';
    girable(se, girarSelect, { arrastre: .12, rueda: 1, entero: true }, () => boton('select', true)); selDom = { e: se, rueda: ru, nom: sn, val: sv };
    const gr = crear('div', 'apila'); gr.append(hacerBoton('izq'), hacerBoton('der')); vis.append(ap, lienzo, se, gr); alto.append(per, vis);

    const rej = crear('div', 'rejilla'); rej.append(crear('span')); for (let i = 0; i < 16; i++) rej.append(crear('span', 'n' + (i % 4 ? '' : ' b'), i + 1));
    let pinta = null;
    for (let f = 0; f < 4; f++) {
      rej.append(hacerBoton('solo' + (f + 1)));
      for (let c = 0; c < 16; c++) {
        const i = f * 16 + c, e = crear('button', 'pad'); e.type = 'button'; e.tabIndex = i ? -1 : 0;
        e.addEventListener('pointerdown', v => { if (v.pointerType === 'touch' || v.button) return; e.dataset.ya = 1; if (est.mode === 'ritmo') pinta = est.drums[f][c] === '1' ? '0' : '1'; pad(i, 100); soltarShift(); });
        e.addEventListener('pointerenter', v => { if (pinta !== null && v.buttons === 1 && est.mode === 'ritmo') golpe(f, c, pinta); });
        e.addEventListener('click', () => { if (e.dataset.ya) { delete e.dataset.ya; return; } pad(i, 100); soltarShift(); });
        e.addEventListener('focus', () => { padsDom.forEach(x => { x.tabIndex = -1; }); e.tabIndex = 0; });
        e.addEventListener('keydown', v => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 16, ArrowUp: -16 }[v.key]; if (!d) return; v.preventDefault(); v.stopPropagation(); const n = i + d; if (n >= 0 && n < 64 && (Math.abs(d) === 16 || n >> 4 === f)) padsDom[n].focus(); });
        padsDom.push(e); rej.append(e);
      }
    }
    addEventListener('pointerup', () => { pinta = null; }); addEventListener('pointercancel', () => { pinta = null; });
    const bajo = crear('div', 'bajo'); ['step', 'note', 'drum', 'perform', 'shift', 'alt', 'song', 'play', 'stop', 'rec'].forEach(b => bajo.append(hacerBoton(b)));
    F.append(alto, rej, bajo);

    // Estante, opciones y teclados
    LG.forEach((g, i) => { const e = crear('button', '', `<b>${GENEROS[g].nombre}</b><span>${GENEROS[g].bpm} BPM, ${T.nombreTono(GENEROS[g].key, GENEROS[g].scale).replace(' armónica', '')}</span>`); e.type = 'button'; e.onclick = () => pedirGenero(i, true); $('estante').append(e); });
    const chips = (id, l, fn) => l.forEach(([v, t]) => { const e = crear('button', '', `<span>${t}</span>`); e.type = 'button'; e.dataset.v = v; e.onclick = () => { fn(v); soltarShift(); pintar(); }; $(id).append(e); });
    chips('bars', [[1, '1 compás'], [2, '2 compases'], [4, '4 compases']], v => cambiar({ bars: v }));
    chips('escalas', LS.map(k => [k, ESCALAS[k].nombre]), v => { cambiar({ scale: v }); oir(); });
    chips('progresiones', LP.map(k => [k, `${PROGRESIONES[k].nombre} ${PROGRESIONES[k].grados.map(x => x + 1).join('–')}`]), v => cambiar({ prog: v, steps: T.expandir(v) }));
    chips('extensiones', LE.map(k => [k, EXTENSIONES[k].nombre]), v => { cambiar({ ext: v }); oir(); });
    chips('inversiones', INV.map((t, i) => [i, t]), v => { cambiar({ inv: v }); oir(); });
    const oir = () => { const m = audio(); if (m && !suena()) m.probarAcorde(est, est.steps[est.sel]); };
    [0, 2, 4, 5, 7, 9, 11, 1, 3, 6, 8, 10].forEach(k => {
      const e = crear('button', [1, 3, 6, 8, 10].includes(k) ? 'ne' : ''); e.type = 'button'; e.dataset.v = k; if (e.className) e.style.left = { 1: 1, 3: 2, 6: 4, 8: 5, 10: 6 }[k] / 7 * 100 + '%';
      e.onclick = () => { cambiar({ key: k }); soltarShift(); oir(); pintar(); }; $('octava').append(e);
    });
    for (let d = 0; d < 7; d++) { const e = crear('button'); e.type = 'button'; e.onclick = () => pulsarGrado(d); $('grados').append(e); } gradosDom = [...$('grados').children];
    const blancas = []; for (let m = 29; m <= 101; m++) if ([0, 2, 4, 5, 7, 9, 11].includes(m % 12)) blancas.push(m);
    for (let m = 29; m <= 101; m++) {
      const b = blancas.indexOf(m), e = crear('i', b < 0 ? 'ne' : ''); if (b < 0) { const k = blancas.indexOf(m - 1) + 1; e.style.left = k / blancas.length * 100 + '%'; e.style.width = 62 / blancas.length + '%'; }
      $('teclado').append(e); teclasDom.set(m, e);
    }
    $('ayuda').innerHTML = [
      ['Fila 1 de pads', 'Los 7 grados, el pad 8 para silencio (en Melodía) o ligar (en Armonía), y del 9 al 16 los géneros. SHIFT + grado escribe 4 pasos de una vez.'],
      ['Fila 2 de pads', 'Color del acorde (1 a 5), inversión (6 a 8) y progresión (9 a 16).'],
      ['Filas 3 y 4 de pads', 'Los 16 pasos de acordes y los 16 de melodía. Toca un paso para editarlo y el modo cambia solo.'],
      ['STEP, NOTE, DRUM', 'Modos Armonía, Melodía y Ritmo. En Ritmo las 4 filas son la batería; en Clásica pura son pedal, acento, arpegio y pulso. En Acid la fila 4 marca los acentos de la línea, y dos notas pegadas en el mismo octavo se ligan con slide.'],
      ['PATTERN/SONG', 'Canción. La fila 1 trae las partes (1 a 8), las formas (9 a 15) y los rellenos (16); en Clásica pura, un respiro al cerrar cada parte. Las otras tres filas son la línea de tiempo: cada pad son 4 compases. Elige una parte arriba y pinta abajo dónde va; tócala otra vez para quitarla. Vuelve a presionarlo para repetir solo la parte que estás viendo.'],
      ['SHIFT + pad en Canción', 'En la línea de tiempo, toca desde ahí. En una parte, la vuelve a armar a partir de tu loop.'],
      ['PERFORM', 'Los pads se vuelven medidores del coach. Toca una fila para aplicar su sugerencia.'],
      ['SHIFT + PERFORM', 'Tensión: una columna por paso, más alta mientras más pide resolver. Toca una para oír su acorde.'],
      ['BROWSER', 'Aplica la sugerencia del coach, de la parte o de la canción completa. Está encendido cuando hay una.'],
      ['SHIFT + BROWSER', 'Mis presets: cada pad es un lugar. Un toque carga, y SHIFT + pad guarda ahí lo que estás tocando, con todo y canción. Si ese pad ya tiene otro, repite el toque para reemplazarlo. BROWSER te regresa al modo en el que estabas.'],
      ['SELECT', 'Gira para cambiar la tonalidad. Presiónalo para pasar a escala, tempo o tema.'],
      ['PATTERN ▲ ▼', 'Alarga o acorta la frase: 1, 2 o 4 compases. En Canción, alarga o acorta la parte donde está el cursor. Con SHIFT, sube o baja la melodía una octava.'],
      ['GRID ◄ ►', 'Mueve el paso que estás editando, o el cursor de la canción. Con SHIFT, pasa a otra parte.'],
      ['Perillas y MODE', 'Las 4 macros del género. MODE las cambia a mezcla (batería, bajo, acordes, melodía) y a toque (swing, humano, acento, largo).'],
      ['SHIFT + perilla o SELECT', 'Con una canción armada, las macros, la tonalidad y la escala mueven todas las partes. Con SHIFT, solo la que estás viendo.'],
      ['SOLO 1 a 4', 'Encienden o apagan una capa de esa parte, o una fila de batería en modo Ritmo.'],
      ['ALT', 'Deshacer. Con SHIFT, rehacer.'],
      ['PLAY, STOP, REC', 'Tocar, parar y grabar. Con REC encendido y sonando, lo que tocas se escribe en el paso que está pasando. SHIFT + PLAY toca la canción desde el cursor. SHIFT + STOP vacía el modo en el que estás; en Canción, la quita y te deja tu loop.'],
      ['SHIFT + PATTERN/SONG', 'Metrónomo.'],
      ['SHIFT + REC', 'Descarga el MIDI, con las opciones del panel MIDI. Si lo haces varias veces seguidas, Chrome te pregunta una vez si permites varias descargas.'],
    ].map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');

    $('bpm').oninput = e => { cambiar({ bpm: +e.target.value }, { junta: 'bpm' }); pintar(); };
    $('deshacer').onclick = deshacer; $('rehacer').onclick = rehacer; $('cero').onclick = () => { audio(); desdeCero('', true); }; $('aplicar').onclick = () => { audio(); aplicarSugerencia(); };
    eventosCancion();
    addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
    addEventListener('keydown', teclas); addEventListener('keyup', e => { if (e.key === 'Shift' && shift) boton('shift', false); });
  }
  function eventosCancion() {
    const de = (id, sel, fn) => { $(id).onclick = e => { const b = e.target.closest(sel); if (b) { audio(); fn(b.dataset); } }; };
    de('mira', '[data-v]', d => (d.v === 'cancion') === viendo() ? 0 : d.v === 'cancion' ? modo('cancion') : modo(modoEdita));
    de('f-acordes', '[data-ini]', d => { est.sel = +d.ini; if (est.mode === 'melodia') est.mode = modoPrevio = modoEdita = 'armonia'; const m = audio(), a = acorde(est.steps[est.sel]); if (m && !suena()) m.probarAcorde(est, a.d); avisar(`${a.romano}  ${T.NOMBRE_FUNCION[a.funcion]}`, a.nombre); guardar(); pintar(); });
    de('c-formas', '[data-v]', d => armarForma(d.v)); de('c-suena', '[data-v]', d => { ponerEnCancion(d.v === 'si'); pintar(); }); de('c-capas', '[data-v]', d => { capa(+d.v); pintar(); });
    de('cielo', '[data-i]', d => { const j = +d.i; if (shift) { tocarDesde(j); return soltarShift(); } cur = j; elegirParte(can.orden[j]); oirParte(); avisar(`Compás ${compas(j)}`, parte()); pintar(); });
    de('c-partes', '[data-parte]', d => { padParte(d.parte); soltarShift(); });
    $('c-mas').onclick = () => { audio(); if (can.orden[cur] === can.rol) return alargar(1); const g = bloqueDe(cur), i = g.ini + g.n, o = can.orden.slice(); o.splice(i, 0, can.rol); cur = i; conCancion({ ...can, orden: o }, { mueve: [i, 1] }); avisar(`Compás ${compas(i)}`, parte()); pintar(); }; $('c-menos').onclick = () => { audio(); alargar(-1); };
    $('c-desde').onclick = () => tocarDesde(bloqueDe(cur).ini);
    $('c-rehacer').onclick = () => { audio(); holgura(); conCancion(K.crear(est, can, can.rol), { solo: false }); avisar('Rehecha', parte(), null, 1800); pintar(); };
    $('c-rellenos').onclick = ponerRellenos; $('c-quitar').onclick = vaciarCancion;
  }
  function teclas(e) {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault(); if (e.repeat) return; const ab = !$('panel-presets').hidden, n = ab ? $('nombre-preset').value : '';
      if (elActivo()) guardarCambios(n); else guardarNuevo(n); if (ab) pintarPresets(true); return;
    }
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.type !== 'range') return;
    if (e.key === 'Shift') return e.repeat ? undefined : boton('shift', true);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? rehacer() : deshacer(); }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const n = /^(?:Digit|Numpad)([0-7])$/.exec(e.code);
    if (e.code === 'Space' && !/^(BUTTON|SUMMARY)$/.test(e.target.tagName)) { e.preventDefault(); if (!e.repeat) boton('play', true); }
    else if (n && !e.repeat) { +n[1] ? pulsarGrado(+n[1] - 1) : silencio(); }
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.type !== 'range') { e.preventDefault(); mover(e.key === 'ArrowLeft' ? -1 : 1); }
    else if (e.key.toLowerCase() === 'c' && !e.repeat) botonCancion();
  }

  /* ── Temas: galería y editor ────────────────────────────── */
  function pintarTemas() {
    const li = (id, t, quita) => `<li><button type="button" data-tema="${esc(id)}" aria-pressed="${!borrador && ui.tema === id}"${t.nota ? ` title="${esc(t.nota)}"` : ''} style="background:${t.campo};color:${t.tinta}"><span>${esc(t.nombre)}</span><span class="muestra" style="background:${t.casco}">${t.grados.map(c => `<i style="background:${c}"></i>`).join('')}</span></button>${quita ? `<button type="button" class="quita" data-quita="${esc(id)}" aria-label="Borrar ${esc(t.nombre)}" style="color:${t.tinta}">×</button>` : ''}</li>`;
    relleno($('temas'), li('auto', { ...Temas.completo(Temas.PRESETS[est.genre]), nombre: 'Del género' }) + Object.entries(Temas.PRESETS).map(([k, t]) => li(k, { ...Temas.completo(t), nota: t.nota })).join('') + propios.map(t => li(t.id, Temas.completo(t), true)).join(''));
  }
  function abrirEditor() {
    const t = Temas.completo(borrador || tema); borrador = Temas.sanear({ ...t, nombre: '' }); borrador.nombre = 'Sin nombre';
    const c = (k, n, v) => `<label class="c"><input type="color" id="c-${k}" data-c="${k}" value="${v}">${n}</label>`, rom = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'], filas = T.nombreFilas(est.genre);
    $('colores').innerHTML = `<fieldset><legend>Base</legend>${c('campo', 'Fondo', t.campo)}${c('casco', 'Fire', t.casco)}${c('acento', 'Acento', t.acento)}</fieldset>
      <fieldset><legend>Pads por grado</legend>${t.grados.map((v, i) => c('g' + i, rom[i], v)).join('')}</fieldset><fieldset><legend>Pads de ritmo</legend>${t.bateria.map((v, i) => c('b' + i, esc(filas[i]), v)).join('')}</fieldset>`;
    $('editor').hidden = false; pintar();
  }
  function temaAlAzar() {
    const hsl = (h, s, l) => { const f = n => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return Temas.hex([f(0), f(8), f(4)].map(x => x * 255)); };
    const h = Math.random() * 360, r = (a, b) => a + Math.random() * (b - a), ini = Math.random() * 51, orden = [0, 3, 5, 1, 4, 6, 2];
    borrador = Temas.sanear({ nombre: 'Sin nombre', campo: hsl(h, r(.6, .95), r(.3, .62)), casco: hsl((h + r(-30, 30) + 360) % 360, r(.3, .6), r(.07, .11)), acento: hsl((h + r(140, 220)) % 360, .85, .6),
      grados: orden.map(k => hsl((ini + k * 51.4) % 360, r(.75, .95), r(.55, .66))), bateria: [0, 2, 4, 5].map(k => hsl((ini + k * 51.4) % 360, .85, .62)) });
    for (const e of $('colores').querySelectorAll('input')) { const k = e.dataset.c; e.value = /^g/.test(k) ? borrador.grados[+k[1]] : /^b/.test(k) ? borrador.bateria[+k[1]] : borrador[k]; }
    pintar();
  }
  // Un panel abierto a la vez
  const PANELES = { guia: pintarLecciones, temas: pintarTemas, presets: pintarPresets, midi: pintarMidi };
  function abrirPanel(cual) {
    for (const k in PANELES) { const p = $('panel-' + k), abre = k === cual && p.hidden; p.hidden = !abre; $('ver-' + k).setAttribute('aria-expanded', abre); if (abre) PANELES[k](true); }
    if ($('panel-temas').hidden && borrador) { borrador = null; $('editor').hidden = true; } pintar();
  }
  function eventosTemas() {
    for (const k in PANELES) $('ver-' + k).onclick = () => abrirPanel(k);
    $('temas').onclick = e => {
      const b = e.target.closest('[data-tema]'), q = e.target.closest('[data-quita]');
      if (q) { quitarPropio(q.dataset.quita); pintarTemas(); pintar(); } else if (b) { ponerTema(b.dataset.tema); pintarTemas(); }
    };
    $('crear-tema').onclick = () => { abrirEditor(); $('nombre-tema').value = ''; $('nombre-tema').focus({ preventScroll: true }); };
    $('colores').oninput = e => { const k = e.target.dataset.c; if (!k) return; if (/^g\d/.test(k)) borrador.grados[+k[1]] = e.target.value; else if (/^b\d/.test(k)) borrador.bateria[+k[1]] = e.target.value; else borrador[k] = e.target.value; pintar(); };
    $('azar-tema').onclick = temaAlAzar;
    $('cancelar-tema').onclick = () => { borrador = null; $('editor').hidden = true; pintar(); pintarTemas(); };
    $('editor').onsubmit = e => { e.preventDefault(); const t = Temas.sanear({ ...borrador, nombre: $('nombre-tema').value.trim() || `Mi tema ${propios.length + 1}` }), id = B.nuevoId('p'), nuevo = { ...t, id, mod: Date.now() }; ponerPropio(nuevo); ponerTema(id); pintarTemas(); };
  }

  /* ── Paneles: presets propios y MIDI ────────────────────── */
  function pintarPresets(alAbrir) {
    const pa = elActivo(), i = $('nombre-preset'); if (alAbrir === true || document.activeElement !== i && i.dataset.de !== String(activo)) { i.value = pa ? pa.nombre : ''; i.dataset.de = String(activo); }
    i.placeholder = B.nombreAuto(foto(), presets); $('actualizar').hidden = !pa; $('guardar-preset').textContent = pa ? 'Guardar como nuevo' : 'Guardar preset'; $('exportar').disabled = !presets.length && !propios.length;
    relleno($('presets'), presets.map(p => {
      const t = B.temaDe(p), m = p.musica, k = p.cancion && p.cancion.orden.length ? p.cancion : null, tira = l => l.map(g => `<i${g < 0 ? '' : ` style="background:${t.grados[g]}"`}></i>`).join('');
      return `<li><button type="button" data-preset="${esc(p.id)}" aria-pressed="${p.id === activo}" style="background:${t.campo};color:${t.tinta}"><b>${esc(p.nombre)}</b><span>${GENEROS[m.genre].nombre}, ${T.nombreTono(m.key, m.scale)}, ${m.bpm} BPM</span><span>Fila ${(p.lugar >> 4) + 1}, pad ${p.lugar % 16 + 1}${k ? `. Canción de ${K.reloj(K.segundos(m, k))}` : ''}</span>${k ? `<span class="tiras cielito" style="background:${t.casco};grid-template-columns:repeat(${k.orden.length},1fr)">${Figura.mini(m, k, Temas.partes(t))}</span>` : `<span class="tiras" style="background:${t.casco}">${tira(m.steps)}${tira(m.melody)}</span>`}</button><button type="button" class="quita" data-borra="${esc(p.id)}" aria-label="Borrar ${esc(p.nombre)}" style="color:${t.tinta}">×</button></li>`;
    }).join('') || '<li class="vacio">Aquí van a aparecer tus presets. Ponle nombre al que estás tocando y guárdalo.</li>');
  }
  function notaPresets() {
    $('nota-presets').textContent = cuenta.lista ? 'Se guardan en tu cuenta y te siguen a donde abras esta página. El archivo que usas con la Fire los guarda aparte: pásalos con Exportar todos e Importar.'
      : 'Se guardan en este navegador. Con Exportar todos te llevas una copia, y con Importar la pasas a otra computadora o a la página de Akai Fire Composer en Claude.';
  }
  function pintarMidi() {
    const op = opcionesMidi(), todo = !!op.plan, e = todo ? op.plan[0].e : est, { pistas, fin } = Midi.pistas(e, op), c = est.bars; for (const k of ['acordes', 'bateria', 'tiempo', 'que']) elegir('midi-' + k, ui.midi[k]);
    $('con-bateria').hidden = est.genre === 'clasica'; $('con-que').hidden = !hayCancion(); if (hayCancion()) $('midi-que').lastChild.firstChild.textContent = `Solo ${parte()}`;
    const color = p => (/^Bajo/.test(p.nombre) ? tema.grados[2] : /^Acordes/.test(p.nombre) ? tema.grados[0] : /^(Melod|Línea)/.test(p.nombre) ? tema.grados[3] : tema.bateria[2]);
    $('midi-pistas').innerHTML = pistas.map(p => {
      let alto = 0, bajo = 127; for (const x of p.notas) { if (x.n > alto) alto = x.n; if (x.n < bajo) bajo = x.n; } const k = Math.max(6, alto - bajo + 1), y0 = (k - (alto - bajo + 1)) / 2;
      return `<li><span>${esc(p.nombre)}</span><svg viewBox="0 0 ${fin} ${k}" preserveAspectRatio="none" aria-hidden="true" fill="${color(p)}"><path d="${p.notas.map(x => { const w = Math.max(fin / (todo ? 900 : 160), x.b - x.a - fin / (todo ? 4000 : 400)).toFixed(0); return `M${x.a} ${+(alto - x.n + y0).toFixed(1)}h${w}v.86h-${w}z`; }).join('')}"/></svg><output>${p.notas.length} ${p.notas.length === 1 ? 'nota' : 'notas'}</output></li>`;
    }).join('') || '<li class="vacio">Todas las pistas están vacías o en silencio.</li>';
    $('midi-resumen').textContent = `${todo ? `${can.orden.length * K.UNIDAD} compases, ${dura()}` : c === 1 ? '1 compás' : c + ' compases'} a ${est.bpm} BPM, ${T.nombreTono(e.key, e.scale)}. ${todo ? 'Cada parte lleva su marcador con nombre, y al final va el acorde de cierre.' : 'Las capas apagadas no se exportan.'}`;
    $('bajar-midi').disabled = !pistas.length; $('bajar-midi').textContent = publicada ? 'Descargar MIDI en ZIP' : 'Descargar MIDI';
  }
  function eventosPresets() {
    const nombre = () => $('nombre-preset').value;
    $('form-preset').onsubmit = e => { e.preventDefault(); guardarNuevo(nombre()); pintarPresets(true); }; $('actualizar').onclick = () => { guardarCambios(nombre()); pintarPresets(true); };
    $('presets').onclick = e => { const b = e.target.closest('[data-preset]'), q = e.target.closest('[data-borra]'); if (q) borrarPreset(q.dataset.borra); else if (b) { const p = presets.find(x => x.id === b.dataset.preset); if (p) cargarPreset(p); } };
    $('exportar').onclick = exportarPresets; $('importar').onclick = () => $('archivo').click(); $('archivo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importarPresets(f); };
    addEventListener('dragover', e => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); });
    addEventListener('drop', e => { const f = e.dataTransfer?.files[0]; if (!f) return; e.preventDefault(); if (/\.json$/i.test(f.name)) importarPresets(f); else decir('Aquí se sueltan copias de presets, que son archivos .json.'); });
    for (const [id, k, l] of [['midi-acordes', 'acordes', [['suena', 'Como suenan aquí'], ['sostenidos', 'Sostenidos']]], ['midi-bateria', 'bateria', [['fpc', 'Una pista, para FPC'], ['canales', 'Un canal por golpe']]], ['midi-tiempo', 'tiempo', [['suena', 'Con swing y humano'], ['rejilla', 'A la rejilla']]], ['midi-que', 'que', [['cancion', 'Toda la canción'], ['parte', 'Solo esta parte']]]])
      l.forEach(([v, t]) => { const e = crear('button', '', `<span>${t}</span>`); e.type = 'button'; e.dataset.v = v; e.onclick = () => { ui.midi[k] = v; guardar(); pintar(); }; $(id).append(e); });
    $('bajar-midi').onclick = bajarMidi; $('midi-zip').hidden = !publicada; notaPresets();
    if (publicada) { window.claude.use('downloads').then(d => { descargas = d; }).catch(() => {}); cuenta.abrir().then(notaPresets).catch(() => {}); }
  }

  /* ── Guía: lecciones que se hacen tocando ───────────────── */
  const NADA = { pads: [], b: [], k: [], sel: false, el: null, o: '', van: 0 };
  let marcas = NADA, gAntes = null, gDesde = 0, gHecho = 0, gTarde = false, serie = 0, tToque = 0, deFire = false, hGuia = '', hLecciones = '';
  const leccion = () => (guia.lec ? Guia.leccion(guia.lec) : null), pasosDe = l => Guia.pasos(l, publicada), pasoActual = () => (guia.activa && pasosDe(leccion())[guia.paso]) || null, proxima = () => Guia.LECCIONES[Guia.IDS.indexOf(guia.lec) + 1] || null;
  // Cómo está la app, en lo que a la guía le importa
  const contexto = () => ({ ...foto(), color: LE.indexOf(est.ext), tema: ui.tema, delAcorde: [0, 1, 2, 3, 4, 5, 6].filter(d => Coach.encuentro(est, est.melSel, d).dentro), modo: est.mode, sel: est.sel, banco: ui.banco, param, suena: suena(), tocaCancion: suena() && !!motor.plan, rec, shift, cancion: ui.cancion, orden: can ? can.orden : [], partes: can ? K.ROLES.flatMap((r, i) => (can.secc[r] ? [i] : [])) : [], parte: can ? K.ROLES.indexOf(can.rol) : -1,
    total: coach.total, sug: !!sug, tension: coach.ten.pasos, libre: B.libre(presets), conectada: fire.lista, panel: Object.keys(PANELES).find(k => !$('panel-' + k).hidden) || '', s: { ...sucesos } });
  // Pads, botones y perillas avisan aquí, vengan de la pantalla o de la Fire
  function tocaste(t, id, fn) {
    if (!guia.activa) return fn();
    if (gHecho && !((pasoActual() || {}).juega || []).includes(id)) entrar(guia.paso + 1);      // ya vas en lo siguiente: no te hace esperar
    const ev = { n: ++serie, t, id, shift, fisico: deFire }; tToque = performance.now(); fn(); guiar(ev); pintarOled();
  }
  // Después de cada toque y de cada cambio: ¿ya se hizo lo que pide el paso?
  function guiar(ev) {
    if (!guia.activa || !gAntes) return; const p = pasoActual(), c = contexto(), e = ev && ev.n > gDesde ? ev : null;
    if (p && p.h && !gHecho && (e || !gTarde) && p.h(c, gAntes, e)) gHecho = tToque = performance.now();
    senalar(c);
  }
  // Qué se enciende: lo del paso o, si la app está en otro lado, cómo llegar
  function senalar(c = contexto()) {
    const p = gHecho ? null : pasoActual(), falta = p && p.llega && p.llega(c), x = falta || (p && p.m ? p.m(c, gAntes) : {}), antes = marcas.el, b = (x.b || []).filter(id => !(id === 'shift' && c.shift));
    const m = { pads: x.pads || [], b, k: x.k || [], sel: !!x.sel, el: x.el || null, o: x.o || '', van: p && p.van ? c.s[p.van[0]] - gAntes.s[p.van[0]] : 0 }, cambio = JSON.stringify(m) !== JSON.stringify(marcas); marcas = m;
    for (const id in botDom) botDom[id].classList.toggle('guia', b.includes(id)); perDom.forEach((q, n) => q.e.classList.toggle('guia', marcas.k.includes(n))); selDom.e.classList.toggle('guia', marcas.sel);
    if (antes !== marcas.el) for (const [q, si] of [[antes, false], [marcas.el, true]]) if (q) document.querySelector(q).classList.toggle('guia', si);
    if (cambio) { luces(); pintarPads(ahora()); aLaVista(); } pintarGuia();
  }
  // En pantallas angostas la Fire se desliza de lado: trae a la vista lo que sigue
  function aLaVista() {
    const F = $('fire'), caja = F.parentElement, e = padsDom[marcas.pads[0]] || botDom[marcas.b[0]] || (marcas.k.length ? perDom[marcas.k[0]].e : marcas.sel ? selDom.e : null); if (!e || caja.scrollWidth <= caja.clientWidth + 1) return;
    const a = e.getBoundingClientRect(), b = caja.getBoundingClientRect(); if (a.left < b.left + 8 || a.right > b.right - 8) caja.scrollTo({ left: caja.scrollLeft + a.left - b.left - (b.width - a.width) / 2, behavior: 'smooth' });
  }
  // Entra a un paso. Lo que ya está hecho no se vuelve a pedir, salvo que regreses a propósito
  function entrar(n) {
    const atras = n < guia.paso, P = pasosDe(leccion()); guia.paso = lim(n, 0, P.length); gHecho = 0; gTarde = false; gDesde = serie; gAntes = contexto();
    for (let p; (p = pasoActual()) && p.h && p.h(gAntes, gAntes, null);) { if (atras) { gTarde = true; break; } guia.paso++; }
    if (guia.paso >= P.length && !guia.hechas.includes(guia.lec)) guia.hechas = [...guia.hechas, guia.lec];
    guardar(); senalar(); pintarOled(); if (!$('panel-guia').hidden) pintarLecciones();
  }
  const conListo = () => { const p = pasoActual(); return !p || (!!p.listo && !marcas.o); };
  const listo = () => (pasoActual() ? entrar(guia.paso + 1) : proxima() ? practicar(proxima().id) : cerrarGuia());
  // Practicar cambia tu loop, así que antes guarda aparte lo que tenías. Las lecciones de una frase dejan la canción a un lado
  function practicar(id, n = 0) {
    audio(); const f = firmaDe(foto(), can); if (!guia.activa && !(previo && previo.cierre === f)) previo = { musica: foto(), cancion: can, enCancion: ui.cancion, activo, tema: ui.tema, mezcla: ui.mezcla.slice(), mudas: ui.mudasFila.slice(), cierre: '' };
    guia = { ...guia, activa: false }; rec = false; ui.mudasFila = [false, false, false, false];
    if (can && ['loop', 'acordes', 'melodia', 'ritmo', 'coach'].includes(id)) { ui.cancion = false; if (viendo()) est.mode = modoPrevio = modoEdita; soloElLoop(); }
    if (!$('panel-guia').hidden) abrirPanel('guia'); guia = { ...guia, lec: id, activa: true, paso: 0 }; aviso = null; entrar(n); pintar(); $('guia').focus({ preventScroll: true }); const y = $('guia').getBoundingClientRect(); if (y.top < 0 || y.bottom > innerHeight) $('guia').scrollIntoView({ block: 'nearest' });
  }
  const mioCambio = () => !!previo && firmaDe(previo.musica, previo.cancion) !== firmaDe(foto(), can);
  function cerrarGuia() {
    guia = { ...guia, activa: false }; gHecho = 0; gAntes = null; if (previo) previo.cierre = firmaDe(foto(), can); aviso = null; senalar(); guardar(); pintar();
    if (mioCambio()) decir('Cerraste la guía. Puedes seguir con lo que hiciste aquí o regresar a lo que tenías antes.', { boton: 'Regresar a lo que tenía', fn: recuperarMio });
  }
  function recuperarMio() {
    if (!previo) return; const x = JSON.parse(JSON.stringify(previo)), con = lleva(true); if (guia.activa) cerrarGuia(); previo = null; $('aviso').hidden = true; if (suena()) motor.parar();
    ui.tema = x.tema; ui.mezcla = x.mezcla; ui.mudasFila = x.mudas; ui.cancion = x.enCancion; activo = presets.some(p => p.id === x.activo) ? x.activo : null; if (viendo() && !x.cancion) est.mode = modoPrevio = modoEdita;
    cambiar(x.musica, { silencioso: true, con, cancion: x.cancion }); delta = deltaC = null; alMotor(); avisar('Guía', 'Regresó lo tuyo', null, 1800); guardar(); pintar(); if (!$('panel-guia').hidden) pintarLecciones(true);
  }
  function oledGuia(P) {
    const l = leccion(), Q = pasosDe(l), p = Q[guia.paso], s = proxima(), pie = !p ? (s ? 'SELECT: empezarla' : 'SELECT: cerrar') : conListo() ? 'SELECT: listo' : marcas.van ? `Van ${marcas.van} de ${p.van[1]}` : '';
    P.texto(p ? `Paso ${guia.paso + 1} de ${Q.length}` : 'Guía', 0, 0); P.texto(coach.total, 128, 0, 1, 1); P.rect(0, 10, 128, 1);
    if (gHecho) P.texto('Bien', 0, 22, 3); else P.parrafo(p ? marcas.o || p.o : s ? `Listo. Sigue: ${s.titulo}` : 'Terminaste la guía', 0, 17, 128, pie ? 3 : 4, 11);
    if (pie) { P.rect(0, 52, 128, 12); P.texto(pie, 64, 55, 1, .5, 0); }
  }
  // La tarjeta de la lección, junto a la Fire
  function pintarGuia() {
    $('guia').hidden = !guia.activa; if (!guia.activa) { hGuia = ''; return; }
    const l = leccion(), P = pasosDe(l), n = guia.paso, p = P[n], s = proxima(), h = JSON.stringify([l.id, n, !!gHecho, marcas.o, marcas.van, fire.lista]); if (h === hGuia) return; hGuia = h;
    $('g-titulo').textContent = l.titulo; $('g-num').textContent = gHecho ? 'Bien' : p ? `Paso ${n + 1} de ${P.length}${marcas.van ? `. Van ${marcas.van} de ${p.van[1]}` : ''}` : 'Terminada'; $('g-avance').innerHTML = P.map((_, i) => `<i class="${i < n || (i === n && gHecho) ? 'ya' : i === n ? 'va' : ''}"></i>`).join('');
    $('g-falta').textContent = marcas.o; $('g-falta').hidden = !marcas.o; $('g-texto').innerHTML = p ? Guia.html(p.t) : s ? `Terminaste esta lección. La que sigue es <b>${s.titulo}</b>.` : 'Terminaste la guía. Ahora sí, a componer.';
    const mas = p ? [p.d, !fire.lista && p.r].filter(Boolean).join(' ') : s ? s.para : ''; $('g-detalle').innerHTML = Guia.html(mas); $('g-detalle').hidden = !mas; $('guia').classList.toggle('bien', !!gHecho);
    $('g-listo').hidden = !conListo(); $('g-listo').textContent = p ? 'Listo' : s ? `Seguir con ${s.titulo}` : 'Cerrar la guía'; $('g-saltar').hidden = conListo(); $('g-atras').disabled = !n;
  }
  function pintarLecciones(alAbrir) {
    const h = JSON.stringify([guia, !!previo && mioCambio()]); if (alAbrir !== true && h === hLecciones) return; hLecciones = h;
    const abiertas = [...$('lecciones').querySelectorAll('details[open]')].map(e => e.dataset.de), n = guia.hechas.length; $('g-cuantas').textContent = n ? `${n} de ${Guia.LECCIONES.length} hechas` : ''; $('g-mio').hidden = !mioCambio();
    relleno($('lecciones'), Guia.LECCIONES.map((l, i) => {
      const P = pasosDe(l), ya = guia.hechas.includes(l.id), va = guia.lec === l.id && guia.paso > 0 && guia.paso < P.length;
      return `<li><h3>${i + 1}. ${l.titulo}</h3><p>${Guia.html(l.para)}</p><div class="g-fila"><button class="boton" data-lec="${l.id}" data-paso="${va ? guia.paso : 0}">${va ? `Seguir en el paso ${guia.paso + 1}` : ya ? 'Repetir' : 'Practicar'}</button>${ya ? '<span>Hecha</span>' : ''}</div><details data-de="${l.id}"${abiertas.includes(l.id) ? ' open' : ''}><summary>Leer ${P.length === 1 ? 'el paso' : `los ${P.length} pasos`}</summary><ol>${P.map(p => `<li>${Guia.html(p.t)}${p.d || p.r ? ` <span>${Guia.html([p.d, p.r].filter(Boolean).join(' '))}</span>` : ''}</li>`).join('')}</ol></details></li>`;
    }).join(''));
  }
  function eventosGuia() {
    $('lecciones').onclick = e => { const b = e.target.closest('[data-lec]'); if (b) practicar(b.dataset.lec, +b.dataset.paso); }; $('fallas').innerHTML = Guia.FALLAS.map(([q, r]) => `<div><dt>${q}</dt><dd>${Guia.html(r)}</dd></div>`).join('');
    // Después de un clic, la barra espaciadora vuelve a ser PLAY
    $('guia').onclick = e => { if (e.detail) $('guia').focus({ preventScroll: true }); };
    $('g-listo').onclick = listo; $('g-saltar').onclick = () => entrar(guia.paso + 1); $('g-atras').onclick = () => entrar(guia.paso - 1); $('g-cerrar').onclick = cerrarGuia; $('g-lista').onclick = () => { if ($('panel-guia').hidden) abrirPanel('guia'); $('panel-guia').scrollIntoView({ block: 'nearest' }); }; $('g-mio').onclick = recuperarMio;
    $('g-leer').onclick = () => { const l = [...$('lecciones').querySelectorAll('details')], abre = l.some(e => !e.open); l.forEach(e => { e.open = abre; }); };
    $('lecciones').addEventListener('toggle', () => { $('g-leer').textContent = [...$('lecciones').querySelectorAll('details')].every(e => e.open) ? 'Cerrar todo' : 'Leer todo'; }, true);
  }

  /* ── Fire física ────────────────────────────────────────── */
  // Una perilla girada rápido manda decenas de mensajes por segundo: se juntan para no recalcular con cada uno
  const giros = [0, 0, 0, 0]; let tGiro = 0;
  function soltarGiros() { if (!giros.some(Boolean)) return; giros.forEach((d, n) => { if (d) { giros[n] = 0; perilla(n, d); } }); tGiro = performance.now(); }
  const fire = new FireMidi.Fire({
    // Medido en una Fire real: un toque normal marca fuerza 32, uno fuerte ~115, y un giro natural suma de 20 a 35 unidades
    alPad: (i, abajo, v) => { if (abajo) { soltarGiros(); deFire = true; pad(i, v); deFire = false; } }, alBoton: (id, abajo) => { soltarGiros(); boton(id, abajo); },
    alPerilla: (n, d) => { giros[n] += d * .016; if (performance.now() - tGiro > 20) soltarGiros(); }, alSelect: d => { soltarGiros(); girarSelect(d); },
    alCambiar(si) {
      $('midi-suelta').hidden = !si; $('conectar').classList.toggle('si', si); $('conectar').lastChild.textContent = si ? 'Fire conectada' : 'Conectar Fire';
      if (si) { $('aviso').hidden = true; avisar('Akai Fire', 'Conectada', null, 1600); pintar(); }
      else { if (fire.quiere) decir('La Fire se desconectó. En cuanto la vuelvas a enchufar se conecta sola.'); pintar(); }
    },
  });
  const FALLOS = {
    'sin-midi': () => 'Este navegador no puede usar MIDI. Abre la app en Chrome o Edge.',
    politica: () => 'Dentro de Claude esta página no puede usar MIDI. Para tocar con tu Fire, descarga el archivo Akai Fire Composer.html y ábrelo en Chrome.',
    permiso: () => 'Chrome no dio permiso para MIDI. Haz clic en el icono a la izquierda de la dirección, permite los dispositivos MIDI y reintenta.',
    'no-esta': e => `No veo la Fire. ${e.vistos.length ? `Sí veo: ${e.vistos.join(', ')}. ` : ''}Revisa el cable USB y reintenta.`,
    ocupada: () => 'Otro programa está usando la Fire. Cierra FL Studio, o apágala ahí en Options > MIDI settings, y reintenta.',
  };
  let alBoton = null;
  function decir(t, { boton: b, fn } = {}) { const a = $('aviso'), x = a.querySelector('[data-x=accion]'); a.hidden = false; a.querySelector('p').textContent = t; alBoton = fn || null; x.hidden = !fn; if (fn) x.textContent = b; }
  async function conectar() {
    audio();
    if (fire.lista) return fire.desconectar();
    try { await fire.conectar(); } catch (e) { decir((FALLOS[e.codigo] || (() => 'No se pudo conectar la Fire: ' + e.message))(e), ['sin-midi', 'politica'].includes(e.codigo) ? {} : { boton: 'Reintentar', fn: conectar }); }
  }

  /* ── Latido: avanza el sonido y repinta solo cuando cambia el paso ── */
  let ultimoTic = 0;
  function latido() {
    if (motor) motor.tic(); soltarGiros();
    if (motor && motor.termino) { motor.termino = false; rec = false; pintar(); }                  // la canción llegó al final
    const A = ahora(), k = llave(A), t0 = performance.now();
    if (k !== pasoPintado) { pasoPintado = k; pintarPads(A); pintarOled(A); pintarTeclas(A); }
    else if (aviso && t0 >= aviso.hasta) pintarOled(A);
    if ((confirma.i >= 0 || confirma.g >= 0) && t0 >= confirma.hasta) { confirma.i = confirma.g = -1; soltarShift(); pintarPads(A); }
    if (gHecho && t0 - tToque > (pasoActual() && pasoActual().juega ? 1400 : 750)) entrar(guia.paso + 1);
    if (fire.lista) { const t = Math.floor(t0 / 320); if (t !== ultimoTic) { ultimoTic = t; pintarPads(A); for (const id of marcas.b) if (id === 'modo') fire.bancos(t % 2 ? 7 : { macros: 1, mezcla: 2, toque: 4 }[ui.banco]); else fire.luz(id, t % 2 ? 2 : 0); } fire.vaciar(); }
  }

  async function empezar(d) {
    const g = d && d.est ? { d, sembrar: !d.t } : await Guardado.leer();
    cargar(g.d); if (!VISTAS.includes(est.mode)) modoPrevio = est.mode; if (EDITAN.includes(est.mode)) modoEdita = est.mode; if (hayCancion()) cur = Math.max(0, can.orden.indexOf(can.rol));
    if (g.sembrar) Guardado.sembrar(paquete());
    addEventListener('pagehide', guardarYa); addEventListener('focus', alDia); document.addEventListener('visibilitychange', () => { if (!document.hidden) alDia(); });
    calcular(); calcularTema(); construir(); eventosTemas(); eventosPresets(); eventosGuia(); if (guia.activa) entrar(guia.paso); pintar();
    $('conectar').onclick = conectar; $('aviso').onclick = e => { const x = e.target.dataset.x, fn = alBoton; if (x) { $('aviso').hidden = true; alBoton = null; } if (x === 'accion' && fn) fn(); };
    addEventListener('pagehide', () => { if (fire.lista) fire.mandar([0xb0, 0x7f, 0]); });
    addEventListener('blur', () => { if (shift) boton('shift', false); });
    addEventListener('pointerdown', () => { if (motor && motor.ctx.state !== 'running') motor.ctx.resume().catch(() => {}); if (pideClic) { pideClic = false; $('aviso').hidden = true; } });
    Sonido.reloj(latido);
    // Si Chrome ya tenía el permiso, la Fire se conecta sola al abrir
    navigator.permissions?.query({ name: 'midi', sysex: true }).then(r => { if (r.state === 'granted' && !fire.lista) fire.conectar().catch(() => {}); }).catch(() => {});
    if (window.__pruebas) Object.assign(window.__pruebas, { est: () => est, can: () => can, cur: () => cur, notaC: () => notaC, sugC: () => sugerirCancion(), ui: () => ui, coach: () => coach, sug: () => sug, motor: () => motor, giros: soltarGiros, guia: () => guia, marcas: () => marcas, previo: () => previo, siguiente: () => gHecho && entrar(guia.paso + 1), fire, propios: () => propios, presets: () => presets, activo: () => activo, cuenta, vistos, borrados, mapa });
  }
  window.claude?.hot?.snapshot?.(paquete);
  if (window.claude?.hot?.ready) window.claude.hot.ready(empezar); else empezar(window.claude?.hot?.data);
}
