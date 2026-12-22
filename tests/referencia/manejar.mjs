// Maneja la página como la usaría una persona: elige en los selectores, escribe o pega
// en los campos y envía el formulario. Lo usan generar.mjs (contra la herramienta
// original) y las pruebas (contra la actual).
//
// Si la interfaz cambia de ids, se cambia ESTE archivo; los .json de al lado, nunca.
import { readFile } from 'node:fs/promises';

export const RELOJ = '2026-05-14T10:30:00-05:00';
export const CONTEXTO = { locale: 'es-PE', timezoneId: 'America/Lima', viewport: { width: 1440, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'] };
export const CLAVES = { config: 'linky_sifrah_config', historial: 'linky_sifrah_history', borrador: 'linky_sifrah_draft', tema: 'linky_sifrah_theme' };

// Cómo responde la «web de destino» cuando la herramienta verifica la URL.
const CORS = { 'access-control-allow-origin': '*' };
const RESPUESTAS = {
  ok: r => r.fulfill({ status: 200, headers: CORS, body: 'ok' }),
  // Lo normal en un sitio sin CORS: HEAD falla y el GET no-cors vuelve opaco.
  opaca: r => (r.request().method() === 'HEAD' ? r.abort() : r.fulfill({ status: 200, body: 'ok' })),
  '404': r => r.fulfill({ status: 404, headers: CORS, body: '' }),
  '300': r => r.fulfill({ status: 300, headers: CORS, body: '' }),
  sinRed: r => r.abort(),
  colgada: () => {},
};

/** Abre la herramienta con el reloj fijo, sin red externa y con lo guardado que se pida. */
export async function abrir(page, base, { guardado = {}, reloj = RELOJ, destino = { modo: 'ok' } } = {}) {
  const origen = new URL(base).origin;
  await page.clock.setFixedTime(reloj);
  await page.route(u => u.origin !== origen && u.protocol.startsWith('http'), r => {
    const h = new URL(r.request().url()).hostname;
    if (/googleapis|gstatic|unpkg/.test(h)) return r.abort();
    return RESPUESTAS[destino.modo](r);
  });
  await page.goto(base);
  await page.evaluate(g => { localStorage.clear(); for (const [k, v] of Object.entries(g)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, guardado);
  await page.goto(base);
  await lista(page);
}
export const lista = page => page.waitForFunction(() => document.querySelectorAll('#ano option').length === 4 && document.querySelectorAll('#urlDestino option').length > 1);

const SELECTORES = ['urlDestino', 'division', 'plataforma', 'objetivo', 'audiencia', 'mes', 'ano'];
const ORDEN = ['urlDestino', 'urlCustom', 'division', 'plataforma', 'plataformaCustom', 'objetivo', 'audiencia', 'audienciaCustom', 'formato', 'tema', 'mes', 'ano', 'version'];

function llenarEnPagina({ entrada, orden }) {
  for (const id of orden) {
    const el = document.getElementById(id);
    if (el.classList.contains('hidden') || el.closest('.hidden')) continue; // una persona no llena lo que no ve
    el.value = entrada[id] ?? '';
    if (el.tagName !== 'SELECT') el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}
function enviarEnPagina({ orden, clave }) {
  const limpio = {};
  for (const id of orden) limpio[id] = document.getElementById(id).value;
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const largo = () => JSON.parse(localStorage.getItem(clave) || '[]').length;
  const antes = largo();
  document.getElementById('utmForm').requestSubmit();
  if (largo() === antes) {
    const error = document.querySelector('.toast-error')?.textContent;
    if (!error) throw new Error('No salió ni link ni mensaje de error');
    return { limpio, salida: { error } };
  }
  const u = JSON.parse(localStorage.getItem(clave))[0];
  const urlFinal = document.getElementById('resultText').textContent;
  if (urlFinal !== u.urlCompleta) throw new Error('El link mostrado no es el guardado en el historial');
  return { limpio, salida: { utm_source: u.utm_source, utm_medium: u.utm_medium, utm_campaign: u.utm_campaign, utm_content: u.utm_content, urlFinal } };
}

/** Llena los campos. modo «teclear» usa el teclado de verdad, tecla por tecla; si no, pega. */
export async function llenar(page, entrada) {
  const teclea = entrada.modo === 'teclear';
  const sinTexto = teclea ? { ...entrada, tema: '', formato: '', plataformaCustom: '', audienciaCustom: '', version: '' } : entrada;
  await page.evaluate(llenarEnPagina, { entrada: sinTexto, orden: ORDEN });
  if (!teclea) return;
  for (const id of ORDEN) {
    if (SELECTORES.includes(id) || id === 'urlCustom' || !entrada[id]) continue;
    if (!(await page.locator(`#${id}`).isVisible())) continue;
    await page.focus(`#${id}`);
    await page.keyboard.type(entrada[id]);
  }
  // Vuelve al inicio del tema y agrega texto en medio de lo ya escrito.
  if (entrada.temaAlInicio) { await page.focus('#tema'); await page.keyboard.press('Home'); await page.keyboard.type(entrada.temaAlInicio); }
}
export const enviar = page => page.evaluate(enviarEnPagina, { orden: ORDEN, clave: CLAVES.historial });

/** Corre los casos uno tras otro y devuelve [{limpio, salida}] en el mismo orden. */
export async function correr(page, base, casos, guardado = {}) {
  const res = [];
  for (let i = 0; i < casos.length; i++) {
    // Página nueva cada 40 casos: el historial se repinta entero en cada envío.
    if (i % 40 === 0) await abrir(page, base, { guardado });
    await llenar(page, casos[i]);
    res.push(await enviar(page));
  }
  return res;
}

/** Lo que muestra el historial: contadores y filas visibles. */
export const verHistorial = page => page.evaluate(() => ({
  contadores: Object.fromEntries(['total', 'branding', 'retail', 'ecom'].map(k => [k, document.getElementById(`${k}Count`).textContent])),
  filas: [...document.querySelectorAll('#utmList .utm-item')].map(e => ({
    campana: e.querySelector('.utm-campaign').firstChild.textContent.trim(),
    estado: e.querySelector('.url-status-badge')?.textContent ?? null,
    fecha: e.querySelector('.utm-date').textContent,
    url: e.querySelector('.utm-url').textContent,
  })),
  vacio: document.querySelector('#utmList .empty-state h3')?.textContent ?? null,
}));
export const filtrar = (page, f) => page.click(`#historyFilters [data-filter="${f}"]`);
export async function buscar(page, q) { await page.fill('#historySearch', q); await page.waitForTimeout(220); }

export async function descargar(page, tipo) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.click(`[data-action="export-${tipo}"]`)]);
  return { nombre: d.suggestedFilename(), datos: await readFile(await d.path()) };
}

/** Carga SheetJS en Node desde el archivo que usa la página. */
export async function cargarXLSX(ruta) {
  const modulo = { exports: {} };
  new Function('module', 'exports', 'require', await readFile(ruta, 'utf8'))(modulo, modulo.exports, undefined);
  return modulo.exports;
}
export function leerExcel(XLSX, datos) {
  const wb = XLSX.read(datos, { type: 'buffer', cellStyles: true });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const tabla = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '', blankrows: true });
  return { hojas: wb.SheetNames, rango: ws['!ref'], anchos: ws['!cols'].map(c => Math.round(c.width ?? c.wch)), tabla };
}
