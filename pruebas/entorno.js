// Lo que cambia de una computadora a otra: dónde está Chrome y dónde quedan los archivos que producen las pruebas
const fs = require('fs'), os = require('os'), path = require('path'), { pathToFileURL } = require('url'), LINUX = '/usr/bin/google-chrome';
// CHROME=/ruta/a/chrome para usar otro. Sin eso, el Chrome instalado
const chrome = process.env.CHROME ? { executablePath: process.env.CHROME } : fs.existsSync(LINUX) ? { executablePath: LINUX } : { channel: 'chrome' };
const temporal = (...p) => path.join(os.tmpdir(), 'fire-coach', ...p);
const carpeta = (...p) => { const c = temporal(...p); fs.rmSync(c, { recursive: true, force: true }); fs.mkdirSync(c, { recursive: true }); return c; };   // vacía y lista
const APP = path.join(__dirname, '../Akai Fire Composer.html'), dir = f => pathToFileURL(f).href;
module.exports = { chrome, temporal, carpeta, APP, dir };
