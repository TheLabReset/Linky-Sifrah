// Lo demás que no puede cambiar: datos guardados, descargas, Limpiar y qué archivos se publican.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as M from './referencia/manejar.mjs';

const leer = n => JSON.parse(readFileSync(new URL(`./referencia/${n}.json`, import.meta.url), 'utf8'));
const historial = leer('historial'), config = leer('config'), vistas = leer('vistas'), descargas = leer('descargas');
const conHistorial = { guardado: { [M.CLAVES.historial]: historial } };
const urls = v => v.filas.map(f => f.url);

test('un historial guardado se ve igual: filas, contadores, filtros y búsqueda', async ({ page, baseURL }) => {
  await M.abrir(page, baseURL + '/', conHistorial);
  expect(await M.verHistorial(page)).toEqual(vistas.historial);
  for (const [f, esperado] of Object.entries(vistas.filtros)) { await M.filtrar(page, f); expect(urls(await M.verHistorial(page)), f).toEqual(esperado); }
  for (const [q, esperado] of Object.entries(vistas.busquedas)) {
    if (!Array.isArray(esperado)) continue;
    await M.buscar(page, q); expect(urls(await M.verHistorial(page)), q).toEqual(esperado);
  }
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)), M.CLAVES.historial)).toEqual(historial);
});

test('una configuración guardada se conserva y aparece en el formulario', async ({ page, baseURL }) => {
  await M.abrir(page, baseURL + '/', { guardado: { [M.CLAVES.config]: config, [M.CLAVES.tema]: 'ocean' } });
  const op = s => page.locator(s).evaluateAll(l => l.map(o => o.value).filter(v => v && v !== 'custom'));
  expect(await op('#urlDestino option')).toEqual(config.urls.map(u => u.url));
  expect(await op('#audiencia option')).toEqual(config.audiencias.map(a => a.value));
  expect(await op('#formatList option')).toEqual(config.formatos);
  expect(await page.evaluate(k => JSON.parse(localStorage.getItem(k)), M.CLAVES.config)).toEqual(config);
  expect(await page.getAttribute('html', 'data-theme')).toBe('ocean');
});

test('CSV idéntico al original', async ({ page, baseURL }) => {
  await M.abrir(page, baseURL + '/', conHistorial);
  const d = await M.descargar(page, 'csv');
  expect({ nombre: d.nombre, texto: d.datos.toString('utf8') }).toEqual(descargas.csv);
});

test('Excel: se descarga, abre y trae hoja, columnas, valores y anchos correctos', async ({ page, baseURL }) => {
  await M.abrir(page, baseURL + '/', conHistorial);
  const d = await M.descargar(page, 'excel');
  const XLSX = await M.cargarXLSX(fileURLToPath(new URL('../public/vendor/xlsx.full.min.js', import.meta.url)));
  expect({ nombre: d.nombre, ...M.leerExcel(XLSX, d.datos) }).toEqual(descargas.excel);
});

test('Limpiar: mes y año actuales, nada condicional a la vista y sin borrador', async ({ page, baseURL }) => {
  await M.abrir(page, baseURL + '/');
  await M.llenar(page, { urlDestino: 'custom', urlCustom: 'https://sifrah.com/x', division: 'ecom', plataforma: 'custom', plataformaCustom: 'pin', objetivo: 'conv', audiencia: 'custom', audienciaCustom: 'vip', formato: 'reel', tema: 'aro', mes: 'dic', ano: '2027', version: '2' });
  await M.enviar(page);
  // Escribir y limpiar al instante: el borrador pendiente no debe revivir.
  await page.evaluate(() => {
    const t = document.getElementById('tema'); t.value = 'otro'; t.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[data-action="reset-form"]').click();
  });
  const v = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#utmForm select, #utmForm input')].map(e => [e.id, e.value])));
  expect(v).toEqual({ urlDestino: '', urlCustom: '', division: '', plataforma: '', plataformaCustom: '', medium: '', objetivo: '', audiencia: '', audienciaCustom: '', formato: '', tema: '', mes: 'may', ano: '2026', version: '' });
  for (const id of ['urlCustom', 'plataformaCustom', 'audienciaGroup', 'audienciaCustom', 'resultContainer']) await expect(page.locator(`#${id}`)).toBeHidden();
  await page.waitForTimeout(700);
  expect(await page.evaluate(k => localStorage.getItem(k), M.CLAVES.borrador)).toBe(null);
});

