// Fire simulada para probar en Chrome sin el aparato: guarda lo que recibe y deja tocar pads y botones
window.__fire = (() => {
  const recibido = [], ent = { name: 'FL STUDIO FIRE', manufacturer: 'AKAI', state: 'connected', id: 'e', open: async () => ent, close: async () => ent, onmidimessage: null };
  const sal = { name: 'FL STUDIO FIRE', manufacturer: 'AKAI', state: 'connected', id: 's', open: async () => { if (window.__ocupada) throw new DOMException('x', 'InvalidAccessError'); return sal; }, close: async () => sal,
    send: b => { b = [...b]; if (b.some((v, i) => v > 127 && i && v !== 0xf7)) throw new TypeError('byte inválido'); recibido.push(b); api.aplicar(b); } };
  const acc = { inputs: new Map([['e', ent]]), outputs: new Map([['s', sal]]), onstatechange: null };
  const api = { recibido, pads: Array(64).fill(0), luces: {}, oled: null, n: { oled: 0, pads: 0 }, acc,
    aplicar(b) { if (b[0] === 0xb0) { if (b[1] === 0x7f) { this.luces = {}; this.pads.fill(0); } else this.luces[b[1]] = b[2]; } else if (b[4] === 0x65) { this.n.pads++; for (let i = 7; i < b.length - 1; i += 4) this.pads[b[i]] = b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]; } else if (b[4] === 0x0e) { this.n.oled++; this.oled = b; } },
    tocar(...m) { ent.onmidimessage && ent.onmidimessage({ data: Uint8Array.from(m) }); },
    pad(i, v = 100) { this.tocar(0x90, 0x36 + i, v); this.tocar(0x80, 0x36 + i, 0); }, boton(n) { this.tocar(0x90, n, 127); this.tocar(0x80, n, 0); } };
  Object.defineProperty(navigator, 'requestMIDIAccess', { configurable: true, value: async () => { if (window.__sinPermiso) throw new DOMException('x', 'NotAllowedError'); if (window.__vacia) return { inputs: new Map(), outputs: new Map(), onstatechange: null }; return acc; } });
  return api;
})();
