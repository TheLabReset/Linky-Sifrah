// Servidor estático para las pruebas. Aplica las cabeceras de netlify.toml
// (cada bloque [[headers]] por su ruta) y responde 404 si el archivo no existe.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const toml = await readFile(new URL('../netlify.toml', import.meta.url), 'utf8');
const reglas = toml.split('[[headers]]').slice(1).map(b => {
  const pares = [...b.matchAll(/^\s*([A-Za-z-]+)\s*=\s*"(.*)"\s*$/gm)].map(m => [m[1], m[2]]);
  const ruta = pares.find(p => p[0] === 'for')[1];
  return { re: new RegExp('^' + ruta.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'), cab: Object.fromEntries(pares.filter(p => p[0] !== 'for')) };
});
const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const port = Number(process.env.PORT || 4273);

createServer(async (req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const cab = Object.assign({}, ...reglas.filter(r => r.re.test(ruta)).map(r => r.cab));
  try {
    if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = normalize(join(root, ruta));
    if (!archivo.startsWith(root)) { res.writeHead(403); return res.end(); }
    if (!(await stat(archivo)).isFile()) throw 0;
    const datos = await readFile(archivo);
    res.writeHead(200, { ...cab, 'Content-Type': TIPOS[extname(archivo)] || 'application/octet-stream' });
    res.end(datos);
  } catch { res.writeHead(404, cab); res.end('No encontrado'); }
}).listen(port, () => console.log(`Linky Sifrah en http://localhost:${port}`));
