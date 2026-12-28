/* ───────────────────────────────────────────────────────────
   TEMAS: colores de la pantalla y de los pads (también los físicos).
   Un tema son 3 colores base + 7 de grados + 4 de batería;
   lo demás (tintas, planos, contrastes) se calcula.
   ─────────────────────────────────────────────────────────── */
const Temas = (() => {
  // Colores por grado y de batería del handoff
  const GRADOS = ['#ffd166', '#06d6a0', '#118ab2', '#ef476f', '#9b5de5', '#f15bb5', '#00bbf9'];
  const BATERIA = ['#ff5252', '#ffd166', '#69f0ae', '#40c4ff'];

  const PRESETS = {
    techno:  { nombre: 'Techno',       campo: '#2a3cff', casco: '#0b0f2e', acento: '#ff5a36' },
    acid:    { nombre: 'Acid',         campo: '#fff000', casco: '#16151c', acento: '#ff3fc4',
      grados: ['#fff200', '#7dff3a', '#00dcc2', '#ff5a1f', '#a35bff', '#ff4fc3', '#2fa8ff'], bateria: ['#ff5a1f', '#ff4fc3', '#7dff3a', '#fff200'] },
    house:   { nombre: 'House',        campo: '#ff8b3d', casco: '#270f2d', acento: '#d4147c' },
    lofi:    { nombre: 'Lo-fi Jazz',   campo: '#e9a79d', casco: '#291722', acento: '#1c6d73' },
    invernadero: { nombre: 'Invernadero', campo: '#1c7549', casco: '#0c2217', acento: '#ffa3b5',
      grados: ['#ffe08a', '#7fdc8d', '#35ad8c', '#ff7f6e', '#b48cf2', '#ff9ecb', '#7cc7ff'], bateria: ['#ff7f6e', '#ffe08a', '#7fdc8d', '#7cc7ff'] },
    trap:    { nombre: 'Trap',         campo: '#5e1fb8', casco: '#130a22', acento: '#ffd400' },
    dnb:     { nombre: 'Drum & Bass',  campo: '#c6f02b', casco: '#101a12', acento: '#ff3d7f' },
    clasica: { nombre: 'Clásica pura', campo: '#7a1730', casco: '#150b0d', acento: '#e9b44c' },
    // Pads por función armónica: azul = tónica, ámbar = subdominante, rojo = dominante
    funciones: { nombre: 'Funciones', nota: 'Azul tónica, ámbar subdominante, rojo dominante',
      campo: '#ffffff', casco: '#1d2030', acento: '#d92323',
      grados: ['#2f6bff', '#ffd35c', '#7fa8ff', '#ff9f1c', '#ff2e2e', '#45b8ff', '#ff7a6b'],
      bateria: ['#ff2e2e', '#ff9f1c', '#2f6bff', '#45b8ff'] },
    noche: { nombre: 'Noche', campo: '#191a20', casco: '#0a0b0e', acento: '#ff8f3f' },
    neon: { nombre: 'Neón', campo: '#ff2e93', casco: '#1a0524', acento: '#00e5ff',
      grados: ['#fff200', '#39ff14', '#00e5ff', '#ff3131', '#bc13fe', '#ff66d8', '#2b7bff'],
      bateria: ['#ff3131', '#fff200', '#39ff14', '#00e5ff'] },
    oceano: { nombre: 'Océano', campo: '#006a7c', casco: '#03222b', acento: '#ffd166',
      grados: ['#fff3a3', '#9bd53d', '#2ec4b6', '#ff6b6b', '#5a8dff', '#c77dff', '#93e4ff'],
      bateria: ['#ff6b6b', '#fff3a3', '#2ec4b6', '#5a8dff'] },
    desierto: { nombre: 'Desierto', campo: '#e3b46a', casco: '#2e170d', acento: '#d9481f',
      grados: ['#ffd98a', '#8fcf6d', '#2a9d8f', '#e63946', '#b06ab3', '#ff9448', '#6cb4ee'],
      bateria: ['#e63946', '#ffd98a', '#8fcf6d', '#6cb4ee'] },
    marfil: { nombre: 'Marfil', campo: '#33302e', casco: '#efe7d6', acento: '#c8102e',
      grados: ['#e8a200', '#0aa577', '#1178b0', '#d9213b', '#7a3fd0', '#d63f9b', '#19bfe0'],
      bateria: ['#d9213b', '#e8a200', '#0aa577', '#0098d1'] },
  };

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = c => '#' + c.map(x => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
  const mezcla = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((x, i) => x + (B[i] - x) * t)); };
  const lum = h => rgb(h).map(x => x / 255).map(x => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4))
    .reduce((t, x, i) => t + x * [.2126, .7152, .0722][i], 0);
  const contraste = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

  // Blanco o casi negro teñido, el que se lea mejor
  function tintaPara(fondo) {
    const clara = mezcla('#ffffff', fondo, .04), oscura = mezcla('#0a0608', fondo, .1);
    return contraste(clara, fondo) >= contraste(oscura, fondo) ? clara : oscura;
  }
  const esHex = x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);

  // Acepta un tema guardado o pegado y regresa uno completo y válido, o null
  function sanear(t) {
    if (!t || !esHex(t.campo) || !esHex(t.casco) || !esHex(t.acento)) return null;
    const lista = (x, base) => base.map((c, i) => (Array.isArray(x) && esHex(x[i]) ? x[i].toLowerCase() : c));
    return { nombre: String(t.nombre || 'Sin nombre').trim().slice(0, 24) || 'Sin nombre',
      campo: t.campo.toLowerCase(), casco: t.casco.toLowerCase(), acento: t.acento.toLowerCase(),
      grados: lista(t.grados, GRADOS), bateria: lista(t.bateria, BATERIA) };
  }
  function completo(t) {
    const s = sanear(t), claro = lum(s.casco) > .35;
    const tintaCasco = tintaPara(s.casco);
    return { ...s, claro, tinta: tintaPara(s.campo), tintaCasco,
      plano: mezcla(s.casco, claro ? '#000000' : '#ffffff', claro ? .1 : .1),
      hueco: mezcla(s.casco, '#000000', claro ? .2 : .45),
      tintaAcento: tintaPara(s.acento) };
  }

  /* Un color por parte de la canción, sacado del propio tema: el coro lleva el acento y las demás
     los que más se distinguen entre sí, también en los LED. Si al tema no le alcanza, se completa con tonos puros. */
  const vivo = h => { const c = rgb(h), m = Math.max(...c, 1); return hex(c.map(x => x * 255 / m)); };        // el canal más alto a 255: así se ve en un LED
  const lab = h => {
    const [r, g, b] = rgb(h).map(x => x / 255).map(x => (x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4)), l = Math.cbrt(.4122 * r + .5363 * g + .0515 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b);
    return [.2105 * l + .7936 * m - .0041 * s, 1.978 * l - 2.4286 * m + .4506 * s, .0259 * l + .7828 * m - .8087 * s];
  };
  const lejos = (a, b) => { const x = lab(a), y = lab(b); return Math.hypot((x[0] - y[0]) * .7, x[1] - y[1], x[2] - y[2]); };
  const PUROS = ['#ff4030', '#ffb000', '#5dff3a', '#00e0b8', '#20a0ff', '#6a50ff', '#ff50e0', '#ffffff'];
  function partes(t) {
    const propios = [...new Set([...t.grados, ...t.bateria].map(vivo))], r = { coro: vivo(t.acento) }, usados = [r.coro], min = c => Math.min(...usados.map(u => lejos(u, c))), mejor = l => l.reduce((a, c) => (min(c) > min(a) ? c : a));
    for (const rol of ['verso', 'puente', 'pre', 'intro', 'final']) { let c = mejor(propios); if (min(c) < .13) c = mejor(PUROS); r[rol] = c; usados.push(c); }
    return { ...r, verso2: mezcla(r.verso, '#ffffff', .62), coro2: mezcla(r.coro, '#ffffff', .62) };
  }

  return { PRESETS, GRADOS, BATERIA, vivo, partes, lejos, completo, sanear, mezcla, rgb, hex, contraste, lum, tintaPara };
})();
if (typeof module !== 'undefined') module.exports = Temas;