test('lo privado y lo que no existe da 404; las cabeceras de caché son las esperadas', async ({ request }) => {
  for (const r of ['UTMs%20Sifrah%20BASES.xlsx', 'docs/cliente/UTMs%20Sifrah%20BASES.xlsx', 'README.md', 'package.json', 'netlify.toml', 'docs/inventario.md', 'test-fonts.html', 'linky-sifrah-mvp-v2.html', 'super-prompt-implementacion-linky-sifrah.md', 'Identidad%20Visual%20Reset.md', 'tests/referencia/links.json', 'no-existe'])
    expect((await request.get('/' + r)).status(), r).toBe(404);
  const cc = async r => { const x = await request.get(r); expect(x.status(), r).toBe(200); expect(x.headers()['x-frame-options']).toBe('DENY'); return x.headers()['cache-control'].replace(/\s/g, ''); };
  for (const r of ['/', '/index.html', '/assets/js/main.js', '/src/main.js']) expect(await cc(r), r).toBe('public,max-age=0,must-revalidate');
  expect(await cc('/vendor/xlsx.full.min.js')).toBe('public,max-age=31536000,immutable');
});

test('la página carga sin errores ni archivos rotos', async ({ page, baseURL }) => {
  const problemas = [];
  page.on('pageerror', e => problemas.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(baseURL)) problemas.push(`${r.status()} ${r.url()}`); });
  await M.abrir(page, baseURL + '/');
  expect(problemas).toEqual([]);
});

test('con la página vieja en caché, el main.js viejo lleva a la nueva una sola vez', async ({ page, baseURL }) => {
  const main = readFileSync(new URL('../public/src/main.js', import.meta.url), 'utf8');
  const visitas = [];
  for (const raro of [false, true]) { // raro: incluso /?v=3 devuelve la página vieja
    visitas.length = 0;
    const s = createServer((q, r) => {
      if (q.url === '/src/main.js') { r.writeHead(200, { 'content-type': 'text/javascript' }); return r.end(main); }
      if (q.url === '/favicon.ico') { r.writeHead(404); return r.end(); }
      visitas.push(q.url);
      r.writeHead(200, { 'content-type': 'text/html' });
      r.end(q.url === '/' || raro ? 'vieja<script type="module" src="/src/main.js"></script>' : 'nueva');
    });
    await new Promise(ok => s.listen(0, ok));
    const origen = `http://localhost:${s.address().port}`;
    await page.goto(origen + '/'); await page.waitForURL(origen + '/?v=3'); await page.waitForTimeout(500);
    expect(visitas).toEqual(['/', '/?v=3']);
    s.close();
  }
});

test('entrar una vez con ?v=3 renueva la portada guardada por un año', async ({ page, baseURL, request }) => {
  let vieja = true;
  const s = createServer(async (q, r) => {
    if (vieja) { r.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'public, max-age=31536000, immutable' }); return r.end('<title>vieja</title>'); }
    const x = await request.get(baseURL + q.url);
    r.writeHead(x.status(), { 'content-type': x.headers()['content-type'] ?? 'text/plain', 'cache-control': x.headers()['cache-control'] ?? 'no-cache' });
    r.end(await x.body());
  });
  await new Promise(ok => s.listen(0, ok));
  const origen = `http://localhost:${s.address().port}`;
  await page.goto(origen + '/'); vieja = false;
  await page.goto('about:blank'); await page.goto(origen + '/');
  expect(await page.title(), 'sin la cura sigue la vieja').toBe('vieja');
  const cura = page.waitForResponse(origen + '/');
  await page.goto(origen + '/?v=3'); await (await cura).finished();
  await page.goto('about:blank'); await page.goto(origen + '/');
  expect(await page.title()).toContain('Linky');
  s.close();
});
