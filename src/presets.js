/* ───────────────────────────────────────────────────────────
   PRESETS PROPIOS: revisión de datos, 64 lugares (uno por pad),
   copia en JSON y, en la página publicada, guardado en la cuenta.
   ─────────────────────────────────────────────────────────── */
const Biblioteca = ((T, Temas, Cancion) => {
  const LUGARES = 64, NOMBRE_MAX = 40, claves = o => Object.keys(o), lim = (x, a, b) => Math.max(a, Math.min(b, x));

  // Todo lo que entra (guardado, archivo o cuenta) puede venir incompleto o viejo: se revisa campo por campo
  function sanearMusica(e) {
    const base = T.preset(e && claves(T.GENEROS).includes(e.genre) ? e.genre : 'techno'); if (!e) return base;
    const ent = (v, a, b, d) => (Number.isInteger(v) && v >= a && v <= b ? v : d), de = (v, l, d) => (l.includes(v) ? v : d), n16 = x => Array.isArray(x) && x.length === 16;
    return { genre: base.genre, key: ent(e.key, 0, 11, base.key), scale: de(e.scale, claves(T.ESCALAS), base.scale), prog: de(e.prog, claves(T.PROGRESIONES), base.prog), ext: de(e.ext, claves(T.EXTENSIONES), base.ext),
      inv: ent(e.inv, 0, 2, 0), bpm: ent(e.bpm, 50, 190, base.bpm), bars: de(e.bars, [1, 2, 4], base.bars),
      steps: n16(e.steps) ? e.steps.map(x => ent(x, 0, 6, 0)) : base.steps, melody: n16(e.melody) ? e.melody.map(x => ent(x, -1, 6, -1)) : base.melody,
      drums: Array.isArray(e.drums) && e.drums.length === 4 && e.drums.every(x => /^[01]{16}$/.test(x)) ? e.drums.slice() : base.drums,
      macros: cuatro(e.macros) ? e.macros.map(x => lim(+x || 0, 0, 1)) : base.macros, toque: cuatro(e.toque) ? e.toque.map(x => lim(+x || 0, 0, 1)) : base.toque,
      capas: cuatro(e.capas) && e.capas.some(Boolean) ? e.capas.map(x => x === true) : base.capas, oct: de(e.oct, [-1, 0, 1], 0) };
  }
  const cuatro = x => Array.isArray(x) && x.length === 4;
  // La canción de un preset. Los de antes no traen: son solo un loop
  function sanearCancion(c, base) {
    if (!c || typeof c !== 'object' || !c.secc || typeof c.secc !== 'object') return null;
    const secc = {}; for (const r of Cancion.ROLES) if (Object.hasOwn(c.secc, r) && c.secc[r] && typeof c.secc[r] === 'object') secc[r] = Cancion.seccion(sanearMusica({ ...base, ...c.secc[r], genre: base.genre }));
    const hay = claves(secc); if (!hay.length) return null;
    return { rol: hay.includes(c.rol) ? c.rol : hay[0], secc, orden: (Array.isArray(c.orden) ? c.orden : []).filter(r => hay.includes(r)).slice(0, Cancion.MAX), rellenos: c.rellenos !== false };
  }
  const idValido = x => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
  const nuevoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const limpio = (s, n = NOMBRE_MAX) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

  function sanearTema(t) { const s = Temas.sanear(t); return s && { ...s, id: idValido(t.id) ? t.id : nuevoId('p'), mod: +t.mod || 1 }; }
  function sanear(p) {
    if (!p || typeof p !== 'object' || !p.musica || !claves(T.GENEROS).includes(p.musica.genre)) return null;
    let musica = sanearMusica(p.musica); const cancion = sanearCancion(p.cancion, musica), propio = p.temaPropio ? sanearTema(p.temaPropio) : null;
    if (cancion) musica = { ...musica, ...cancion.secc[cancion.rol] };
    return { id: idValido(p.id) ? p.id : nuevoId('s'), lugar: Number.isInteger(p.lugar) && p.lugar >= 0 && p.lugar < LUGARES ? p.lugar : -1, nombre: limpio(p.nombre) || nombreBase(musica), mod: +p.mod || 1,
      musica, cancion, tema: propio ? propio.id : Object.hasOwn(Temas.PRESETS, p.tema) ? p.tema : 'auto', temaPropio: propio,
      mezcla: Array.isArray(p.mezcla) && p.mezcla.length === 4 ? p.mezcla.map(x => lim(+x || 0, 0, 1)) : [.8, .8, .8, .8], puntaje: lim(Math.round(+p.puntaje || 0), 0, 100) };
  }

  const nombreBase = m => `${T.GENEROS[m.genre].nombre} en ${T.nombreTono(m.key, m.scale)}`;
  const esAutomatico = p => p.nombre.startsWith(nombreBase(p.musica));
  function unico(b, lista) { const hay = new Set(lista.map(p => p.nombre)); if (!hay.has(b)) return b; b = b.replace(/ \d+$/, '').slice(0, NOMBRE_MAX - 3).trim(); let n = 2; while (hay.has(`${b} ${n}`)) n++; return `${b} ${n}`; }
  const nombreAuto = (m, lista) => unico(nombreBase(m), lista);
  // Lo que cabe en un pad: la tónica si el nombre es automático (el color ya dice el género), o el principio del nombre
  function etiqueta(p) { const m = p.musica; return esAutomatico(p) ? T.nombreTonica(m.key, m.scale) + (T.ESCALAS[m.scale].int[2] === 3 ? 'm' : '') : corto(p.nombre); }
  const corto = s => { const a = s.length <= 6 ? s : s.split(' ')[0]; return a.length <= 6 ? a : a.slice(0, 5) + '.'; };
  const campoDe = p => (p.temaPropio || Temas.PRESETS[p.tema] || Temas.PRESETS[p.musica.genre]).campo;
  const temaDe = p => Temas.completo(p.temaPropio || Temas.PRESETS[p.tema] || Temas.PRESETS[p.musica.genre]);

  function libre(lista) { const o = new Set(lista.map(p => p.lugar)); for (let i = 0; i < LUGARES; i++) if (!o.has(i)) return i; return -1; }
  // Nadie comparte pad: el que llega después se va al primer lugar libre
  function acomodar(lista) {
    const vistos = new Set(), sal = [];
    for (const p of [...lista].sort((a, b) => a.mod - b.mod)) {
      let q = p;
      if (q.lugar < 0 || vistos.has(q.lugar)) {
        const ocupados = new Set([...vistos, ...lista.map(x => x.lugar)]); let i = 0; while (ocupados.has(i)) i++;
        if (i >= LUGARES) continue;
        q = { ...p, lugar: i };
      }
      vistos.add(q.lugar); sal.push(q);
    }
    return sal.sort((a, b) => a.lugar - b.lugar);
  }

  /* ── Copia en archivo ───────────────────────────────────── */
  function empacar(presets, temas) {
    const d = new Date(), f = n => String(n).padStart(2, '0');
    // 'Fire Coach' es el nombre anterior de la app. Aquí y en guardado.js se queda, para no perder los presets que ya existen
    return JSON.stringify({ app: 'Fire Coach', version: 1, fecha: `${d.getFullYear()}-${f(d.getMonth() + 1)}-${f(d.getDate())}`, presets, temas }, null, 1);
  }
  function desempacar(texto) {
    let d; try { d = JSON.parse(texto); } catch { throw new Error('Ese archivo no se puede leer. Tiene que ser el .json que exporta Akai Fire Composer.'); }
    if (!d || d.app !== 'Fire Coach' || !Array.isArray(d.presets)) throw new Error('Ese archivo no es una copia de presets de Akai Fire Composer.');
    return { presets: d.presets.map(sanear).filter(Boolean), temas: (Array.isArray(d.temas) ? d.temas : []).map(sanearTema).filter(Boolean) };
  }
  // Suma lo nuevo sin mover lo que ya hay: cada uno a su pad si está libre, o al primero que haya. Del mismo preset se queda la versión más reciente
  function fusionar(mios, nuevos) {
    const r = new Map(mios.map(p => [p.id, p])), ocupados = new Set(mios.map(p => p.lugar)), cambiaron = new Set(), sinLugar = []; let fuera = 0;
    const entra = (p, lugar) => { ocupados.add(lugar); r.set(p.id, { ...p, lugar }); cambiaron.add(p.id); };
    for (const p of nuevos) { const y = r.get(p.id); if (y) { if (p.mod > y.mod) entra(p, y.lugar); } else if (p.lugar >= 0 && !ocupados.has(p.lugar)) entra(p, p.lugar); else sinLugar.push(p); }
    for (const p of sinLugar) { let i = 0; while (ocupados.has(i)) i++; if (i < LUGARES) entra(p, i); else fuera++; }
    return { lista: [...r.values()].sort((a, b) => a.lugar - b.lugar), cambiaron, fuera };
  }

  /* ── Guardado en la cuenta (solo en la página publicada) ──
     Decide qué subir, bajar o borrar comparando lo local, lo de la cuenta,
     lo que ya se había visto arriba y lo que se borró aquí. */
  function comparar(local, remoto, vistos, borrados, ocupado = () => false) {
    const r = { subir: [], bajar: [], quitarAqui: [], quitarAlla: [] };                    // lo que tiene una escritura en camino se deja quieto
    for (const [k, l] of local) { if (ocupado(k)) continue; const c = remoto.get(k); if (!c) (vistos.has(k) ? r.quitarAqui : r.subir).push(k); else if (c.mod > l.mod) r.bajar.push(k); else if (l.mod > c.mod) r.subir.push(k); }
    for (const k of remoto.keys()) if (!local.has(k) && !ocupado(k)) (borrados.has(k) ? r.quitarAlla : r.bajar).push(k);
    return r;
  }
  class Cuenta {
    constructor({ alLlegar, alFallar }) { Object.assign(this, { alLlegar, alFallar, lista: false, espera: new Map(), enCamino: new Set(), fallidas: new Set() }); }
    async abrir() {
      if (!window.claude?.use) return false;
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]), id = user && await user.id();
      if (!db || !id) return false;
      this.id = String(id); this.col = db.collection('data/users/' + id);
      this.col.onSnapshot(s => {
        if (s.metadata.fromCache || this.cerrada) return;                                     // una copia vieja no dice qué hay de verdad
        this.lista = true; this.alLlegar(new Map(s.docs.map(d => [d.id, d.data()])), new Set(s.docs.filter(d => !d.metadata.hasPendingWrites).map(d => d.id)));
      }, e => this.cerrar(e));
      return true;
    }
    cerrar(e) { this.cerrada = true; this.lista = false; this.espera.clear(); this.alFallar(e); }
    // De cada cosa se manda solo la última versión: una escritura a la vez por documento y tres en total
    subir(k, datos) { this.mandar(k, JSON.parse(JSON.stringify(datos))); }
    quitar(k) { this.mandar(k, null); }
    mandar(k, d) { if (!this.lista) return; this.fallidas.delete(k); this.espera.set(k, d); this.avanzar(); }
    quieta(k) { return this.espera.has(k) || this.enCamino.has(k) || this.fallidas.has(k); }
    avanzar() {
      for (const [k, d] of this.espera) {
        if (this.enCamino.size >= 3) return;
        if (this.enCamino.has(k)) continue;
        this.espera.delete(k); this.enCamino.add(k);
        this.escribir(k, d).catch(e => { this.fallidas.add(k); if (e && e.code === 'invalid_argument') this.cerrar(e); else this.alFallar(e); }).then(() => { this.enCamino.delete(k); this.avanzar(); });
      }
    }
    async escribir(k, d) {
      const doc = this.col.doc(k), una = () => (d ? doc.set(d) : doc.delete());
      try { await una(); } catch (e) {
        if (!e || !['unavailable', 'resource_exhausted'].includes(e.code)) throw e;
        await new Promise(r => setTimeout(r, 800 + Math.random() * 1200)); await una();
      }
    }
  }
  return { LUGARES, sanear, sanearMusica, sanearCancion, sanearTema, nuevoId, limpio, nombreAuto, unico, nombreBase, etiqueta, campoDe, temaDe, libre, acomodar, empacar, desempacar, fusionar, comparar, Cuenta };
})(typeof Teoria !== 'undefined' ? Teoria : require('./teoria.js'), typeof Temas !== 'undefined' ? Temas : require('./temas.js'), typeof Cancion !== 'undefined' ? Cancion : require('./cancion.js'));
if (typeof module !== 'undefined') module.exports = Biblioteca;
