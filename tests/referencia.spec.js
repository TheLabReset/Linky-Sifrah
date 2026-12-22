// Los links aprobados no cambian ni una letra. La referencia salió de la herramienta original: ver referencia/generar.mjs.
import { test, expect } from '@playwright/test';
import { calcular, sellado } from '../scripts/nucleo.mjs';
import { abrir, bajar, CLAVES, guardado, leer } from './pantalla.mjs';
const casos = leer('links'), conLink = casos.filter(c => c.salida.urlFinal);
const urlDe = o => (o.urlDestino === 'custom' ? o.urlCustom ?? '' : o.urlDestino ?? '');

test('base común intacta', () => { expect(calcular()).toBe(sellado()); });
test('la referencia está completa', () => { expect([casos.length, conLink.length]).toEqual([912, 860]); });

test(`regla: ${conLink.length} links iguales a los aprobados`, async ({ page }) => {
  await abrir(page);
  const mal = await page.evaluate(cs => cs.map(({ entrada: e, salida: s }) => {
    const val = id => (e[id] === 'custom' ? e[`${id}Custom`] : e[id]) ?? '';
    const n = document.createElement('input'); n.type = 'number'; n.value = e.version ?? ''; // el campo numérico descarta lo que no es número
    if (e.modo === 'teclear' && n.value !== e.version) return null; // eso lo decide el teclado: va en la prueba de pantalla
    const utm = armar({ ...e, plataforma: sanitizeLive(val('plataforma')), audiencia: sanitizeLive(val('audiencia')), formato: sanitizeLive(e.formato), tema: sanitizeLive((e.temaAlInicio ?? '') + e.tema), version: n.value });
    const sale = { ...utm, urlFinal: linkFinal(leerURL(e.urlDestino === 'custom' ? e.urlCustom : e.urlDestino).url, utm) };
    return JSON.stringify(sale) === JSON.stringify(s) ? null : { e, sale, s };
  }).filter(Boolean), conLink);
  expect(mal).toEqual([]);
});

/* Lo que se espera al generar: el link, y en el historial los mismos campos que guardaba la original. */
const esperado = ({ limpio: l, salida: s }) => (s.error ? { sinLink: true } : { ...s, plataforma: l.plataforma === 'custom' ? l.plataformaCustom.trim() : l.plataforma, division: l.division, objetivo: l.objetivo, audiencia: l.division !== 'ecom' ? '' : l.audiencia === 'custom' ? l.audienciaCustom : l.audiencia, formato: l.formato, tema: l.tema, mes: l.mes, ano: l.ano, version: l.version, urlDestino: urlDe(l).trim(), medium: s.utm_medium });
const enPagina = ({ e, teclea }) => {
  const F = linky.F, evento = el => el.dispatchEvent(new Event('input', { bubbles: true }));
  linky.state.history = []; cargar({}); F.mes.value = e.mes ?? ''; F.ano.value = e.ano ?? '';
  const usa = (n, v) => { if (v) document.querySelector(`input[name=${n}][value=${v}]`).click(); else clearRadio(n); };
  usa('div', e.division); usa('plat', e.plataforma); usa('obj', e.objetivo);
  const pega = (c, v) => { if (c.host.closest('[hidden]')) return; c.inp.value = v ?? ''; evento(c.inp); c.close(); c.confirmar(); };
  pega(F.url, e.urlDestino === 'custom' ? e.urlCustom : e.urlDestino);
  if (teclea) return;
  pega(F.otra, e.plataformaCustom); pega(F.aud, e.audiencia === 'custom' ? e.audienciaCustom : e.audiencia); pega(F.fmt, e.formato); pega(F.tema, e.tema);
  const v = document.querySelector('#fVer'); v.value = e.version ?? ''; evento(v);
};
const generarYLeer = () => {
  const vivo = document.querySelector('#url').textContent; document.querySelector('#btnGen').click(); const h = linky.state.history[0];
  if (!h) return { sinLink: true };
  if (vivo !== h.urlCompleta) return { vivo, h };
  const { id, createdAt, urlStatus, urlCompleta, ...resto } = h; return { ...resto, urlFinal: urlCompleta };
};
const pega = casos.filter(c => c.entrada.modo === 'pegar'), teclea = casos.filter(c => c.entrada.modo === 'teclear');

test(`pantalla: ${pega.length} casos llenando el formulario`, async ({ page }) => {
  test.setTimeout(300_000); // con la máquina cargada, 852 casos pasan de un minuto
  await abrir(page, { guardado: { [CLAVES.config]: leer('config') } }); const mal = [];
  for (const c of pega) { await page.evaluate(enPagina, { e: c.entrada }); const sale = await page.evaluate(generarYLeer); try { expect(sale).toEqual(esperado(c)); } catch { mal.push({ entrada: c.entrada, sale, debe: esperado(c) }); } }
  expect(mal).toEqual([]);
});

