// Abre y maneja la interfaz actual. Lo comparten las pruebas.
import { readFileSync } from 'node:fs';
export const leer = n => JSON.parse(readFileSync(new URL(`./referencia/${n}.json`, import.meta.url), 'utf8'));
export const RELOJ = '2026-05-14T10:30:00-05:00'; // el mismo de la referencia
export const CLAVES = { config: 'linky_sifrah_config', historial: 'linky_sifrah_history', borrador: 'linky_sifrah_draft', tema: 'linky_sifrah_theme' };
const SITIO = new URL(process.env.BASE_URL || 'http://localhost').hostname; // lo demás de la red se simula
const CORS = { 'access-control-allow-origin': '*' };
export const RESPUESTAS = {
  ok: r => r.fulfill({ status: 200, headers: CORS, body: 'ok' }),
  opaca: r => (r.request().method() === 'HEAD' ? r.abort() : r.fulfill({ status: 200, body: 'ok' })),
  404: r => r.fulfill({ status: 404, headers: CORS, body: '' }),
  300: r => r.fulfill({ status: 300, headers: CORS, body: '' }),
  sinRed: r => r.abort(),
};
/** guardado: { clave: valor }, como lo dejó una versión anterior. */
export async function abrir(page, { guardado = {}, reloj = RELOJ, destino = 'ok', ruta = '/' } = {}) {
  await page.clock.setFixedTime(reloj);
  await page.route(u => /^https?:$/.test(u.protocol) && u.hostname !== SITIO, r => RESPUESTAS[destino](r));
  await page.addInitScript(g => { if (sessionStorage.puesto) return; sessionStorage.puesto = 1; for (const [k, v] of Object.entries(g)) localStorage.setItem(k, v); },
    Object.fromEntries(Object.entries(guardado).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])));
  await page.goto(ruta); await page.waitForFunction(() => window.linky);
}
export const guardado = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem(k)), CLAVES[k]);
export const elegir = (page, grupo, id) => page.check(`#${grupo} input[value="${id}"]`, { force: true });
export async function escribir(page, cb, texto) { await page.fill(`#${cb}-i`, ''); await page.locator(`#${cb}-i`).pressSequentially(texto); await page.keyboard.press('Tab'); }
/** Una pieza completa de Ecommerce, escrita a mano. */
export async function pieza(page, { url = 'https://sifrah.com/', division = 'ecom', plat = 'facebook', obj = 'conv', aud = 'lal', fmt = 'carrusel', tema = 'aretes luna', ver = '' } = {}) {
  await escribir(page, 'cbUrl', url); await elegir(page, 'segDiv', division); await elegir(page, 'segPlat', plat); await elegir(page, 'segObj', obj);
  if (division === 'ecom') await escribir(page, 'cbAud', aud); await escribir(page, 'cbFmt', fmt); await escribir(page, 'cbTema', tema); await page.fill('#fVer', ver);
}
export const link = page => page.locator('#url').innerText();
export async function bajar(page, id) { const [d] = await Promise.all([page.waitForEvent('download'), page.click(id)]); return { nombre: d.suggestedFilename(), buf: Buffer.concat(await (await d.createReadStream()).toArray()) }; }
