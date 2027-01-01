// Junta src/ en un solo HTML, sin minificar: node armar.js
const fs = require('fs'), path = require('path'), S = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');
const js = ['teoria.js', 'temas.js', 'coach.js', 'cancion.js', 'sintesis.js', 'sonido.js', 'midi.js', 'presets.js', 'guardado.js', 'oled.js', 'fire-midi.js', 'figura.js', 'guia.js', 'app.js']
  .map(f => `<script>\n${S(f).replace(/^if \(typeof module.*\n?/m, '').trim()}\n</script>`).join('\n');
if (/<\/script>[\s\S]*<\/script>/i.test(js.replace(/<script>[\s\S]*?\n<\/script>/g, ''))) throw new Error('etiqueta suelta');
fs.writeFileSync(path.join(__dirname, 'Akai Fire Composer.html'), S('index.html').replace('<!--GUIONES-->', () => js));
fs.writeFileSync(path.join(__dirname, 'GUIA.md'), require('./src/guia.js').markdown());
console.log('Akai Fire Composer.html', (fs.statSync(path.join(__dirname, 'Akai Fire Composer.html')).size / 1024).toFixed(0) + ' KB');
