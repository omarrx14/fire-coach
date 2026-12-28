/* ───────────────────────────────────────────────────────────
   GUARDADO EN ESTE NAVEGADOR. En un archivo abierto con doble clic,
   Chrome a veces abre con localStorage vacío o atrasado si recargas
   rápido, y ahí se perderían los presets. IndexedDB no falla en eso,
   así que manda: cada preset y cada tema es su propio registro (dos
   pestañas abiertas no se pisan) y localStorage queda de respaldo.
   ─────────────────────────────────────────────────────────── */
const Guardado = (() => {
  const RESPALDO = 'fire-coach:v2', ANTES = 'fire-coach:v1', ALMACEN = 'cosas';
  let base = null, fallo = false;
  function abrir() {
    return base || (base = new Promise(ok => {
      const t = setTimeout(ok, 4000, null), fin = d => { clearTimeout(t); ok(d); };
      try {
        const r = indexedDB.open('fire-coach', 1);
        r.onupgradeneeded = () => r.result.createObjectStore(ALMACEN);
        r.onsuccess = () => { const d = r.result; d.onversionchange = () => d.close(); d.onclose = () => { base = null; }; fin(d); };
        r.onerror = () => fin(null);
      } catch { fin(null); }
    }));
  }
  // Resuelve true solo cuando quedó escrito de verdad
  async function escribir(fn, firme) {
    const d = await abrir();
    const si = !!d && await new Promise(ok => {
      try { const t = d.transaction(ALMACEN, 'readwrite', { durability: firme ? 'strict' : 'relaxed' }); t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false); fn(t.objectStore(ALMACEN)); } catch { ok(false); }
    });
    if (!si) fallo = true; return si;
  }
  const poner = (k, v) => escribir(a => a.put(v, k), k !== 'sesion'), quitar = k => escribir(a => a.delete(k), true);
  async function todo() {
    const d = await abrir(); if (!d) return null;
    return new Promise(ok => {
      try {
        const m = new Map(), q = d.transaction(ALMACEN).objectStore(ALMACEN).openCursor();
        q.onsuccess = () => { const c = q.result; if (c) { m.set(String(c.key), c.value); c.continue(); } else ok(m); }; q.onerror = () => ok(null);
      } catch { ok(null); }
    });
  }
  const local = k => { try { const d = JSON.parse(localStorage.getItem(k)); return d && typeof d === 'object' && !Array.isArray(d) ? d : null; } catch { return null; } };
  const lista = x => (Array.isArray(x) ? x : []), de = (m, p) => [...m].filter(([k]) => k.startsWith(p)).map(([, v]) => v);

  // Une la base con el respaldo: de cada cosa la versión más nueva, menos lo que se borró
  function juntar(l, m, campo, p) {
    const r = new Map([...m].filter(([k]) => k.startsWith(p))), fuera = new Set(lista(l.borrados));
    for (const x of lista(l[campo])) if (x && x.id) { const y = r.get(p + x.id); if (!y || (x.mod || 0) > (y.mod || 0)) r.set(p + x.id, x); }
    return [...r].filter(([k]) => !fuera.has(k)).map(([, v]) => v);
  }
  // Lo guardado, o null si es la primera vez. "sembrar" avisa que hay que pasar todo a la base
  async function leer() {
    const m = await todo(), l = local(RESPALDO), s = m && m.get('sesion'), viejo = (s && s.migrado) || (l && l.migrado) ? null : local(ANTES);
    const corte = !!(s && l && l.t > s.t);                         // la página se cerró antes de terminar de escribir en la base: el respaldo trae lo último
    let d = !s ? l || viejo : corte ? { ...l, presets: juntar(l, m, 'presets', 'preset-'), propios: juntar(l, m, 'propios', 'tema-') } : { ...s, presets: de(m, 'preset-'), propios: de(m, 'tema-') };
    // Temas hechos con la versión anterior de la app
    if (viejo && d !== viejo) { const hay = new Set(lista(d.propios).map(t => t && t.id)); d = { ...d, propios: [...lista(d.propios), ...lista(viejo.propios).filter(t => t && !hay.has(t.id))] }; }
    return { d: d && { ...d, migrado: !!(viejo || d.migrado) }, sembrar: !s || corte || !!viejo };
  }
  const respaldar = p => { try { localStorage.setItem(RESPALDO, JSON.stringify(p)); return true; } catch { return false; } };
  const soloSesion = ({ presets, propios, ...s }) => s;
  // La sesión es lo que estás tocando; los presets y temas ya tienen cada uno su registro
  function sesion(p) { poner('sesion', soloSesion(p)); return respaldar(p); }
  function sembrar(p) { respaldar(p); return escribir(a => { for (const x of p.presets) a.put(x, 'preset-' + x.id); for (const t of p.propios) a.put(t, 'tema-' + t.id); a.put(soloSesion(p), 'sesion'); }, true); }
  // Lo que hay ahora en la base, por si otra pestaña cambió algo. null si no se puede confiar en ella
  async function cosas() { const m = fallo ? null : await todo(); return m && m.has('sesion') ? { presets: de(m, 'preset-'), propios: de(m, 'tema-') } : null; }
  return { leer, sesion, poner, quitar, sembrar, cosas };
})();
