# Akai Fire Composer

Akai Fire virtual para componer por grados, con un coach que califica la armonía, la melodía y el ritmo de 0 a 100 y propone el siguiente cambio. Es un solo archivo HTML: se abre en Chrome y suena. Si tienes la Akai Fire física, la conectas y compones desde sus pads.

**[English instructions](#english)**

![Akai Fire Composer con una canción de techno sonando](docs/pantalla.png)

## Usarla

1. Abre **[omarrx14.github.io/akaifire-composer](https://omarrx14.github.io/akaifire-composer/)** en Chrome, en una computadora. No hay que instalar nada.
2. Para usar la Fire física, cierra FL Studio, conéctala por USB, haz clic en **Conectar Fire** y acepta el permiso MIDI.
3. Presiona PLAY.

### Descargarla

Así la puedes abrir sin internet:

1. En esta página, haz clic en el botón verde **Code** y luego en **Download ZIP**.
2. Descomprime el ZIP.
3. Abre `Akai Fire Composer.html` en Chrome.

El enlace y el archivo guardan sus presets por separado. Para pasarlos de uno a otro, usa **Presets > Exportar todos** e **Importar**.

### Aprenderla

Para aprenderla paso a paso, abre **Guía** en la app. Son nueve lecciones que se hacen tocando: lo que sigue parpadea en tu Fire y en la pantalla, y cada paso se marca solo cuando lo haces. También se pueden leer en [GUIA.md](GUIA.md).

La tabla **Qué hace cada control de tu Fire**, al final de la app, explica cada botón. Si la Fire no responde, abre `Prueba de la Fire.html`: revisa pads, luces, pantalla y perillas por separado.

Los presets y temas se guardan en el navegador. Desde el panel Presets puedes exportarlos a un archivo JSON como respaldo o para pasarlos a otra computadora.

## Qué trae

- **Ocho géneros:** Techno, Acid, House, Lo-fi Jazz, Invernadero, Trap, Drum & Bass y Clásica pura. Cada uno tiene su sonido, sus macros, su swing y su tema de color.
- **Coach:** calificación, sugerencias que se aplican con un botón, tensión por compás, conducción de voces y análisis del motivo.
- **Canción:** partes (intro, verso, coro y demás), siete formas, línea de tiempo en los pads y calificación de la canción completa.
- **Presets propios:** 64 lugares, uno por pad.
- **MIDI para FL Studio:** el loop o la canción completa, con marcadores y armadura.
- **Temas de color:** editables, también en las luces de la Fire.
- **Guía:** lecciones desde conectar la Fire hasta llevar tu canción a FL Studio.

## Código

No usa librerías. `node armar.js` junta `src/` en `Akai Fire Composer.html` y escribe `GUIA.md` a partir de las lecciones. Edita `src/` y vuelve a armar, porque esos dos archivos se sobrescriben.

| Archivo en `src/` | Qué hace |
| --- | --- |
| `teoria.js` | Escalas, acordes, ortografía de las notas, voces, géneros y progresiones |
| `coach.js` | Calificación de una frase, tensión, voces, motivo y sugerencias |
| `cancion.js` | Partes, formas, línea de tiempo y calificación de la canción |
| `sintesis.js`, `sonido.js` | Instrumentos de cada género, mezcla y reproducción |
| `midi.js` | Archivos MIDI |
| `presets.js`, `guardado.js` | Presets, y dónde se guardan |
| `oled.js`, `fire-midi.js` | Pantalla de la Fire y comunicación con ella por MIDI y SysEx |
| `temas.js`, `figura.js` | Colores, y los dibujos de la frase y la canción |
| `guia.js` | Lecciones: texto de cada paso, qué se enciende y cómo saber que ya se hizo |
| `app.js`, `index.html` | Pantalla, botones y todo lo que los une |

## Pruebas

```
npm test            # teoría, coach, canción, Fire, presets y MIDI; solo necesita Node
npm install
npm run test:app    # la app completa en Chrome, con una Fire simulada
```

Si Chrome no está en su lugar de siempre, indica la ruta en la variable `CHROME`.

En `pruebas/` también hay herramientas para medir el sonido (`audio.js`, `medir.py`, `partes.py`, `afinacion.js`), los tiempos (`tiempo.js`) y los MIDI (`midi_check.py`), y para tomar capturas (`ver.js`).

## Reglas del proyecto

- La interfaz y las notas van en español, con la ortografía de cada tonalidad: Si♭, no La♯.
- Todo se puede hacer desde los pads. La pantalla de la PC es para cambiar presets y ver el coach.
- El coach califica estructura, no gusto, y no castiga lo que el género pide.
- Clásica pura es pura: tríadas limpias, cadencias clásicas, pedal y arpegio. Sin jazz ni batería.

## Licencia

[MIT](LICENSE): puedes usarlo, modificarlo y compartirlo si conservas el aviso de autoría. Se comparte tal cual, sin garantía ni soporte.

Proyecto independiente, sin relación con Akai Professional ni con Image-Line. Akai, Fire y FL Studio son marcas de sus respectivos dueños y se mencionan solo para decir con qué funciona.

## English

Akai Fire Composer is a virtual Akai Fire for writing music by scale degree. A coach scores your harmony, melody and rhythm from 0 to 100 and suggests the next change. It is free, runs in the browser, and works with or without the hardware. The app itself is in Spanish for now.

**Use it**

1. Open [omarrx14.github.io/akaifire-composer](https://omarrx14.github.io/akaifire-composer/) in Chrome on a computer.
2. To use your Akai Fire, close FL Studio, plug it in by USB, click **Conectar Fire** (Connect Fire) and allow MIDI access.
3. Pick a genre with pads 9 to 16 of the top row, then press PLAY.

**Use it offline:** click the green **Code** button on this page, choose **Download ZIP**, unzip it, and open `Akai Fire Composer.html` in Chrome.

**Main controls**

| Control | What it does |
| --- | --- |
| STEP, NOTE, DRUM | Edit chords, melody or drums |
| PERFORM | Show the coach meters |
| BROWSER | Apply the coach's best suggestion |
| PATTERN/SONG | Turn your loop into a song |
| Four knobs, MODE | Genre macros; MODE switches to mixer and feel |
| SELECT | Turn to change the value; press to switch between key, scale, tempo and color theme |
| ALT, SHIFT + ALT | Undo, redo |
| SHIFT + BROWSER | Your presets |
| SHIFT + REC | Download the MIDI file |

**Bring it into FL Studio:** go to File > Import > MIDI file and keep **Create one channel per track** checked.

The **Guía** button opens nine hands-on lessons (in Spanish) where the next pad or button blinks on your Fire.

MIT license, provided as is, without support. Independent project, not affiliated with Akai Professional or Image-Line.
