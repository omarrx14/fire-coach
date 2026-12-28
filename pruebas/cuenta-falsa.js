// Cuenta simulada (claude.use) con lo que documenta la plataforma: primera entrega de caché, lo propio aparece enseguida
// como pendiente, se confirma después, un fallo lo revierte, datos congelados y otros aparatos escribiendo lo mismo.
window.__cuenta = (() => {
  const helar = o => { if (o && typeof o === 'object') { Object.values(o).forEach(helar); Object.freeze(o); } return o; }, copia = o => helar(JSON.parse(JSON.stringify(o)));
  const api = { firme: new Map(), pend: new Map(), oyentes: [], escrituras: [], demora: 60, falla: null, maxJuntas: 0, juntas: 0, guardados: [], negar: null, conectada: false,
    emitir(cache = false) {
      const v = new Map(this.firme); for (const [k, d] of this.pend) d.datos ? v.set(k, d.datos) : v.delete(k);
      const docs = [...v].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, d]) => ({ id, exists: true, data: () => d, metadata: { fromCache: cache, hasPendingWrites: this.pend.has(id) } }));
      const s = Object.freeze({ docs, size: docs.length, empty: !docs.length, metadata: { fromCache: cache, hasPendingWrites: this.pend.size > 0 } }); this.oyentes.forEach(f => f(s));
    },
    async escribir(k, datos) {
      if (this.pend.has(k)) this.encimadas = (this.encimadas || 0) + 1;
      this.escrituras.push([k, datos && datos.mod]); this.pend.set(k, { datos }); this.juntas++; this.maxJuntas = Math.max(this.maxJuntas, this.juntas); setTimeout(() => this.emitir(), 0);
      await new Promise(r => setTimeout(r, this.demora)); this.juntas--; this.pend.delete(k); const f = this.falla && this.falla(k, datos);
      if (f) { setTimeout(() => this.emitir(), 5); throw { code: f, message: f }; }
      datos ? this.firme.set(k, datos) : this.firme.delete(k); setTimeout(() => this.emitir(), this.demora / 3);
    },
    // Lo que escribe otro aparato
    fuera(k, datos) { datos ? this.firme.set(k, copia(datos)) : this.firme.delete(k); this.emitir(); } };
  const doc = k => ({ id: k, set: d => { if (!d || Array.isArray(d) || typeof d !== 'object') return Promise.reject({ code: 'invalid_argument' }); return api.escribir(k, copia(d)); }, delete: () => api.escribir(k, null) });
  const espacios = {
    db: { collection: ruta => { if (ruta !== 'data/users/' + (window.__usuario || 'u_1')) throw new TypeError('ruta ' + ruta); return { path: ruta, doc, onSnapshot: (f, e) => { for (const [k, d] of Object.entries(window.__cuentaInicial || {})) api.firme.set(k, copia(d)); api.oyentes.push(f); api.error = e; setTimeout(() => api.emitir(true), 5); setTimeout(() => { api.conectada = true; api.emitir(); }, 80); return () => {}; } }; } },
    user: { id: async () => window.__usuario || 'u_1' },
    downloads: { save: async ({ filename, data }) => { if (api.negar) throw { code: api.negar }; if (!/\.(json|zip)$/.test(filename)) throw { code: 'rejected_extension' }; api.guardados.push({ filename, data: typeof data === 'string' ? data : [...new Uint8Array(data.buffer ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : data)] }); return { status: 'saved' }; } } };
  window.claude = { use: async n => (window.__sinCapacidades ? null : espacios[n] || null) };
  return api;
})();
