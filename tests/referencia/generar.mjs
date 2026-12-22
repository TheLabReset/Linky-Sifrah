// Congela lo que hace la herramienta ORIGINAL (commit fba2d62): la referencia de tests/.
// NO se regenera desde una versión posterior: el equipo y el cliente aprobaron estos links.
//
// Cómo recrearla:
//   git worktree add /tmp/linky-original fba2d62
//   python3 -m http.server 4591 --directory /tmp/linky-original &
//   node tests/referencia/generar.mjs http://localhost:4591/
//   git diff --stat tests/referencia     (debe salir vacío)
//   git worktree remove /tmp/linky-original
//
// Necesita `playwright` (local o global con NODE_PATH="$(npm root -g)").
// XLSX_LIB: ruta a xlsx.full.min.js (por defecto public/vendor/). El botón Excel del
// original falla siempre porque importa 'xlsx' sin resolver; aquí se le resuelve ese
// import con la librería local y se ejecuta SU armado de filas, sin tocar su código.
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as M from './manejar.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2];
if (!base) throw new Error('Uso: node tests/referencia/generar.mjs <url de la herramienta original>');
const aqui = fileURLToPath(new URL('.', import.meta.url));
const libXLSX = process.env.XLSX_LIB || fileURLToPath(new URL('../../public/vendor/xlsx.full.min.js', import.meta.url));
const guardar = (n, v) => writeFile(aqui + n, v + '\n');

// ---------- casos ----------
const DIV = ['branding', 'retail', 'ecom'];
const PLAT = ['facebook', 'google', 'tiktok', 'youtube', 'custom'];
const OBJ = ['alc', 'rpr', 'traf', 'conv'];
const AUD = ['lal', 'bbdd', 'advantage', 'intereses', 'rmkt', 'custom'];
const FMT = ['carrusel', 'video', 'reel', 'estatico', 'collection', 'ppl', 'link', 'story', 'imagen', 'Video Vertical'];
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'set', 'oct', 'nov', 'dic'];
const ANO = ['2025', '2026', '2027', '2028'];
const URLS = ['https://sifrah.com/', 'https://sifrah.com/pages/nuestras-tiendas', 'https://sifrah.com/collections/nueva-coleccion', 'https://sifrah.com/collections/bisuteria', 'https://sifrah.com/collections/bolsos-y-carteras-para-mujer', 'https://sifrah.com/collections/accesorios-de-cabello', 'https://sifrah.com/collections/ofertas-sifrah'];
const BASE = { urlDestino: URLS[0], division: 'branding', plataforma: 'facebook', objetivo: 'alc', formato: 'video', tema: 'aretes luna', mes: 'may', ano: '2026', version: '' };
const ECOM = { ...BASE, division: 'ecom', objetivo: 'conv', audiencia: 'lal' };
const casos = [];
const caso = (grupo, e) => casos.push({ grupo, entrada: { modo: 'pegar', ...e } });

