/* ───────────────────────────────────────────────────────────
   FIRE FÍSICA por Web MIDI + SysEx.
   Protocolo: SEGGER, "Decoding the Akai Fire" partes 1 a 3.
   Solo se mandan los mensajes documentados ahí.
   ─────────────────────────────────────────────────────────── */
const FireMidi = (() => {
  // Notas de los botones (la luz de cada uno es el CC del mismo número)
  const BOTON = {
    modo: 0x1a, arriba: 0x1f, abajo: 0x20, browser: 0x21, izq: 0x22, der: 0x23,
    solo1: 0x24, solo2: 0x25, solo3: 0x26, solo4: 0x27,
    step: 0x2c, note: 0x2d, drum: 0x2e, perform: 0x2f, shift: 0x30, alt: 0x31, song: 0x32, play: 0x33, stop: 0x34, rec: 0x35,
  };
  const POR_NOTA = Object.fromEntries(Object.entries(BOTON).map(([k, v]) => [v, k]));
  const SELECT = 0x19, PERILLAS = 0x10, PAD0 = 0x36;
  // Valores de luz por tipo de botón: [apagado, tenue, encendido]
  const rojo = [0, 1, 2], verde = [0, 1, 2], amarillo = [0, 1, 2], amarilloRojo = [0, 1, 3], amarilloVerde = [0, 2, 4];
  const LUZ = {
    arriba: rojo, abajo: rojo, browser: rojo, izq: rojo, der: rojo, rec: rojo,
    solo1: verde, solo2: verde, solo3: verde, solo4: verde, shift: verde,
    alt: amarillo, stop: amarillo, drum: amarillo, perform: amarillo, step: amarilloRojo, note: amarilloRojo, song: amarilloVerde, play: amarilloVerde,
  };

  // Orden de bits de la OLED: cada bloque de 7 columnas × 8 filas viaja en 8 bytes de 7 bits
  const MAPA = [
    [13, 19, 25, 31, 37, 43, 49], [0, 20, 26, 32, 38, 44, 50], [1, 7, 27, 33, 39, 45, 51], [2, 8, 14, 34, 40, 46, 52],
    [3, 9, 15, 21, 41, 47, 53], [4, 10, 16, 22, 28, 48, 54], [5, 11, 17, 23, 29, 35, 55], [6, 12, 18, 24, 30, 36, 42],
  ];
  const cabeza = (cmd, n) => [0xf0, 0x47, 0x7f, 0x43, cmd, n >> 7 & 0x7f, n & 0x7f];
  function sysexOled(fb) {
    const datos = new Uint8Array(1171);
    for (let y = 0; y < 64; y++) for (let x = 0; x < 128; x++) {
      if (!fb[y * 128 + x]) continue;
      const X = x + 128 * (y >> 3), r = MAPA[y & 7][X % 7];
      datos[Math.floor(X / 7) * 8 + Math.floor(r / 7)] |= 1 << r % 7;
    }
    return new Uint8Array([...cabeza(0x0e, 1175), 0, 7, 0, 0x7f, ...datos, 0xf7]);
  }
  // lista: [[índice 0–63, r, g, b], …] con r, g, b de 0 a 127
  const sysexPads = lista => new Uint8Array([...cabeza(0x65, lista.length * 4), ...lista.flat(), 0xf7]);

  const fallo = (codigo, extra) => Object.assign(new Error(codigo), { codigo, ...extra });

  class Fire {
    constructor({ alPad, alBoton, alPerilla, alSelect, alCambiar }) {
      Object.assign(this, { alPad, alBoton, alPerilla, alSelect, alCambiar });
      this.sal = this.ent = null; this.olvidar();
    }
    olvidar() { this.ultPads = new Int32Array(64).fill(-1); this.ultLuz = {}; this.ultOled = null; this.pend = null; this.tOled = 0; }
    get lista() { return !!this.sal; }

    async conectar() {
      if (!navigator.requestMIDIAccess) throw fallo('sin-midi');
      const pol = document.permissionsPolicy || document.featurePolicy;
      if (pol && pol.allowsFeature && !pol.allowsFeature('midi')) throw fallo('politica');
      if (!this.acceso) {
        try { this.acceso = await navigator.requestMIDIAccess({ sysex: true }); }
        catch (e) { throw fallo(e.name === 'SecurityError' ? 'politica' : 'permiso'); }
        this.acceso.onstatechange = () => this.revisar();
      }
      await this.enganchar();
    }
    puertos() {
      const es = p => /fire/i.test(`${p.name} ${p.manufacturer}`) && p.state !== 'disconnected';
      return [[...this.acceso.inputs.values()], [...this.acceso.outputs.values()]].map(l => ({ todos: l.map(p => p.name), fire: l.find(es) }));
    }
    async enganchar() {
      const [e, s] = this.puertos();
      if (!e.fire || !s.fire) throw fallo('no-esta', { vistos: [...new Set([...e.todos, ...s.todos])] });
      try { await s.fire.open(); await e.fire.open(); } catch { throw fallo('ocupada'); }
      this.sal = s.fire; this.ent = e.fire; this.nombre = s.fire.name; this.quiere = true; this.olvidar();
      this.ent.onmidimessage = m => this.recibir(m.data);
      this.mandar([0xb0, 0x7f, 0]);                                   // todo apagado
      this.alCambiar && this.alCambiar(true);
    }
    // Si la desconectan y la vuelven a conectar, se reengancha sola
    revisar() {
      if (this.sal && this.sal.state === 'disconnected') { this.sal = this.ent = null; this.alCambiar && this.alCambiar(false); }
      else if (!this.sal && this.quiere) this.enganchar().catch(() => {});
    }
    async desconectar() {
      this.quiere = false; if (!this.sal) return;
      this.mandar([0xb0, 0x7f, 0]); this.mandar(sysexOled(new Uint8Array(8192)));
      const { ent, sal } = this; ent.onmidimessage = null; this.sal = this.ent = null;
      setTimeout(() => { ent.close().catch(() => {}); sal.close().catch(() => {}); }, 120);
      this.alCambiar && this.alCambiar(false);
    }
    mandar(b) { try { this.sal && this.sal.send(b); } catch { this.sal = null; this.alCambiar && this.alCambiar(false); } }

    recibir([st, a, b]) {
      const tipo = st & 0xf0;
      if (tipo === 0xb0) {
        const d = b < 64 ? b : b - 128;                                 // relativo en complemento a dos de 7 bits
        if (a === 0x76) this.alSelect(d); else if (a >= PERILLAS && a < PERILLAS + 4) this.alPerilla(a - PERILLAS, d);
        return;
      }
      if (tipo !== 0x90 && tipo !== 0x80) return;
      const abajo = tipo === 0x90 && b > 0;
      if (a >= PAD0 && a < PAD0 + 64) this.alPad(a - PAD0, abajo, b);
      else if (a === SELECT) this.alBoton('select', abajo);
      else if (POR_NOTA[a]) this.alBoton(POR_NOTA[a], abajo);
    }

    // colores: 64 enteros 0xRRGGBB con canales de 0 a 127. Solo viajan los que cambiaron.
    pads(colores) {
      if (!this.sal) return;
      const l = [];
      for (let i = 0; i < 64; i++) if (colores[i] !== this.ultPads[i]) { const c = this.ultPads[i] = colores[i]; l.push([i, c >> 16 & 0x7f, c >> 8 & 0x7f, c & 0x7f]); }
      if (l.length) this.mandar(sysexPads(l));
    }
    luz(id, nivel) { this.cc(BOTON[id], LUZ[id][nivel]); }
    // Rectángulo junto a cada fila: 0 apagado, 1 rojo tenue, 2 verde tenue, 3 rojo, 4 verde
    fila(i, v) { this.cc(0x28 + i, v); }
    bancos(bits) { this.cc(0x1b, 0x10 | bits); }
    cc(n, v) { if (this.sal && this.ultLuz[n] !== v) { this.ultLuz[n] = v; this.mandar([0xb0, n, v]); } }
    // La OLED va completa y como máximo unas 14 veces por segundo
    oled(fb) {
      if (!this.sal) return;
      if (this.ultOled && this.ultOled.every((v, i) => v === fb[i])) { this.pend = null; return; }
      this.pend = fb.slice(); this.vaciar();
    }
    vaciar() {
      if (!this.pend || !this.sal) return;
      const ahora = performance.now();
      if (ahora - this.tOled < 70) return;                             // el siguiente latido lo manda
      this.tOled = ahora; this.ultOled = this.pend; this.pend = null; this.mandar(sysexOled(this.ultOled));
    }
  }
  return { Fire, BOTON, LUZ, sysexOled, sysexPads, MAPA };
})();
if (typeof module !== 'undefined') module.exports = FireMidi;