const MITAD = Math.ceil(teclea.length / 2);
for (const [i, lote] of [teclea.slice(0, MITAD), teclea.slice(MITAD)].entries()) test(`teclado: ${lote.length} casos tecla por tecla, saliendo con Tab (${i + 1})`, async ({ page }) => {
  await abrir(page); const mal = [];
  for (const c of lote) { const e = c.entrada; await page.evaluate(enPagina, { e, teclea: true });
    for (const [sel, v] of [['#cbOtra-i', e.plataforma === 'custom' && e.plataformaCustom], ['#cbAud-i', e.audiencia], ['#cbFmt-i', e.formato], ['#cbTema-i', e.tema], ['#fVer', e.version]]) {
      if (!v) continue; await page.focus(sel); await page.keyboard.type(v); if (sel === '#cbTema-i' && e.temaAlInicio) { await page.keyboard.press('Home'); await page.keyboard.type(e.temaAlInicio); } await page.keyboard.press('Tab'); }
    const sale = await page.evaluate(generarYLeer); try { expect(sale).toEqual(esperado(c)); } catch { mal.push({ entrada: e, sale, debe: esperado(c) }); } }
  expect(mal).toEqual([]);
});

for (const b of leer('borrador')) test(`borrador guardado «${b.nombre}»: carga y da el mismo link`, async ({ page }) => {
  await abrir(page, { guardado: { [CLAVES.borrador]: b.guardado } });
  await expect(page.locator('#notaBase')).toContainText('lo que dejaste a medias');
  expect(await page.evaluate(() => leer())).toEqual(b.guardado);
  if (b.salida.urlFinal) expect(await page.locator('#url').innerText()).toBe(b.salida.urlFinal);
  else await expect(page.locator('#btnGen')).toHaveClass(/falta/);
});

test('historial guardado: se ve entero, con sus cantidades, filtros y búsqueda', async ({ page }) => {
  const h = leer('historial'), v = leer('vistas'); await abrir(page, { guardado: { [CLAVES.historial]: h } });
  const urls = () => page.locator('#hBody .lnk').allInnerTexts();
  expect(await urls()).toEqual(v.historial.filas.map(f => f.url));
  expect(await page.locator('#hGrupo span').allInnerTexts()).toEqual([`Todas ${v.historial.contadores.total}`, `Branding ${v.historial.contadores.branding}`, `Retail ${v.historial.contadores.retail}`, `Ecommerce ${v.historial.contadores.ecom}`]);
  for (const [f, debe] of Object.entries(v.filtros)) { await page.check(`#hGrupo input[value="${f === 'all' ? '*' : f}"]`, { force: true }); expect(await urls(), f).toEqual(debe); }
  // La búsqueda nueva encuentra lo mismo o más: ignora tildes y también lee los nombres (Alcance, Meta).
  for (const [q, debe] of Object.entries(v.busquedas)) { if (!Array.isArray(debe)) continue; await page.fill('#hBuscar', q); const hay = await urls(); expect(debe.filter(u => !hay.includes(u)), q).toEqual([]); if (!['día', 'alcance'].includes(q)) expect(hay, q).toEqual(debe); }
  expect(await guardado(page, 'historial')).toEqual(h);
});

// «p. m.» lleva un espacio normal o uno de no separación según la versión de Chrome; en la original también. Solo eso se iguala.
const hora = o => JSON.parse(JSON.stringify(o).replace(/([ap]\.)[\u00a0\u202f ](?=m\.)/g, '$1 '));
test('descargas: mismo nombre, columnas y valores que la original; las 7 primeras, las del archivo de bases', async ({ page }) => {
  const ant = leer('descargas'); await abrir(page, { guardado: { [CLAVES.historial]: leer('historial') } });
  const csv = await bajar(page, '#btnCsv'); expect(hora({ nombre: csv.nombre, texto: csv.buf.toString('utf8') })).toEqual(hora(ant.csv));
  const x = await bajar(page, '#btnXlsx');
  const hoja = await page.evaluate(b => { const w = XLSX.read(b, { type: 'base64', cellStyles: true }), ws = w.Sheets[w.SheetNames[0]]; return { hojas: w.SheetNames, rango: ws['!ref'], anchos: ws['!cols'].map(c => Math.round(c.width ?? c.wch)), tabla: XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '', blankrows: true }) }; }, x.buf.toString('base64'));
  expect(hora({ nombre: x.nombre, ...hoja })).toEqual(hora(ant.excel));
  expect(hoja.tabla[0].slice(0, 7)).toEqual(['utm_campaign', 'utm_medium', 'utm_source', 'utm_content', 'URL destino', 'URL etiquetada', 'Bitly']);
});