// 1. Producto completo división × plataforma × objetivo × audiencia × versión.
let n = 0;
for (const division of DIV) for (const plataforma of PLAT) for (const objetivo of OBJ) for (const audiencia of division === 'ecom' ? AUD : [null]) for (const version of ['', String(1 + n % 9)]) {
  caso('combinaciones', { ...BASE, urlDestino: URLS[n % 7], division, plataforma, ...(plataforma === 'custom' && { plataformaCustom: 'Pinterest Ads' }), objetivo,
    ...(audiencia && { audiencia }), ...(audiencia === 'custom' && { audienciaCustom: 'Prospecting Frío' }), formato: FMT[n % 10], tema: ['aretes luna', 'Colección Otoño', '2x1 pulseras'][n % 3], mes: MES[n % 12], ano: ANO[(n >> 2) % 4], version });
  n++;
}
// 2. División × mes × año.
for (const division of DIV) for (const mes of MES) for (const ano of ANO) caso('mes-y-año', { ...(division === 'ecom' ? ECOM : BASE), division, mes, ano });
// 3. División × formato × versión.
for (const division of DIV) for (const formato of FMT) for (const version of ['', '3']) caso('formatos', { ...(division === 'ecom' ? ECOM : BASE), division, formato, version });
// 4. Textos difíciles, en cada campo libre.
const TEXTOS = ['Colección Niñas Otoño', 'PIÑATA de cumpleaños', 'ÁÉÍÓÚ áéíóú Üü Ññ Çç', '  espacios   al   borde  ', 'tab\ty  espacio duro', '🔥 30% OFF — Verano!', '💚love💚', '❤️ San Valentín ❤️', '👩‍👧 mamá e hija', 'guion–corto—largo', 'a - b -- c --- d', '-inicio y fin-', '---', '-', ' ', '%%%', '🔥', '“comillas” ‘simples’ "rectas" \'otras\'', '¿qué? ¡wow!', 'con_guion_bajo', 'punto.com/ruta?x=1&y=2#z', 'MAYÚSCULAS', '2x1', '50', 'niño', 'mañana', 'œuvre ß ø æ', 'İstanbul', 'ﬁn', 'ｆｕｌｌ', '日本語 joyas', 'Привет', 'm² 3½ ①', '<script>alert(1)</script>', 'a+b=c', '1.5 kg', 'ene-26', 'x'.repeat(120)];
for (const t of TEXTOS) {
  caso('textos', { ...BASE, tema: t });
  caso('textos', { ...BASE, tema: t, version: '2' });
  caso('textos', { ...BASE, formato: t });
  caso('textos', { ...BASE, plataforma: 'custom', plataformaCustom: t });
  caso('textos', { ...ECOM, audiencia: 'custom', audienciaCustom: t });
  caso('textos-teclado', { ...ECOM, modo: 'teclear', plataforma: 'custom', plataformaCustom: 'Pinterest', formato: 'Reel', tema: t });
}
for (const temaAlInicio of ['Súper ', '¡Ñandú! ', '🔥 ', '- ']) caso('textos-teclado', { ...BASE, modo: 'teclear', tema: 'aretes luna', temaAlInicio });
// 5. URL.
const PERSONALIZADAS = ['https://sifrah.com', 'http://sifrah.com', 'HTTPS://SIFRAH.COM/Collections/Aretes', 'https://www.sifrah.com/products/aro', 'https://sifrah.com/collections/aretes/', 'https://sifrah.com/?', 'https://sifrah.com/#', 'https://sifrah.com/?color=rojo', 'https://sifrah.com?color=rojo', 'https://sifrah.com/?q=aro%20luna&x=a+b', 'https://sifrah.com/?q=año nuevo', 'https://sifrah.com/colección/niña', 'https://sifrah.com/a b', 'https://sifrah.com/#tiendas', 'https://sifrah.com/?a=1#tiendas', 'https://sifrah.com/#/ruta?utm_source=x', 'https://sifrah.com/?utm_source=viejo&utm_medium=cpc&utm_campaign=c&utm_content=k&utm_term=t', 'https://sifrah.com/?a=1&utm_source=viejo&b=2#x', 'https://sifrah.com/?utm_id=123&utm_source_platform=meta', 'https://sifrah.com/?UTM_SOURCE=mayus', 'https://sifrah.com/?utm_source=a&utm_source=b', 'https://sifrah.com/?variant=1&variant=2', 'https://sifrah.com/?fbclid=abc&vacio=&suelto', 'https://sifrah.com/?a=%C3%B1&b=~!*()\'', 'https://sifrah.com:443/x', 'https://sifrah.com:8080/x', 'https://sifrah.com/a/../b', '  https://sifrah.com/espacios  ', 'https://sífrah.com/', 'https://usuario:clave@sifrah.com/', 'https://localhost', 'https://sifrah', 'sifrah.com', 'www.sifrah.com', 'ftp://sifrah.com', 'https://', 'http://?', 'https:/sifrah.com', 'https:// sifrah.com', 'javascript:alert(1)', ''];
for (const u of PERSONALIZADAS) { caso('urls', { ...BASE, urlDestino: 'custom', urlCustom: u }); caso('urls', { ...ECOM, urlDestino: 'custom', urlCustom: u, version: '1' }); }
for (const u of URLS) for (const division of DIV) caso('urls', { ...(division === 'ecom' ? ECOM : BASE), division, urlDestino: u });
// 6. Versión: lo que el campo numérico deja pasar.
for (const v of ['0', '00', '01', '007', '1', '99', '100', '-1', '-0', '1.5', '1,5', '.5', '1e1', '1e', '+1', 'abc', ' 2 ', '12345678901234567890']) for (const modo of ['pegar', 'teclear']) caso('version', { ...BASE, modo, version: v });
// 7. Rarezas que se conservan.
caso('rarezas', { ...ECOM, plataforma: 'custom', plataformaCustom: '---', audiencia: 'custom', audienciaCustom: '---', formato: '---', tema: '---', version: '0' });
caso('rarezas', { ...BASE, audiencia: 'lal' });
caso('rarezas', { ...ECOM, plataforma: 'custom', plataformaCustom: 'facebook' });
// 8. Validaciones: cada campo faltante, y todo vacío (importa el orden).
for (const k of ['urlDestino', 'division', 'plataforma', 'objetivo', 'audiencia', 'formato', 'tema', 'mes', 'ano']) caso('validaciones', { ...ECOM, [k]: '' });
caso('validaciones', { ...ECOM, plataforma: 'custom', plataformaCustom: '' });
caso('validaciones', { ...ECOM, audiencia: 'custom', audienciaCustom: '' });
caso('validaciones', { modo: 'pegar' });

