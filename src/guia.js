/* ───────────────────────────────────────────────────────────
   GUÍA: las instrucciones de la app, en lecciones que se hacen tocando.
   Cada paso trae su texto, lo que se enciende y cómo saber que ya lo hiciste.
   De aquí mismo sale GUIA.md, así que lo que se lee es lo que se practica.
   ───────────────────────────────────────────────────────────
   t  texto completo, con los controles entre **        o  versión corta para la pantalla de la Fire
   d  detalle    r  cómo se hace con el mouse           m  qué encender: { pads, b: botones, k: perillas, sel, el: parte de la página }
   h  (c, a, ev) => ¿ya lo hizo?  c: cómo está la app, a: cómo estaba al empezar el paso, ev: lo que acaba de tocar
   van  ['nota', 3]: hay que hacerlo varias veces, y dice cuántas van
   listo  no hay nada que detectar: se avanza con el botón Listo o presionando SELECT
   llega  si la app no está donde el paso la necesita, dice primero cómo llegar. Así la explicación de lo que ves se queda mientras lo ves
   juega  controles con los que se vale seguir probando: no pasa al siguiente hasta que los sueltas                       */
const Guia = (() => {
  const dif = k => (c, a) => String(c[k]) !== String(a[k]), mas = (k, n = 1) => (c, a) => c.s[k] >= a.s[k] + n, enModo = m => c => c.modo === m, enPad = m => (c, a, ev) => c.modo === m && !!ev && ev.t === 'pad';
  const fila = (f, de, a) => Array.from({ length: a - de + 1 }, (_, i) => (f - 1) * 16 + de - 1 + i), otros = (l, va) => l.filter((_, i) => i !== va);
  const NOTAS = fila(1, 1, 7), PERILLAS = [0, 1, 2, 3], SOLOS = ['solo1', 'solo2', 'solo3', 'solo4'], FLECHAS = ['arriba', 'abajo'];
  const ir = (si, o, x) => c => (si(c) ? null : { o, ...x }), los = (...l) => c => { for (const f of l) { const r = f(c); if (r) return r; } return null; };
  const LLEGA = {
    pads: ir(c => c.modo === 'armonia' || c.modo === 'melodia', 'Primero presiona STEP', { b: ['step'] }),
    armonia: ir(enModo('armonia'), 'Primero presiona STEP', { b: ['step'] }), melodia: ir(enModo('melodia'), 'Primero presiona NOTE', { b: ['note'] }), ritmo: ir(enModo('ritmo'), 'Primero presiona DRUM', { b: ['drum'] }),
    coach: ir(enModo('coach'), 'Primero presiona PERFORM', { b: ['perform'] }), tension: ir(enModo('tension'), 'Primero SHIFT + PERFORM', { b: ['shift', 'perform'] }),
    cancion: ir(c => c.modo === 'cancion' && c.cancion, 'Primero presiona PATTERN/SONG', { b: ['song'] }), presets: ir(enModo('presets'), 'Primero SHIFT + BROWSER', { b: ['shift', 'browser'] }),
    sonando: ir(c => c.suena, 'Primero presiona PLAY', { b: ['play'] }), tocaCancion: ir(c => c.tocaCancion, 'Primero presiona PLAY', { b: ['play'] }), grabando: ir(c => c.rec, 'Primero presiona REC', { b: ['rec'] }),
    macros: ir(c => c.banco === 'macros', 'Presiona MODE hasta ver Macros', { b: ['modo'] }), toque: ir(c => c.banco === 'toque', 'Presiona MODE hasta ver Toque', { b: ['modo'] }),
    tonalidad: ir(c => c.param === 0, 'Presiona SELECT hasta ver Tonalidad', { sel: true }), tempo: ir(c => c.param === 2, 'Presiona SELECT hasta ver Tempo', { sel: true }), tema: ir(c => c.param === 3, 'Presiona SELECT hasta ver Tema', { sel: true }),
  };

  // Casa, lejos, tensión y casa: tónica, subdominante, dominante y tónica, cuatro pasos cada una
  const FRASE = [0, 3, 4, 0].flatMap(d => [d, d, d, d]);
  // Mientras lo que va antes del cursor esté bien, se enciende el grado que sigue. Si no, primero el paso al que hay que regresar
  const siguienteAcorde = c => {
    const j = c.steps.findIndex((d, k) => d !== FRASE[k]), bien = j < 0 ? 16 : j, g = FRASE[c.sel], i = bien & ~3;
    return c.sel > bien ? { pads: [32 + i], o: `Regresa al paso ${i + 1}, en la fila 3` } : { pads: [g], b: c.sel % 4 ? [] : ['shift'], o: c.sel % 4 ? `Sigue con el grado ${g + 1}` : `SHIFT + grado ${g + 1}: llena 4 pasos` };
  };

  const LECCIONES = [
    { id: 'conectar', titulo: 'Conecta tu Fire', para: 'Para componer desde los pads de tu Akai Fire. Si vas a usar la app con el mouse, salta esta lección.',
      enClaude: [{ t: 'Dentro de Claude, esta página no puede usar MIDI. Para tocar con tu Fire, descarga el archivo **Akai Fire Composer.html** y ábrelo en Chrome: ahí está esta misma guía.', o: 'Para usar tu Fire, abre el archivo en Chrome', listo: true }],
      pasos: [
        { t: 'Cierra FL Studio. Windows deja que un solo programa a la vez use la Fire. Si necesitas FL abierto, apágala ahí en **Options > MIDI settings**.', o: 'Cierra FL Studio', listo: true, h: c => c.conectada },
        { t: 'Conecta la Fire por USB y haz clic en **Conectar Fire**, arriba a la derecha. Si Chrome pregunta si puede usar tus dispositivos MIDI, acepta.', o: 'Haz clic en Conectar Fire', d: 'Si Chrome recuerda el permiso, la próxima vez se conecta sola.', m: () => ({ el: '#conectar' }), h: c => c.conectada },
        { t: 'Toca cualquier pad de tu Fire. De aquí en adelante, lo que sigue parpadea en ella y su pantalla te dice qué hacer.', o: 'Toca cualquier pad. Lo que sigue va a parpadear así', m: () => ({ pads: [0, 15, 48, 63] }), h: (c, a, ev) => !!ev && ev.t === 'pad' && ev.fisico },
      ] },
    { id: 'loop', titulo: 'Tu primer loop', para: 'Elige un género, hazlo sonar y muévele con las perillas.', pasos: [
      { t: 'Toca un pad del 9 al 16 de la fila 1. Cada uno es un género con su loop, su sonido y sus colores. El 11, por ejemplo, es House.', o: 'Elige un género: pads 9 a 16 de la fila 1', d: 'Si tienes una canción sin guardar, la app te pide repetir el toque antes de quitarla.', llega: LLEGA.pads, m: () => ({ pads: fila(1, 9, 16) }), h: mas('genero'), juega: fila(1, 9, 16) },
      { t: 'Presiona **PLAY**.', o: 'Presiona PLAY', m: () => ({ b: ['play'] }), h: c => c.suena },
      { t: 'Gira las cuatro perillas. Son las macros del género, y la pantalla dice qué mueve cada una.', o: 'Gira las perillas: son las macros del género', r: 'Con el mouse, arrástralas hacia arriba o hacia abajo, o usa la rueda.', llega: los(LLEGA.sonando, LLEGA.macros), m: () => ({ k: PERILLAS }), h: dif('macros'), juega: ['perilla'] },
      { t: 'Gira **SELECT** para cambiar la tonalidad. Todo el loop se mueve, y las notas se escriben como van en esa tonalidad.', o: 'Gira SELECT: cambia la tonalidad', r: 'Con el mouse, arrástralo o usa la rueda. Un clic es como presionarlo.', llega: los(LLEGA.sonando, LLEGA.tonalidad), m: () => ({ sel: true }), h: dif('key'), juega: ['giro'] },
      { t: 'Presiona **SELECT** dos veces, hasta que la pantalla diga Tempo, y gíralo.', o: 'Gira SELECT: cambia el tempo', d: 'Al presionarlo recorres tonalidad, escala, tempo y tema de color.', llega: los(LLEGA.sonando, LLEGA.tempo), m: () => ({ sel: true }), h: dif('bpm'), juega: ['giro'] },
      { t: '**ALT** deshace lo último que hiciste. **SHIFT + ALT** lo rehace.', o: 'ALT deshace lo último. Presiónalo', m: () => ({ b: ['alt'] }), h: mas('deshacer') },
      { t: 'Presiona **SELECT** una vez más y gíralo: cambia el tema de color, en la pantalla y en los pads de tu Fire.', o: 'Gira SELECT: cambia el tema de color', d: 'En la PC, el panel **Temas** sirve para crear los tuyos.', llega: LLEGA.tema, m: () => ({ sel: true }), h: dif('tema'), juega: ['giro'] },
      { t: 'Presiona **STOP**.', o: 'Presiona STOP', m: () => ({ b: ['stop'] }), h: c => !c.suena },
    ] },
    { id: 'acordes', titulo: 'Acordes', para: 'La fila 3 son los 16 pasos de tu frase. Cada color es un grado de la escala.', pasos: [
      { t: 'Presiona **STEP** para entrar a Armonía y toca el primer pad de la fila 3. Es el paso 1: queda elegido, y es el que vas a escribir.', o: 'Toca el paso 1: primer pad de la fila 3', llega: LLEGA.armonia, m: () => ({ pads: [32] }), h: (c, a, ev) => enPad('armonia')(c, a, ev) && ev.id === 32 },
      { t: 'Mantén **SHIFT** y toca los grados 1, 4, 5 y 1 en la fila 1. Con SHIFT, cada toque llena 4 pasos.', o: 'SHIFT + grados 1, 4, 5 y 1', d: 'Sin SHIFT, cada toque escribe un paso y avanza. El pad 8 liga: repite el acorde anterior. **GRID ◄ ►** te mueve sin escribir.', r: 'Con el mouse, haz clic en **SHIFT** y luego en el pad. Vale para un toque.', llega: LLEGA.armonia, m: siguienteAcorde, h: (c, a) => mas('acorde')(c, a) && c.sel === 0 && String(c.steps) === String(FRASE) },
      { t: 'Presiona **PLAY** y escucha: empieza en casa, se aleja, aprieta y regresa. Eso hacen la tónica, la subdominante, la dominante y otra vez la tónica.', o: 'Escucha: casa, se aleja, aprieta y regresa', llega: LLEGA.sonando, listo: true },
      { t: 'Dale color. Los pads 1 a 5 de la fila 2 son tríada, séptima, novena, add9 y sus4. Prueba un par.', o: 'Dale color: pads 1 a 5 de la fila 2', llega: LLEGA.pads, m: c => ({ pads: otros(fila(2, 1, 5), c.color) }), van: ['color', 2], juega: fila(2, 1, 5) },
      { t: 'Los pads 6 a 8 de la fila 2 son las inversiones: el mismo acorde con otra nota en el bajo. Pasa por las tres.', o: 'Inversiones: pads 6 a 8 de la fila 2', llega: LLEGA.pads, m: c => ({ pads: otros(fila(2, 6, 8), c.inv) }), van: ['inv', 2], juega: fila(2, 6, 8) },
      { t: 'Los pads 9 a 16 de la fila 2 son progresiones ya hechas: épica, pop, jazz, andaluza, cadencia, groove, canon y pedal. Prueba un par.', o: 'Progresiones: pads 9 a 16 de la fila 2', llega: LLEGA.pads, m: () => ({ pads: fila(2, 9, 16) }), van: ['prog', 2], juega: fila(2, 9, 16) },
      { t: '**PATTERN ▲** y **▼** alargan o acortan la frase: los mismos 16 pasos en 1, 2 o 4 compases.', o: 'PATTERN ▲ o ▼: cuánto dura la frase', llega: LLEGA.pads, m: c => ({ b: c.bars === 4 ? ['abajo'] : c.bars === 1 ? ['arriba'] : FLECHAS }), h: dif('bars'), juega: FLECHAS },
    ] },
    { id: 'melodia', titulo: 'Melodía', para: 'Siete notas que siempre caen en la escala. Tú decides cuáles y cuándo.', pasos: [
      { t: 'Presiona **NOTE** y toca tres notas en la fila 1. Las que más brillan están en el acorde de ese paso. Las tenues son de paso, y también se valen. Cada una se escribe en el paso elegido de la fila 4, y el cursor avanza solo.', o: 'Toca tres notas en la fila 1', d: 'Para escribir en otro lado, toca primero ese paso en la fila 4. La pantalla dice si la nota es del acorde, de paso o si choca. Chocar no está prohibido: a veces es justo lo que quieres.', llega: LLEGA.melodia, m: c => ({ pads: c.delAcorde }), van: ['nota', 3], juega: NOTAS },
      { t: 'El pad 8 escribe un silencio. Una melodía también respira.', o: 'El pad 8 escribe un silencio', llega: LLEGA.melodia, m: () => ({ pads: [7] }), h: mas('silencio') },
      { t: 'Ahora en vivo. Presiona **REC** y **PLAY**, y toca notas al ritmo: cada una cae en el paso que va pasando.', o: 'Toca notas al ritmo: se graban', d: 'Mientras grabas, las que más brillan son las del acorde que está sonando.', llega: los(LLEGA.melodia, LLEGA.grabando, LLEGA.sonando), m: (c, a) => (c.s.grabada > a.s.grabada ? {} : { pads: NOTAS }), van: ['grabada', 4], juega: NOTAS },
      { t: 'Presiona **REC** otra vez para dejar de grabar.', o: 'REC otra vez: deja de grabar', m: () => ({ b: ['rec'] }), h: c => !c.rec },
      { t: '**SHIFT + PATTERN ▲** sube la melodía una octava. Con **▼**, la baja.', o: 'SHIFT + PATTERN: mueve la melodía una octava', m: c => ({ b: ['shift', c.oct > 0 ? 'abajo' : 'arriba'] }), h: dif('oct'), juega: FLECHAS },
    ] },
    { id: 'ritmo', titulo: 'Ritmo y toque', para: 'La batería, el swing y el volumen de cada capa.', pasos: [
      { t: 'Presiona **DRUM** y **PLAY**. Cada fila es un golpe: kick, caja, hats y percusión, de arriba abajo. Las columnas 1, 5, 9 y 13 son los tiempos. Toca pads para poner o quitar golpes.', o: 'Toca pads: pones y quitas golpes', d: 'En Clásica pura no hay batería: las filas son pedal, acento, arpegio y pulso. En Acid, la cuarta marca los acentos de la línea.', llega: los(LLEGA.ritmo, LLEGA.sonando), m: () => ({ pads: [50, 54, 58, 62] }), van: ['golpe', 3], juega: fila(1, 1, 64) },
      { t: 'Cada **SOLO** calla su fila. Presiónalo otra vez para que regrese.', o: 'SOLO 3 calla la fila 3. Presiónalo dos veces', llega: LLEGA.ritmo, m: () => ({ b: ['solo3'] }), van: ['solo', 2] },
      { t: 'Presiona **MODE** hasta ver **Toque** y gira la primera perilla: es el swing. Las otras tres son humano, acento y largo de las notas.', o: 'Gira la primera perilla: es el swing', d: 'En Clásica pura, la primera arpegia los acordes.', llega: los(LLEGA.sonando, LLEGA.toque), m: () => ({ k: [0] }), h: dif('toque'), juega: ['perilla'] },
      { t: 'Presiona **MODE** para regresar a las macros. Entre las dos está **Mezcla**: el volumen de la batería, el bajo, los acordes y la melodía.', o: 'MODE: regresa a las macros', m: () => ({ b: ['modo'] }), h: c => c.banco === 'macros' },
      { t: 'Regresa con **STEP** y presiona **SOLO 2** dos veces. Fuera de Ritmo, los SOLO apagan una capa completa: batería, bajo, acordes o melodía.', o: 'SOLO 2 quita el bajo. Presiónalo dos veces', llega: LLEGA.pads, m: () => ({ b: ['solo2'] }), van: ['solo', 2] },
    ] },
    { id: 'coach', titulo: 'El coach', para: 'Califica de 0 a 100 qué tan bien armado está tu loop. Mide estructura, no gusto.', pasos: [
      { t: 'Tu calificación está en la pantalla de la Fire, a la derecha, y en grande en la PC. Para ver trabajar al coach, vacía la melodía: **NOTE** y luego **SHIFT + STOP**.', o: 'SHIFT + STOP vacía la melodía', llega: LLEGA.melodia, m: () => ({ b: ['shift', 'stop'] }), h: c => c.melody.every(g => g < 0) },
      { t: 'Sin melodía, la calificación baja. Presiona **BROWSER**: aplica la sugerencia que más la sube. En la PC, **Siguiente movimiento** te explica por qué.', o: 'BROWSER aplica la mejor sugerencia', m: () => ({ b: ['browser'] }), h: (c, a) => mas('sugerencia')(c, a) || !c.sug },
      { t: 'Sigue presionando **BROWSER** hasta llegar a 85.', o: 'Sigue con BROWSER hasta llegar a 85', d: 'Cuando se apaga, el coach ya no tiene nada urgente que decirte.', m: () => ({ b: ['browser'] }), h: c => c.total >= 85 || !c.sug },
      { t: 'Presiona **PERFORM**: cada fila se vuelve un medidor. De arriba abajo son armonía, melodía, ritmo y género. Toca una fila para arreglar justo eso.', o: 'Un medidor por fila. Toca una para arreglarla', llega: LLEGA.coach, m: () => ({ pads: [0, 16, 32, 48] }), h: enPad('coach'), juega: fila(1, 1, 64) },
      { t: '**SHIFT + PERFORM** enseña la tensión: una columna por paso, más alta mientras más pide resolver. Toca la más alta para oír su acorde.', o: 'Toca la columna más alta y oye su acorde', llega: LLEGA.tension, m: c => ({ pads: [48 + c.tension.indexOf(Math.max(...c.tension))] }), h: enPad('tension'), juega: fila(1, 1, 64) },
      { t: 'En la PC, baja hasta **La frase por dentro**. Ahí ves qué voces se quedan en cada cambio, cuáles se mueven y cómo vuelve tu motivo.', o: 'En la PC, mira La frase por dentro', listo: true, m: () => ({ el: '#frase h2' }) },
      { t: 'Regresa con **STEP**.', o: 'Regresa con STEP', m: () => ({ b: ['step'] }), h: enModo('armonia') },
    ] },
    { id: 'cancion', titulo: 'De loop a canción', para: 'Tu loop se vuelve intro, verso, coro y final.', pasos: [
      { t: 'Presiona **PATTERN/SONG** para entrar a Canción y luego **BROWSER**: arma la forma más común de tu género, con tu loop intacto en la parte principal.', o: 'BROWSER arma la canción', llega: LLEGA.cancion, m: () => ({ b: ['browser'] }), h: c => c.modo === 'cancion' && c.cancion && c.orden.length > 0 },
      { t: 'Presiona **PLAY** y oye cómo entran y salen las capas. La fila 1 trae las partes (pads 1 a 8) y las formas (9 a 15). Las otras tres filas son la línea de tiempo.', o: 'Oye cómo entran y salen las capas', d: 'Si quieres otra forma, tócala: corta, pop, club, crece, AABA, ABA o rondó. El pad 16 pone o quita los rellenos entre partes.', llega: los(LLEGA.cancion, LLEGA.tocaCancion), listo: true },
      { t: 'Toca una parte en la fila 1. La pantalla dice cuál es, y queda elegida.', o: 'Elige una parte en la fila 1', llega: LLEGA.cancion, m: c => ({ pads: c.partes.filter(i => i !== c.parte) }), h: dif('parte'), juega: fila(1, 1, 8) },
      { t: 'Píntala: toca el primer pad apagado después del final. Cada pad son 4 compases.', o: 'Píntala: toca el primer pad apagado', llega: LLEGA.cancion, m: c => ({ pads: [16 + Math.min(47, c.orden.length)] }), h: (c, a) => c.orden.length > a.orden.length || c.orden.length >= 48 },
      { t: 'Tócalo otra vez y se quita.', o: 'Tócalo otra vez: se quita', llega: LLEGA.cancion, m: c => ({ pads: [15 + c.orden.length] }), h: (c, a) => c.orden.length < a.orden.length },
      { t: 'Mantén **SHIFT** y toca un pad de la línea de tiempo: la canción toca desde ahí.', o: 'SHIFT + pad de abajo: toca desde ahí', llega: LLEGA.cancion, m: c => ({ b: ['shift'], pads: [16 + (c.orden.length >> 1)] }), h: mas('desde') },
      { t: 'Para editar una parte, elígela y presiona **STEP**, **NOTE** o **DRUM**. Lo que escribas cambia solo esa parte.', o: 'STEP: edita la parte elegida', m: () => ({ b: ['step'] }), h: c => ['armonia', 'melodia', 'ritmo'].includes(c.modo) },
      { t: 'Con los **SOLO** le quitas capas nada más a esa parte. Así se hace una intro o un break.', o: 'SOLO: quita capas solo a esta parte', llega: LLEGA.pads, m: () => ({ b: SOLOS }), h: dif('capas'), juega: SOLOS },
      { t: 'Mantén **SHIFT** y gira una perilla: cambia solo esta parte. Sin SHIFT, las macros y la tonalidad mueven toda la canción.', o: 'SHIFT + perilla: cambia solo esta parte', llega: LLEGA.macros, m: () => ({ b: ['shift'], k: PERILLAS }), h: (c, a, ev) => !!ev && ev.t === 'perilla' && ev.shift && dif('macros')(c, a), juega: ['perilla'] },
      { t: '**PATTERN/SONG** regresa a la canción. Si lo presionas otra vez estando ahí, se repite solo la parte elegida.', o: 'PATTERN/SONG: regresa a la canción', m: () => ({ b: ['song'] }), h: enModo('cancion') },
    ] },
    { id: 'guardar', titulo: 'Guarda tus presets', para: 'Hay 64 lugares, uno por pad. Cada preset guarda el loop o la canción completa, con su tema y su mezcla.', pasos: [
      { t: 'Mantén **SHIFT** y presiona **BROWSER** para ver tus presets.', o: 'SHIFT + BROWSER: tus presets', m: () => ({ b: ['shift', 'browser'] }), h: enModo('presets') },
      { t: 'Mantén **SHIFT** y toca un pad apagado. Ahí queda guardado lo que estás tocando.', o: 'SHIFT + pad apagado: guarda ahí', d: 'Si el pad ya tiene otro preset, repite el toque para reemplazarlo.', llega: LLEGA.presets, m: c => ({ b: ['shift'], pads: [c.libre] }), h: (c, a) => mas('guardado')(c, a) || c.libre < 0 },
      { t: 'Sin SHIFT, un toque carga el preset. **BROWSER** te regresa a donde estabas.', o: 'BROWSER: regresa a donde estabas', m: () => ({ b: ['browser'] }), h: c => c.modo !== 'presets' },
      { t: 'En la PC, el panel **Presets** sirve para ponerles nombre, borrarlos y sacar una copia con **Exportar todos**. Si el que guardaste era de práctica, bórralo ahí con la ×.', o: 'En la PC, Presets les pone nombre', listo: true, m: () => ({ el: '#ver-presets' }) },
    ] },
    { id: 'fl', titulo: 'Llévala a FL Studio', para: 'El loop o la canción completa en MIDI, con cada instrumento en su pista.', pasos: [
      { t: 'Haz clic en **MIDI**, arriba. Elige si quieres toda la canción o solo una parte, y los acordes como suenan aquí o sostenidos.', o: 'En la PC, haz clic en MIDI', m: () => ({ el: '#ver-midi' }), h: c => c.panel === 'midi' },
      { t: 'Descárgalo con el botón, o desde la Fire con **SHIFT + REC**.', o: 'SHIFT + REC: descarga el MIDI', d: 'Desde la página de Claude llega en un ZIP: saca de ahí el .mid.', m: () => ({ b: ['shift', 'rec'], el: '#bajar-midi' }), h: mas('midi') },
      { t: 'En FL Studio entra a **File > Import > MIDI file**, elige el archivo y deja marcado **Create one channel per track**.', o: 'En FL: File, Import, MIDI file', listo: true },
      { t: 'Cada pista llega a su propio canal. Ponles tus instrumentos. La batería viene acomodada para **FPC**.', o: 'Ponle tus instrumentos a cada canal', d: 'En una canción, cada parte lleva un marcador con su nombre.', listo: true },
      { t: 'Para usar la Fire en FL otra vez, suéltala aquí: haz clic en **Fire conectada**.', o: 'Para usarla en FL, suéltala en la PC', listo: true, m: () => ({ el: '#conectar' }), h: (c, a) => a.conectada && !c.conectada },
    ] },
  ];

  for (const l of LECCIONES) for (const p of l.pasos) if (p.van) p.h = mas(...p.van);

  const FALLAS = [
    ['No se oye nada', 'Haz un clic en la página: Chrome no la deja sonar hasta que la tocas con el mouse. Revisa también el volumen y que ningún **SOLO** esté en rojo.'],
    ['Dice que otro programa está usando la Fire', 'Casi siempre es FL Studio. Ciérralo, o apaga ahí la Fire en **Options > MIDI settings**, y haz clic en **Reintentar**.'],
    ['Chrome no dio permiso de MIDI', 'Haz clic en el icono a la izquierda de la dirección, permite los dispositivos MIDI y conéctala otra vez.'],
    ['La Fire no responde', 'Desconecta el cable USB y vuelve a conectarlo. Si sigue igual, abre **Prueba de la Fire.html**: revisa pads, luces, pantalla y perillas por separado.'],
    ['Los pads hacen otra cosa', 'Estás en otro modo. **STEP** te regresa a Armonía desde cualquier lado.'],
    ['Cambié o borré algo sin querer', '**ALT** deshace, un cambio a la vez. Recuerda hasta 200.'],
    ['No encuentro mis presets', 'Se quedan donde los guardaste: el archivo y la página de Claude llevan cada uno los suyos. Pásalos de uno a otro con **Exportar todos** e **Importar**.'],
  ];

  const IDS = LECCIONES.map(l => l.id), leccion = id => LECCIONES.find(l => l.id === id), pasos = (l, enClaude) => (enClaude && l.enClaude) || l.pasos;
  const html = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  // Lo guardado puede venir de otra versión: se queda solo lo que sigue existiendo
  function sanear(x) {
    const d = x && typeof x === 'object' ? x : {}, lec = IDS.includes(d.lec) ? d.lec : null, n = lec ? leccion(lec).pasos.length : 0;
    return { hechas: IDS.filter(i => Array.isArray(d.hechas) && d.hechas.includes(i)), lec, paso: lec && Number.isInteger(d.paso) ? Math.max(0, Math.min(n, d.paso)) : 0, activa: !!lec && d.activa === true };
  }
  const markdown = () => `# Guía de Akai Fire Composer

Estas son las mismas lecciones que trae la app en el botón **Guía**. Ahí se hacen tocando: lo que sigue parpadea en tu Fire y cada paso se marca solo cuando lo haces.

Las filas de pads se cuentan de arriba abajo, y los pads de izquierda a derecha, del 1 al 16.

${LECCIONES.map((l, i) => `## ${i + 1}. ${l.titulo}\n\n${l.para}\n\n${l.pasos.map((p, k) => `${k + 1}. ${[p.t, p.d, p.r].filter(Boolean).join('\n   ')}`).join('\n')}`).join('\n\n')}

## Si algo no sale

${FALLAS.map(([q, r]) => `**${q}.** ${r}`).join('\n\n')}
`;

  return { LECCIONES, FALLAS, IDS, FRASE, leccion, pasos, html, sanear, markdown };
})();
if (typeof module !== 'undefined') module.exports = Guia;
