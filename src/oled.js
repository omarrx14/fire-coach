/* ───────────────────────────────────────────────────────────
   OLED: un solo framebuffer de 128×64 en blanco y negro. Se dibuja
   en la pantalla de la PC y se manda tal cual a la Fire física.
   ─────────────────────────────────────────────────────────── */
const Oled = (() => {
  const W = 128, H = 64;
  // Fuente 5×7: cada letra son 5 columnas, el bit 0 es la fila de arriba
  const F = {};
  const pon = (desde, datos) => datos.trim().split(/\s+/).forEach((x, i) => { F[String.fromCharCode(desde + i)] = [0, 2, 4, 6, 8].map(k => parseInt(x.slice(k, k + 2), 16)); });
  pon(33, `00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649562050 0008070300 001c224100 0041221c00 2a1c7f1c2a 08083e0808 0080703000 0808080808 0000606000 2010080402
    3e5149453e 00427f4000 7249494946 2141494d33 1814127f10 2745454539 3c4a494931 4121110907 3649494936 464949291e 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3e415d594e
    7c1211127c 7f49494936 3e41414122 7f4141413e 7f49494941 7f09090901 3e41415173 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f021c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e 7f09192946 2649494932 03017f0103 3f4040403f 1f2040201f 3f4038403f 6314081463 0304780403 6159494d43`);
  pon(97, `2054547840 7f28444438 3844444428 384444287f 3854545418 00087e0902 18a4a49c78 7f08040478 00447d4000 2040403d00 7f10284400 00417f4000 7c04780478 7c08040478 3844444438 fc18242418 18242418fc 7c08040408 4854545424 04043f4424 3c4040207c 1c2040201c 3c4030403c 4428102844 4c9090907c 4464544c44`);
  Object.assign(F, {
    '♭': [0x7f, 0x48, 0x28, 0x10, 0], '♯': [0x28, 0x7e, 0x24, 0x7e, 0x14], '°': [0, 0x06, 0x09, 0x09, 0x06], 'ø': [0x78, 0x64, 0x54, 0x4c, 0x3c],
    'á': [0x20, 0x54, 0x56, 0x79, 0x40], 'é': [0x38, 0x54, 0x56, 0x55, 0x18], 'í': [0, 0x44, 0x7e, 0x41, 0], 'ó': [0x38, 0x44, 0x46, 0x45, 0x38], 'ú': [0x3c, 0x40, 0x42, 0x21, 0x7c],
    'ñ': [0x7c, 0x09, 0x05, 0x05, 0x78], 'É': [0x7c, 0x54, 0x56, 0x55, 0x44], 'Á': [0x78, 0x14, 0x16, 0x15, 0x78], 'Í': [0, 0x44, 0x7e, 0x45, 0], 'Ó': [0x38, 0x44, 0x46, 0x45, 0x38], 'Ú': [0x3c, 0x40, 0x42, 0x41, 0x3c], 'Ñ': [0x7d, 0x09, 0x11, 0x21, 0x7d], 'ü': [0x3c, 0x41, 0x40, 0x21, 0x7c],
    '¿': [0x30, 0x48, 0x4d, 0x40, 0x20], '¡': [0, 0, 0x7d, 0, 0], 'ª': [0, 0x12, 0x15, 0x17, 0x10], '→': [0x08, 0x08, 0x2a, 0x1c, 0x08], '·': [0, 0, 0x08, 0, 0], ' ': [0, 0, 0, 0, 0],
  });
  const anchos = {};
  for (const c in F) { const g = F[c]; let a = 0, b = 4; while (a < 4 && !g[a]) a++; while (b > 0 && !g[b]) b--; anchos[c] = c === ' ' ? [0, 2] : /\d/.test(c) ? [0, 4] : [a, b]; }

  // Texto → mapa de bits de 8 filas, luego se agranda suavizando esquinas (Scale2x / Scale3x)
  function mapa(txt, esc) {
    const col = [];
    for (const c of txt) { const g = F[c] || F['?'], [a, b] = anchos[c] || [0, 4]; if (col.length) col.push(0); for (let i = a; i <= b; i++) col.push(g[i]); }
    let w = col.length, h = 8, m = new Uint8Array(w * h);
    for (let x = 0; x < w; x++) for (let y = 0; y < 8; y++) m[y * w + x] = col[x] >> y & 1;
    if (esc > 1) {
      const s = esc, o = new Uint8Array(w * s * h * s), en = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const [A, B, C, D, E, R, G, K, I] = [en(x - 1, y - 1), en(x, y - 1), en(x + 1, y - 1), en(x - 1, y), en(x, y), en(x + 1, y), en(x - 1, y + 1), en(x, y + 1), en(x + 1, y + 1)];
        const a = D === B && B !== R && D !== K, b = B === R && B !== D && R !== K, c = D === K && D !== B && K !== R, d = K === R && D !== K && B !== R;
        const e = s === 2 ? [a ? D : E, b ? R : E, c ? D : E, d ? R : E]
          : s === 3 ? [a ? D : E, (a && E !== C) || (b && E !== A) ? B : E, b ? R : E, (a && E !== G) || (c && E !== A) ? D : E, E, (b && E !== I) || (d && E !== C) ? R : E, c ? D : E, (c && E !== I) || (d && E !== G) ? K : E, d ? R : E]
            : Array(s * s).fill(E);
        for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) o[(y * s + j) * w * s + x * s + i] = e[j * s + i];
      }
      m = o; w *= s; h *= s;
    }
    return { m, w, h };
  }
  const guardados = new Map();
  const glifo = (t, e) => { const k = e + t; if (!guardados.has(k)) { if (guardados.size > 600) guardados.clear(); guardados.set(k, mapa(t, e)); } return guardados.get(k); };

  class Pantalla {
    constructor() { this.fb = new Uint8Array(W * H); }
    limpiar(v = 0) { this.fb.fill(v); return this; }
    px(x, y, v = 1) { if (x >= 0 && y >= 0 && x < W && y < H) this.fb[y * W + x] = v; }
    rect(x, y, w, h, v = 1) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.px(i, j, v); }
    marco(x, y, w, h, v = 1) { this.rect(x, y, w, 1, v); this.rect(x, y + h - 1, w, 1, v); this.rect(x, y, 1, h, v); this.rect(x + w - 1, y, 1, h, v); }
    ancho(t, e = 1) { return glifo(String(t), e).w; }
    // al: 0 izquierda, 1 derecha, .5 centro
    texto(t, x, y, e = 1, al = 0, v = 1) {
      const g = glifo(String(t), e), x0 = Math.round(x - g.w * al);
      for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) if (g.m[j * g.w + i]) this.px(x0 + i, y + j, v);
      return g.w;
    }
    // El tamaño más grande que cabe
    ajustar(t, x, y, w, max = 3, al = 0) { let e = max; while (e > 1 && this.ancho(t, e) > w) e--; this.texto(t, x, y + Math.round((max - e) * 3.5), e, al); return e; }
    // Parte en renglones
    parrafo(t, x, y, w, renglones = 4, alto = 10) {
      let l = '', n = 0;
      for (const p of t.split(' ')) {
        const q = l ? l + ' ' + p : p;
        if (this.ancho(q) <= w) { l = q; continue; }
        this.texto(l, x, y + n++ * alto); l = p; if (n >= renglones) return;
      }
      this.texto(l, x, y + n * alto);
    }
  }
  return { W, H, Pantalla, F };
})();
if (typeof module !== 'undefined') module.exports = Oled;