// ---------- corrida ----------
const navegador = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
// Cada página en su propio contexto: si comparten localStorage, se pisan el historial.
const nueva = async () => {
  const ctx = await navegador.newContext(M.CONTEXTO);
  // Ids reproducibles: el original usa Math.random en uid().
  await ctx.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; });
  return ctx.newPage();
};
const leer = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), M.CLAVES[k]);
const quieta = page => page.waitForTimeout(500); // el borrador se guarda 400 ms después

// Config personalizada, armada desde Ajustes.
let page = await nueva();
await M.abrir(page, base);
if (!/Sifrah/.test(await page.title())) throw new Error(`En ${base} no está Linky Sifrah: ${await page.title()}`); // puerto ocupado por otra cosa
await page.click('[data-action="open-config"]');
await page.click('[data-action="show-add-url-form"]');
await page.fill('#newUrlLabel', 'Aretes de prueba'); await page.fill('#newUrlValue', 'https://sifrah.com/collections/aretes-de-prueba?orden=nuevo'); await page.click('[data-action="save-new-url"]');
await page.click('[data-tab="audiencias"]'); await page.click('[data-action="show-add-audience-form"]');
await page.fill('#newAudLabel', 'Performance Max'); await page.fill('#newAudValue', 'P Max Perú'); await page.click('[data-action="save-new-audience"]');
await page.click('[data-tab="formatos"]'); await page.click('[data-action="show-add-formato-form"]');
await page.fill('#newFormato', 'Vídeo Vertical'); await page.click('[data-action="save-new-formato"]');
await page.click('[data-action="delete-formato"][data-formato="ppl"]'); await page.click('[data-action="confirm-accept"]');
await page.waitForTimeout(100);
const config = await leer(page, 'config');

const casosConfig = [
  { ...ECOM, modo: 'pegar', urlDestino: config.urls.at(-1).url, audiencia: config.audiencias.at(-1).value, formato: config.formatos.at(-1) },
  { ...BASE, modo: 'pegar', urlDestino: config.urls.at(-1).url, formato: 'ppl', version: '4' },
].map(entrada => ({ grupo: 'con-config', entrada }));

// Borradores: se escriben, se recarga y se genera.
const borradores = [];
for (const [nombre, entrada] of Object.entries({
  personalizado: { ...ECOM, urlDestino: 'custom', urlCustom: 'https://sifrah.com/products/aro-de-prueba?color=oro', plataforma: 'custom', plataformaCustom: 'Pinterest', audiencia: 'custom', audienciaCustom: 'Clientas VIP', formato: 'Reel', tema: 'Día de la madre', mes: 'jul', ano: '2027', version: '2' },
  deCatalogo: { ...BASE, division: 'retail', plataforma: 'tiktok', objetivo: 'traf', mes: 'dic', ano: '2025' },
  aMedias: { formato: 'story', tema: 'pulseras-', mes: 'may', ano: '2026' },
})) {
  page = await nueva(); await M.abrir(page, base);
  await M.llenar(page, entrada); await quieta(page);
  const guardado = await leer(page, 'borrador');
  await page.reload(); await M.lista(page);
  borradores.push({ nombre, guardado, ...(await M.enviar(page)) });
  await page.close();
}

// Historial de ejemplo: ocho links de días distintos, uno por estado de verificación.
page = await nueva();
const destino = { modo: 'ok' };
await M.abrir(page, base, { destino, reloj: '2026-04-02T09:05:00-05:00' });
const EJEMPLO = [
  ['2026-04-02T09:05:00-05:00', 'ok', { ...BASE, formato: 'video', tema: 'Lanzamiento de prueba', mes: 'abr' }],
  ['2026-04-02T09:12:30-05:00', 'opaca', { ...BASE, plataforma: 'youtube', objetivo: 'rpr', formato: 'video', tema: 'Lanzamiento de prueba', mes: 'abr', version: '2' }],
  ['2026-04-15T16:40:00-05:00', 'opaca', { ...BASE, urlDestino: URLS[1], division: 'retail', plataforma: 'tiktok', objetivo: 'traf', formato: 'estatico', tema: '30% off ficticio', mes: 'abr' }],
  ['2026-04-30T20:15:09-05:00', '404', { ...BASE, urlDestino: 'custom', urlCustom: 'https://sifrah.com/collections/no-existe?color=rojo&talla="m"#fotos', division: 'retail', formato: 'carrusel', tema: 'Colección inventada', mes: 'may' }],
  ['2026-05-04T11:00:00-05:00', 'sinRed', { ...ECOM, urlDestino: URLS[2], formato: 'carrusel', tema: 'aretes luna', version: '1' }],
  ['2026-05-04T11:01:00-05:00', '300', { ...ECOM, urlDestino: URLS[2], audiencia: 'rmkt', formato: 'carrusel', tema: 'aretes luna', version: '2' }],
  ['2026-05-10T23:59:59-05:00', 'opaca', { ...ECOM, urlDestino: URLS[6], plataforma: 'custom', plataformaCustom: 'Pinterest', audiencia: 'custom', audienciaCustom: 'Clientas VIP', formato: 'collection', tema: 'Día de la madre' }],
  ['2026-05-14T10:20:00-05:00', 'colgada', { ...ECOM, plataforma: 'google', audiencia: 'bbdd', formato: 'imagen', tema: 'última pieza' }],
];
for (const [reloj, modo, entrada] of EJEMPLO) {
  destino.modo = modo;
  await page.clock.setFixedTime(reloj);
  await M.llenar(page, entrada); await M.enviar(page);
  if (modo !== 'colgada') await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))[0].urlStatus.status !== 'checking', M.CLAVES.historial);
}
const historial = await leer(page, 'historial');
// Un destino que no contesta termina en error de tiempo a los 8 s.
await page.waitForFunction(k => JSON.parse(localStorage.getItem(k))[0].urlStatus.status !== 'checking', M.CLAVES.historial, { timeout: 12000 });
const estados = Object.fromEntries([...historial.map((u, i) => [EJEMPLO[EJEMPLO.length - 1 - i][1], u.urlStatus]), ['colgada', (await leer(page, 'historial'))[0].urlStatus]]);
await page.close();

// Vista del historial y descargas.
page = await nueva();
await page.route(base, async r => { const f = await r.fetch(); await r.fulfill({ response: f, body: (await f.text()).replace('<head>', '<head><script type="importmap">{"imports":{"xlsx":"/__xlsx.mjs"}}</script>') }); });
await page.route('**/__xlsx.mjs', async r => r.fulfill({ contentType: 'text/javascript', body: await readFile(libXLSX, 'utf8') + '\nexport const utils = XLSX.utils, writeFile = XLSX.writeFile;' }));
await M.abrir(page, base, { guardado: { [M.CLAVES.historial]: historial } });
const vistas = { historial: await M.verHistorial(page), estados, filtros: {}, busquedas: {} };
const urls = v => v.filas.map(f => f.url);
for (const f of ['branding', 'retail', 'ecom', 'all']) { await M.filtrar(page, f); vistas.filtros[f] = urls(await M.verHistorial(page)); }
for (const q of ['lanzamiento', 'LUNA', '  luna  ', 'rmkt', 'conv', 'pinterest', 'día', 'dia', 'no-existe', 'tiktok', 'alcance', 'zzz']) { await M.buscar(page, q); vistas.busquedas[q] = urls(await M.verHistorial(page)); }
await M.filtrar(page, 'ecom'); await M.buscar(page, 'video'); vistas.busquedas['ecom + video'] = { ...(await M.verHistorial(page)), contadores: undefined };
await M.buscar(page, '');
const csv = await M.descargar(page, 'csv');
const excel = await M.descargar(page, 'excel');
const XLSX = await M.cargarXLSX(libXLSX);
const descargas = { reloj: M.RELOJ, csv: { nombre: csv.nombre, texto: csv.datos.toString('utf8') }, excel: { nombre: excel.nombre, ...M.leerExcel(XLSX, excel.datos) } };
await page.close();

// Links, en paralelo.
const partes = 6, tam = Math.ceil(casos.length / partes);
await Promise.all(Array.from({ length: partes }, async (_, p) => {
  const trozo = casos.slice(p * tam, (p + 1) * tam), pg = await nueva();
  (await M.correr(pg, base, trozo.map(c => c.entrada))).forEach((r, i) => Object.assign(trozo[i], r));
  await pg.close();
}));
page = await nueva();
(await M.correr(page, base, casosConfig.map(c => c.entrada), { [M.CLAVES.config]: config })).forEach((r, i) => Object.assign(casosConfig[i], r));
await navegador.close();

const todos = [...casos, ...casosConfig];
await guardar('links.json', '[\n' + todos.map(c => JSON.stringify(c)).join(',\n') + '\n]');
await guardar('config.json', JSON.stringify(config, null, 2));
await guardar('historial.json', JSON.stringify(historial, null, 2));
await guardar('borrador.json', JSON.stringify(borradores, null, 2));
await guardar('vistas.json', JSON.stringify(vistas, null, 2));
await guardar('descargas.json', JSON.stringify(descargas, null, 2));
const cuenta = {}; todos.forEach(c => { cuenta[c.grupo] = (cuenta[c.grupo] || 0) + 1; });
console.log(todos.length, 'casos', cuenta, '· con error:', todos.filter(c => c.salida.error).length);
