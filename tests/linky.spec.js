// Pruebas de aceptación de Linky Sifrah. El reloj va fijo en mayo de 2026.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { abrir, bajar, CLAVES, elegir, escribir, guardado, leer, link, pieza, RELOJ } from './pantalla.mjs';
const conHistorial = { guardado: { [CLAVES.historial]: leer('historial') } };
const UNA = 'https://sifrah.com/?utm_source=facebook&utm_medium=social-ads&utm_campaign=sifrah-may-ecom&utm_content=sifrah-may-26-ecom-conv-lal-carrusel-aretes-luna';

test('carga limpia: sin errores, sin violaciones de seguridad, todos los archivos', async ({ page }) => {
  const mal = [];
  page.on('pageerror', e => mal.push(e.message)); page.on('console', m => m.type() === 'error' && mal.push(m.text()));
  page.on('response', r => r.status() >= 400 && mal.push(`${r.status()} ${r.url()}`)); page.on('request', r => !/localhost|^data:|^blob:/.test(r.url()) && !process.env.BASE_URL && mal.push(`pide afuera: ${r.url()}`));
  await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', e => window.__csp.push(e.violatedDirective + e.blockedURI)); });
  await abrir(page); await page.waitForTimeout(300);
  expect(mal).toEqual([]); expect(await page.evaluate(() => window.__csp)).toEqual([]);
  expect(await page.evaluate(() => document.fonts.check('16px "Bebas Neue"') && document.fonts.check('600 14px Montserrat'))).toBe(true);
});

test('arranca en el mes y año de Lima, con el resto vacío', async ({ page, browser }) => {
  await abrir(page);
  expect(await page.evaluate(() => leer())).toEqual({ url: '', division: '', plataforma: '', objetivo: '', audiencia: '', formato: '', tema: '', mes: 'may', ano: '2026', version: '' });
  expect(await page.evaluate(() => linky.F.ano.items().map(i => i.id))).toEqual(['2025', '2026', '2027', '2028']);
  const p = await browser.newPage(); await abrir(p, { reloj: '2027-01-01T03:00:00Z' }); // en Lima todavía es diciembre
  expect(await p.evaluate(() => [linky.F.mes.value, linky.F.ano.value])).toEqual(['dic', '2026']); await p.close();
});

test('guía al campo que falta, en el orden de la pantalla, y después genera y copia', async ({ page }) => {
  await abrir(page); await page.click('#btnGen');
  await expect(page.locator('#notaGen')).toHaveText('Faltan 6 campos.'); await expect(page.locator('#cbUrl-i')).toBeFocused();
  await pieza(page); await expect(page.locator('.field.pide')).toHaveCount(0);
  expect(await link(page)).toBe(UNA);
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('#notaGen')).toHaveText('Link copiado y guardado en el historial.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(UNA);
  await expect(page.locator('#hBody .fl')).toHaveCount(1);
  expect(await page.evaluate(() => leer().tema)).toBe('aretes-luna'); // el formulario queda lleno, para la siguiente variante
  expect(await guardado(page, 'borrador')).toBe(null);
});

test('cada campo que falta tiene su nombre', async ({ page }) => {
  await abrir(page); await pieza(page);
  const faltas = await page.evaluate(() => { const base = leer(), r = {}; for (const k of ['url', 'division', 'plataforma', 'objetivo', 'audiencia', 'formato', 'tema']) { cargar({ ...base, [k]: '' }); r[k] = textoFalta(calcular()); } cargar(base); setRadio('plat', 'custom'); r.otra = textoFalta(calcular()); F.mes.value = ''; F.ano.value = ''; setRadio('plat', 'google'); r.fecha = textoFalta(calcular()); return r; });
  expect(faltas).toEqual({ url: 'Falta la página', division: 'Falta la división', plataforma: 'Falta la plataforma', objetivo: 'Falta el objetivo', audiencia: 'Falta la audiencia', formato: 'Falta el formato', tema: 'Falta el tema', otra: 'Falta el nombre de la plataforma', fecha: 'Faltan 2 campos' });
});

test('audiencia solo en Ecommerce, tipo de pauta según la división, y nada oculto se cuela', async ({ page }) => {
  await abrir(page); await pieza(page);
  await expect(page.locator('#partes')).toContainText('social-ads');
  await elegir(page, 'segDiv', 'retail');
  await expect(page.locator('[data-f=audiencia]')).toBeHidden(); await expect(page.locator('#partes')).toContainText('social-media');
  expect(await link(page)).not.toContain('lal');
  expect((await page.evaluate(() => leer())).audiencia).toBe('');
  await elegir(page, 'segDiv', 'ecom'); expect(await page.inputValue('#cbAud-i')).toBe('');
  await elegir(page, 'segPlat', 'custom'); await escribir(page, 'cbOtra', 'Pinterest Ads'); await escribir(page, 'cbAud', 'rmkt'); expect(await link(page)).toContain('utm_source=pinterest-ads&');
  await elegir(page, 'segPlat', 'google'); await expect(page.locator('[data-f=otra]')).toBeHidden(); expect(await link(page)).toContain('utm_source=google&');
});

test('Tab y Enter dejan lo escrito; una sugerencia solo entra si se elige', async ({ page }) => {
  await abrir(page); await pieza(page, { aud: 'look', fmt: 'car' });
  expect(await page.evaluate(() => [leer().audiencia, leer().formato])).toEqual(['look', 'car']);
  await expect(page.locator('#avisoAud')).toContainText('«look» va tal cual. «Lookalike (LAL)» ya está en tu lista.');
  await page.click('#avisoAud .link-btn'); await page.click('#avisoFmt .link-btn');
  expect(await page.evaluate(() => [leer().audiencia, leer().formato])).toEqual(['lal', 'carrusel']);
  const filas = page.locator('#hBody .fl');
  await page.fill('#cbFmt-i', ''); await page.locator('#cbFmt-i').pressSequentially('re'); await page.keyboard.press('Enter'); expect(await page.inputValue('#cbFmt-i')).toBe('re'); await expect(filas).toHaveCount(1); await expect(page.locator('#cbFmt-l')).toBeHidden(); // Enter genera, como siempre, con lo escrito
  await page.fill('#cbFmt-i', ''); await page.locator('#cbFmt-i').pressSequentially('re'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('Enter'); expect(await page.inputValue('#cbFmt-i')).toBe('reel'); await expect(filas).toHaveCount(1);
  await page.fill('#cbUrl-i', ''); await page.locator('#cbUrl-i').pressSequentially('ofer'); await page.keyboard.press('Enter'); expect(await page.inputValue('#cbUrl-i')).toBe('https://sifrah.com/collections/ofertas-sifrah'); await expect(filas).toHaveCount(1); // por nombre sí completa
});

test('lo que queda vacío o raro: el link sale igual que siempre y la pantalla avisa', async ({ page }) => {
  await abrir(page); await pieza(page, { division: 'branding', obj: 'alc', fmt: 'video', tema: '---' });
  expect(await link(page)).toMatch(/alc-video-$/); await expect(page.locator('#avisoTema')).toContainText('sale vacío');
  await elegir(page, 'segPlat', 'custom'); await escribir(page, 'cbOtra', '---');
  expect(await link(page)).toContain('/?utm_medium=social-media'); await expect(page.locator('#avisoOtra')).toContainText('sin utm_source');
  await expect(page.locator('#partes')).toContainText('no sale');
  await escribir(page, 'cbTema', 'aro');
  for (const [v, boton] of [['0', 'Dejarlo sin versión'], ['-3', 'Usar 3'], ['1.5', 'Usar 1'], ['007', 'Usar 7'], ['100', 'Dejarlo sin versión']]) {
    await page.fill('#fVer', v); expect(await link(page)).toMatch(new RegExp(`aro-${v.replace('.', '\\.')}$`)); await expect(page.locator('#avisoVer')).toContainText(boton);
  }
  await page.click('#avisoVer .link-btn'); expect(await link(page)).toMatch(/-aro$/); await expect(page.locator('#avisoVer')).toBeEmpty();
  await page.fill('#fVer', '2'); await expect(page.locator('#avisoVer')).toBeEmpty();
});

test('página: avisa en el lugar y ofrece corregir lo escrito', async ({ page }) => {
  await abrir(page); await pieza(page); const av = page.locator('#avisoUrl');
  await escribir(page, 'cbUrl', 'sifrah.com/collections/pets'); await expect(av).toContainText('empezar con http'); await expect(page.locator('#btnGen')).toHaveClass(/falta/);
  await av.locator('.link-btn').click(); await expect(av).toBeEmpty(); expect(await link(page)).toContain('https://sifrah.com/collections/pets?utm_source=');
  await escribir(page, 'cbUrl', 'https://sifrah.com/?a=1&utm_source=viejo&utm_id=9#x?utm_term=z');
  await expect(av).toContainText('Ya traía UTM'); await expect(av).toContainText('utm_id'); expect(await link(page)).toContain('utm_id=9'); expect(await link(page)).not.toContain('viejo');
  await av.locator('[data-hace=quedan]').click(); expect(await link(page)).not.toContain('utm_id'); await av.locator('[data-hace=ancla]').click(); expect(await link(page)).not.toContain('#');
  await escribir(page, 'cbUrl', 'https://otra.com/'); await expect(av).toContainText('Este link es de otra.com');
  await escribir(page, 'cbUrl', 'https://'); await expect(av).toContainText('no es una dirección web');
});

test('dice qué no entró al limpiar', async ({ page }) => {
  await abrir(page); await escribir(page, 'cbTema', 'Año ¡Súper! 🔥'); expect(await page.inputValue('#cbTema-i')).toBe('ano-super-');
  await expect(page.locator('#avisoTema')).toHaveText('En el link no van ñ (queda n), signos, tildes ni emojis.');
  await escribir(page, 'cbTema', 'Love Boho'); await expect(page.locator('#avisoTema')).toBeEmpty();
});

test('repetido: volver, copiar, crear la versión siguiente o guardarla igual', async ({ page }) => {
  await abrir(page); await pieza(page); const d = page.locator('#dlgDup'), filas = page.locator('#hBody .fl');
  await page.click('#btnGen'); await expect(filas).toHaveCount(1); await page.click('#btnGen'); await expect(d).toContainText('La generaste el 14 may 2026, 10:30.');
  await d.getByText('Volver').click(); await expect(filas).toHaveCount(1);
  await page.click('#btnGen'); await page.click('#dupIgual'); await expect(filas).toHaveCount(2);
  await page.click('#btnGen'); await expect(page.locator('#dupNueva')).toHaveAccessibleName('Es otra: crear la versión 2'); await page.click('#dupNueva'); await expect(filas).toHaveCount(3);
  expect((await guardado(page, 'historial'))[0].utm_content).toBe('sifrah-may-26-ecom-conv-lal-carrusel-aretes-luna-2');
  await page.click('#btnGen'); await expect(page.locator('#dupNueva')).toHaveAccessibleName('Es otra: crear la versión 3');
});

test('Nueva pieza deja división, plataforma, mes y año, y no revive el borrador', async ({ page }) => {
  await abrir(page); await pieza(page, { ver: '2' });
  await page.evaluate(() => { linky.F.mes.pick('dic'); document.querySelector('#btnNueva').click(); }); // al instante: el guardado pendiente se cancela
  expect(await page.evaluate(() => leer())).toEqual({ url: '', division: 'ecom', plataforma: 'facebook', objetivo: '', audiencia: '', formato: '', tema: '', mes: 'dic', ano: '2026', version: '' });
  await page.waitForTimeout(600); expect(await guardado(page, 'borrador')).toBe(null);
});

test('el borrador se guarda solo, con la forma de siempre, y vuelve al recargar', async ({ page }) => {
  await abrir(page); await escribir(page, 'cbTema', 'aro'); await elegir(page, 'segPlat', 'custom'); await escribir(page, 'cbOtra', 'Pinterest');
  await expect.poll(() => guardado(page, 'borrador')).toEqual({ url: '', division: '', plataforma: 'pinterest', objetivo: '', audiencia: '', formato: '', tema: 'aro', mes: 'may', ano: '2026', version: '' });
  await page.reload(); await expect(page.locator('#notaBase')).toContainText('lo que dejaste a medias, en mayo de 2026'); expect(await page.inputValue('#cbOtra-i')).toBe('pinterest');
});
test('un borrador dañado o solo con mes y año no estorba', async ({ page, browser }) => {
  await abrir(page, { guardado: { [CLAVES.borrador]: '{roto' } }); await expect(page.locator('#notaBase')).toBeEmpty();
  const p = await browser.newPage(); await abrir(p, { guardado: { [CLAVES.borrador]: { url: '', mes: 'may', ano: '2025' } } }); // lo dejaba el Limpiar viejo
  expect(await p.evaluate(() => linky.F.ano.value)).toBe('2026'); await p.close();
});

test('atajos: Ctrl+K al primer campo que falta y Ctrl+Shift+C copia el último', async ({ page }) => {
  await abrir(page); await page.keyboard.press('Control+Shift+C'); await expect(page.locator('#notaGen')).toHaveText('Todavía no hay links en el historial.');
  await pieza(page); await page.click('#btnGen'); await page.fill('#cbTema-i', ''); await page.focus('#btnTema'); await page.keyboard.press('Control+k'); await expect(page.locator('#cbTema-i')).toBeFocused();
  await page.evaluate(() => navigator.clipboard.writeText('x')); await page.keyboard.press('Control+Shift+C');
  await expect(page.locator('#notaGen')).toHaveText('Copiaste el último link del historial.'); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(UNA);
});

for (const [destino, status, texto] of [['ok', 'ok', 'La página responde'], ['opaca', 'ok', 'La página responde'], ['404', 'error', 'La página da error 404'], ['300', 'warning', 'La página lleva a otra'], ['sinRed', 'unknown', 'No se pudo revisar la página']])
  test(`revisión de la página: ${destino} queda como ${status}`, async ({ page }) => {
    await abrir(page, { destino }); await pieza(page); await page.click('#btnGen'); await expect(page.locator('#hBody .est')).toHaveText(texto);
    expect((await guardado(page, 'historial'))[0].urlStatus.status).toBe(status);
  });

test('historial: copiar, usar de base una entrada vieja, quitar y vaciar', async ({ page }) => {
  await abrir(page, conHistorial); const filas = page.locator('#hBody .fl'), h = leer('historial');
  await expect(filas.first()).toContainText('No se alcanzó a revisar la página');
  await filas.nth(1).locator('[data-act=copy]').click(); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(h[1].urlCompleta);
  for (const [i, u] of h.entries()) { await filas.nth(i).locator('[data-act=base]').click(); expect(await link(page), `entrada ${i}`).toBe(u.urlCompleta); }
  await filas.first().locator('[data-act=del]').click(); await page.click('#dlgConf [data-cerrar]'); await expect(filas).toHaveCount(8);
  await filas.first().locator('[data-act=del]').click(); await page.click('#cfOk'); await expect(filas).toHaveCount(7); expect((await guardado(page, 'historial')).length).toBe(7);
  await page.click('#btnVaciar'); await page.fill('#cfInp', 'borrar'); await page.click('#cfOk'); await expect(page.locator('#hBody')).toHaveText('Los links que generes aparecen acá.'); expect(await guardado(page, 'historial')).toEqual([]);
});
test('lo recién generado se ve aunque haya un filtro puesto', async ({ page }) => {
  await abrir(page, conHistorial); await page.check('#hGrupo input[value=retail]', { force: true }); await page.fill('#hBuscar', 'ficticio');
  await pieza(page, { tema: 'nuevo' }); await page.click('#btnGen'); await expect(page.locator('#hBody .fl').first()).toContainText('Ecommerce, nuevo');
});
test('el archivo se llama con la fecha de Lima, también de noche', async ({ page }) => {
  await abrir(page, { ...conHistorial, reloj: '2026-05-14T22:00:00-05:00' }); expect((await bajar(page, '#btnCsv')).nombre).toBe('utm_sifrah_2026-05-14.csv');
});

test('Listas: agrega, rechaza lo repetido o vacío, protege lo de fábrica, quita y restaura', async ({ page }) => {
  await abrir(page, { guardado: { [CLAVES.config]: leer('config') } }); expect(await page.evaluate(() => linky.state.config)).toEqual(leer('config'));
  await page.click('#btnListas'); const msg = page.locator('#cfgMsg'), tab = k => page.check(`#segListas input[value=${k}]`, { force: true });
  const agrega = async o => { for (const [k, v] of Object.entries(o)) await page.fill(`#cfg-${k}`, v); await page.click('#cfgAdd', { force: true }); };
  await expect(page.locator('#cfgBody [data-cfg=quitar]')).toHaveCount(1); // solo la agregada
  await agrega({ nombre: 'Pets', url: 'sifrah.com/pets' }); await expect(msg).toContainText('http:// o https://');
  await agrega({ url: 'https://sifrah.com/' }); await expect(msg).toContainText('ya está en la lista'); await agrega({ url: 'https://sifrah.com/collections/pets' }); await expect(msg).toContainText('Agregaste Pets');
  await tab('audiencias'); await page.fill('#cfg-nombre', 'Prueba'); await page.fill('#cfg-valor', 'Público Frío'); await expect(page.locator('#cfgPrev')).toHaveText('sifrah-may-26-ecom-conv-publico-frio-formato-tema');
  await agrega({ valor: '---' }); await expect(msg).toContainText('con letras o números'); await agrega({ valor: 'LAL' }); await expect(msg).toContainText('queda como lal'); await agrega({ valor: 'Público Frío' }); await expect(msg).toContainText('queda como publico-frio');
  await tab('formatos'); await agrega({ formato: 'Reel' }); await expect(msg).toContainText('ya está'); await page.click('#cfgBody [data-id=carrusel]'); await page.click('#cfOk'); await expect(page.locator('#cfgBody [data-id=carrusel]')).toHaveCount(0);
  const c = await guardado(page, 'config'); expect(c.urls.at(-1)).toMatchObject({ label: 'Pets', url: 'https://sifrah.com/collections/pets', isCore: false }); expect(c.audiencias.at(-1)).toMatchObject({ value: 'publico-frio', isCore: false }); expect(c.formatos).not.toContain('carrusel');
  await page.click('#cfgReset'); await page.click('#cfOk'); await expect.poll(() => guardado(page, 'config')).toEqual(await page.evaluate(() => getDefaultConfig()));
});

test('tema: respeta el claro guardado, los cuatro oscuros pasan a oscuro y se guarda como antes', async ({ browser }) => {
  for (const [t, debe] of [['light', 'light'], ['dark', null], ['pink', null], ['ocean', null], ['forest', null], [null, null]]) { const p = await browser.newPage(); await abrir(p, { guardado: t ? { [CLAVES.tema]: t } : {} }); expect(await p.getAttribute('html', 'data-theme'), String(t)).toBe(debe);
    if (t === 'pink') { await p.click('#btnTema'); expect(await p.evaluate(k => localStorage.getItem(k), CLAVES.tema)).toBe('light'); } await p.close(); }
});

test('la ayuda conserva los filtros de GA4 y los ejemplos dan lo que dice la herramienta', async ({ page }) => {
  await abrir(page); await page.click('#btnAyuda'); const t = await page.locator('#dlgAyuda').innerText();
  for (const x of ['CONTAINS "-may-26-"', 'CONTAINS "-26-"', 'ENDS WITH "-ecom"', 'ENDS WITH "-branding"', 'ENDS WITH "-retail"', 'CONTAINS "-lal-"', 'CONTAINS "-rmkt-"', 'CONTAINS "-bbdd-"', 'source = "facebook"', 'source = "google"', 'source = "tiktok"', 'source = "youtube"', 'Traffic Acquisition', 'Explorations']) expect(t).toContain(x);
  const arma = o => page.evaluate(o => Object.entries(armar({ mes: 'may', ano: '2026', ...o })).map(([k, v]) => `${k}=${v}`).join('\n'), o);
  expect(await page.locator('#dlgAyuda pre').allInnerTexts()).toEqual([await arma({ division: 'branding', plataforma: 'facebook', objetivo: 'alc', formato: 'video', tema: 'lanzamiento club brillo' }), await arma({ division: 'retail', plataforma: 'tiktok', objetivo: 'traf', formato: 'estatico', tema: '30 off verano', version: '2' }), await arma({ division: 'ecom', plataforma: 'google', objetivo: 'conv', audiencia: 'lal', formato: 'carrusel', tema: 'colección love boho', version: '1' })]);
  expect(await page.evaluate(() => [enLink('Colección Niñas Otoño 2026'), enLink('¡30% OFF Verano!')])).toEqual(['coleccion-ninas-otono-2026', '30-off-verano']);
});

test('si el navegador no deja guardar, el link igual sale', async ({ page }) => {
  await page.clock.setFixedTime(RELOJ); await page.addInitScript(() => { Storage.prototype.setItem = () => { throw new Error('lleno'); }; });
  await page.route('https://**', r => r.fulfill({ status: 200, body: 'ok' })); await page.goto('/'); await page.waitForFunction(() => window.linky);
  await pieza(page); await page.click('#btnGen'); await expect(page.locator('#notaGen')).toContainText('no deja guardar el historial'); expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(UNA);
});

test('solo los UTM: genera el link entero y copia lo que va en «Parámetros de URL» de Meta', async ({ page }) => {
  await abrir(page); const pega = () => page.evaluate(() => navigator.clipboard.readText()), filas = page.locator('#hBody .fl'), UTM = UNA.split('?')[1];
  await page.click('#btnUtm'); await expect(page.locator('#notaGen')).toHaveText('Faltan 6 campos.'); await expect(filas).toHaveCount(0);
  await pieza(page, { url: 'https://sifrah.com/?ref=a#fotos' }); await page.click('#btnUtm');
  await expect(page.locator('#notaGen')).toContainText('«Parámetros de URL» de Meta'); expect(await pega()).toBe(UTM);
  await expect(filas.locator('.lnk')).toHaveText(`https://sifrah.com/?ref=a&${UTM}#fotos`); expect((await guardado(page, 'historial'))[0].urlCompleta).toBe(`https://sifrah.com/?ref=a&${UTM}#fotos`);
  await page.click('[data-act=copy]'); await expect(page.locator('[data-act=copy]')).toHaveText('Copiado'); expect(await pega()).toBe(`https://sifrah.com/?ref=a&${UTM}#fotos`);
  await page.click('[data-act=utm]'); await expect(page.locator('[data-act=utm]')).toHaveText('Copiado'); expect(await pega()).toBe(UTM);
  await page.keyboard.press('Control+Shift+C'); await expect(page.locator('#notaGen')).toContainText('último link'); expect(await pega()).toBe(`https://sifrah.com/?ref=a&${UTM}#fotos`);
});
test('solo los UTM también en el aviso de repetido, y Enter vuelve a copiar el link entero', async ({ page }) => {
  await abrir(page); const pega = () => page.evaluate(() => navigator.clipboard.readText()), UTM = UNA.split('?')[1]; await pieza(page); await page.click('#btnGen'); await expect(page.locator('#notaGen')).toContainText('guardado'); expect(await pega()).toBe(UNA);
  await page.click('#btnUtm'); await page.click('#dupCopiar'); await expect(page.locator('#dupCopiar')).toHaveText('Copiada'); expect(await pega()).toBe(UTM); await expect(page.locator('#dlgDup')).toBeHidden();
  await page.click('#btnUtm'); await page.click('#dupNueva'); await expect(page.locator('#hBody .fl')).toHaveCount(2); await expect.poll(pega).toBe(UTM + '-2');
  await page.fill('#fVer', '3'); await page.keyboard.press('Enter'); await expect(page.locator('#hBody .fl')).toHaveCount(3); await expect.poll(pega).toBe(UNA + '-3');
});
test('solo los UTM: en los casos de la referencia sale lo que el link lleva, sin inventar', async ({ page }) => {
  await abrir(page); const cs = leer('links').filter(c => c.salida.urlFinal);
  const mal = await page.evaluate(cs => cs.filter(({ salida: { urlFinal, ...u } }) => soloUtm(urlFinal) !== Object.entries(u).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('&')).map(c => c.salida.urlFinal), cs);
  expect(cs.length).toBe(860); expect(mal).toEqual([]); expect(cs.some(c => !c.salida.utm_source)).toBe(true);
});
test('página: avisa los errores de pegado sin bloquear', async ({ page }) => {
  await abrir(page); await pieza(page); const av = page.locator('#avisoUrl');
  await escribir(page, 'cbUrl', 'https://sifrah.com/ahttps://sifrah.com/b'); await expect(av).toContainText('dos links seguidos'); await expect(page.locator('#btnGen')).toHaveClass(/listo/); expect(await link(page)).toContain('https://sifrah.com/ahttps://sifrah.com/b?utm_source=');
  await escribir(page, 'cbUrl', 'https://linky-sifrah.netlify.app/'); await expect(av.locator('.aviso')).toHaveCount(1); await expect(av).toContainText('dirección de Linky'); await expect(page.locator('#btnGen')).toHaveClass(/listo/);
  await escribir(page, 'cbUrl', 'https://sifrah.com/'); await expect(av).toBeEmpty();
});
test('ppa: avisa que ppl ya está en la lista, sin bloquear ni reemplazar', async ({ page }) => {
  await abrir(page); await pieza(page, { fmt: 'ppa' }); expect(await page.inputValue('#cbFmt-i')).toBe('ppa'); expect(await link(page)).toContain('-lal-ppa-aretes'); await expect(page.locator('#btnGen')).toHaveClass(/listo/);
  await expect(page.locator('#avisoFmt')).toContainText('«ppa» va tal cual. «ppl» ya está en tu lista.'); await page.click('#avisoFmt .link-btn'); expect(await page.inputValue('#cbFmt-i')).toBe('ppl'); await expect(page.locator('#avisoFmt')).toBeEmpty();
  expect(await page.evaluate(() => [getDefaultConfig().formatos.includes('ppa'), unaLetra('reel', 'real'), unaLetra('video', 'videos'), unaLetra('link', 'imagen'), unaLetra('story', 'story-ad')])).toEqual([false, true, true, false, false]);
});

/* ---------- lo que encontró el verificador independiente ---------- */
/* Historial y Listas llenos de valores parecidos: el mismo, uno más largo, uno más corto, con mayúsculas. */
const parecido = o => ({ ...leer('historial')[1], id: 'utm_' + Math.abs(JSON.stringify(o).split('').reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)), ...o });
const PARECIDOS = { guardado: {
  [CLAVES.historial]: [...['https://sifrah.com/products/Aro-Luna', 'https://sifrah.com/products/aro-luna-2', 'https://sifrah.com', 'https://sifrah.com/collections/bisuteria?x=1'].map(urlDestino => parecido({ urlDestino })), ...['car', 'video-vertical', 'reel-', 'link'].map(formato => parecido({ formato })), ...['aro', 'aretes-luna', 'aretes-luna-dorada', 'love-boho'].map(tema => parecido({ tema })), ...['clientas-vip', 'lal-2', 'pmax'].map(audiencia => parecido({ audiencia })), ...['pinterest-ads', 'pinterest', 'linkedin'].map(plataforma => parecido({ plataforma }))],
  [CLAVES.config]: { urls: [...leer('config').urls, { id: 'u', label: 'Aros', url: 'https://sifrah.com/products/aro-largo', isCore: false }], audiencias: [...leer('config').audiencias, { id: 'a', label: 'Clientas', value: 'clientas', isCore: false }], formatos: ['carrusel-grande', ...leer('config').formatos, 'videos'] } } };
/* campo: [lo tecleado, cómo queda] */
const TECLEADO = {
  cbUrl: ['https://sifrah.com/products/aro', 'https://sifrah.com/products/Aro', 'https://sifrah.com/products/aro-luna', 'https://sifrah.com/', 'https://sifrah.com', 'https://SIFRAH.com/collections/Bisuteria', 'https://sifrah.com/collections/', 'sifrah.com', ''].map(t => [t, t]),
  cbOtra: [['pin', 'pin'], ['Pinterest', 'pinterest'], ['linked in', 'linked-in'], ['--', '-'], ['🔥', '']],
  cbAud: [['la', 'la'], ['lal', 'lal'], ['Lookalike', 'lookalike'], ['Clientas', 'clientas'], ['clientas v', 'clientas-v'], ['--', '-'], ['¡!', '']],
  cbFmt: [['car', 'car'], ['Video', 'video'], ['vid', 'vid'], ['reel', 'reel'], ['ppa', 'ppa'], ['--', '-'], ['...', '']],
  cbTema: [['ar', 'ar'], ['Aretes Luna', 'aretes-luna'], ['aretes', 'aretes'], ['LOVE', 'love'], [' ', '-'], ['🔥', '']] };
const PARTE = { cbOtra: 'utm_source', cbAud: 'utm_content', cbFmt: 'utm_content', cbTema: 'utm_content' };
for (const [cb, textos] of Object.entries(TECLEADO)) for (const salida of ['Tab', 'Enter', 'clic afuera', 'mouse encima']) test(`gana lo escrito · ${cb} · ${salida}`, async ({ page }) => {
  await abrir(page, PARECIDOS); await pieza(page, { plat: 'custom', aud: 'zzaud', fmt: 'zzfmt', tema: 'zztema' }); await escribir(page, 'cbOtra', 'zzotra');
  const mal = [];
  for (const [t, queda] of textos) {
    await page.click(`#${cb}-i`); await page.fill(`#${cb}-i`, ''); if (t) await page.keyboard.type(t); else { await page.keyboard.type('a'); await page.keyboard.press('Backspace'); }
    if (salida === 'mouse encima') { for (const o of (await page.locator(`#${cb}-l .dd-o`).all()).slice(0, 2)) { const r = await o.boundingBox(); if (r) { await page.mouse.move(r.x + 9, r.y + 9); await page.mouse.move(r.x + 13, r.y + 12); } } await page.keyboard.press('Tab'); }
    else if (salida === 'clic afuera') await page.click('#tRes'); else await page.keyboard.press(salida);
    if (await page.locator('#dlgDup').isVisible()) await page.keyboard.press('Escape');
    const hay = await page.inputValue(`#${cb}-i`), url = await link(page), limpio = queda.replace(/^-+|-+$/g, '');
    if (hay !== queda) mal.push([t, hay]);
    if (cb === 'cbUrl') { if (/^https/.test(t) && !url.startsWith(new URL(t).toString() + '?utm_source=zzotra&')) mal.push([t, url]); if (!/^https/.test(t) && url.startsWith('http')) mal.push([t, url]); }
    else if (queda) { const u = new URL(url).searchParams; const debe = cb === 'cbOtra' ? limpio || null : ['sifrah-may-26-ecom-conv', cb === 'cbAud' ? limpio : 'zzaud', cb === 'cbFmt' ? limpio : 'zzfmt', cb === 'cbTema' ? limpio : 'zztema'].join('-'); if (u.get(PARTE[cb]) !== debe) mal.push([t, url]); }
    else await expect(page.locator('#btnGen')).toHaveClass(/falta/); // vacío al limpiar: el campo falta, como en la original
  }
  expect(mal).toEqual([]);
});

test('dos pestañas: ningún link guardado se pierde y cada revisión queda en su link', async ({ context }) => {
  const [a, b] = [await context.newPage(), await context.newPage()]; await abrir(a); await abrir(b, { destino: 'sinRed' });
  await pieza(a, { tema: 'uno' }); await a.click('#btnGen'); await expect(b.locator('#hBody .fl')).toHaveCount(1);
  await pieza(b, { tema: 'dos' }); await b.click('#btnGen'); await expect(a.locator('#hBody .fl')).toHaveCount(2);
  await expect.poll(async () => (await guardado(a, 'historial')).map(h => [h.tema, h.urlStatus.status])).toEqual([['dos', 'unknown'], ['uno', 'ok']]);
  await a.locator('[data-act=del]').first().click(); await b.fill('#cbTema-i', 'tres'); await b.keyboard.press('Control+Enter'); await expect(b.locator('#hBody .fl')).toHaveCount(3); // llega otra lista con la pregunta abierta
  await a.click('#cfOk'); await expect(b.locator('#hBody .fl')).toHaveCount(2); await expect.poll(async () => (await guardado(b, 'historial')).map(h => h.tema)).toEqual(['tres', 'uno']);
});

test('datos dañados no impiden abrir ni trabajar', async ({ browser }) => {
  const raro = { url: 5, division: {}, plataforma: ['x'], objetivo: 1, audiencia: null, formato: true, tema: 7, mes: 3, ano: 'x', version: {} };
  for (const [k, v] of [['historial', [null]], ['historial', 5], ['historial', {}], ['historial', [{}, 5, { urlDestino: 5, tema: {}, formato: 3, urlStatus: 4, createdAt: 'x', mes: 9 }]], ['borrador', raro], ['borrador', [1]], ['borrador', 5], ['config', { urls: [null, { url: 5 }], audiencias: 'x', formatos: [null, 3, 'reel'] }], ['config', [1]], ['config', 5]]) {
    const p = await browser.newPage(), mal = []; p.on('pageerror', e => mal.push(e.message)); await abrir(p, { guardado: { [CLAVES[k]]: v } });
    await pieza(p); await p.click('#btnGen'); await expect(p.locator('#hBody .lnk').first()).toHaveText(UNA); await bajar(p, '#btnCsv'); await p.click('#btnListas'); await expect(p.locator('#cfgBody')).toBeVisible();
    expect(mal, `${k}: ${JSON.stringify(v)}`).toEqual([]); await p.close();
  }
});

test('el foco se queda donde estaba al generar, revisar, quitar y vaciar', async ({ page }) => {
  await abrir(page, conHistorial); const foco = () => page.evaluate(() => document.activeElement.dataset.act || document.activeElement.id || document.activeElement.className);
  await pieza(page); await page.click('#btnGen'); await page.locator('[data-act=copy]').nth(2).focus(); await expect(page.locator('#hBody .est').first()).toHaveText('La página responde'); expect(await foco()).toBe('copy');
  await page.locator('[data-act=del]').nth(3).click(); await page.click('#cfOk'); await expect(page.locator('#hBody .fl')).toHaveCount(8); expect(await foco()).toBe('del');
  await page.click('#btnVaciar'); await page.fill('#cfInp', 'BORRAR'); await page.click('#cfOk'); await expect(page.locator('#hBody .fl')).toHaveCount(0); await expect.poll(foco).toBe('vacio-h');
});

test('un clic en un aviso o en el campo de al lado no se pierde aunque la pantalla cambie', async ({ page }) => {
  await abrir(page); await pieza(page); await page.fill('#cbFmt-i', 'ppa'); await page.keyboard.press('Escape');
  const m = await page.locator('#fVer').boundingBox(); await page.mouse.move(m.x + 60, m.y + 20); await page.mouse.down(); await page.waitForTimeout(90); expect((await page.locator('#fVer').boundingBox()).y).toBe(m.y); await page.mouse.up();
  await expect(page.locator('#avisoFmt')).toContainText('ppl'); expect(await page.evaluate(() => document.activeElement.id)).toBe('fVer');
  await page.click('#avisoFmt .link-btn'); expect(await page.inputValue('#cbFmt-i')).toBe('ppl');
});

/* ---------- lo que se publica ---------- */
test('lo privado y lo que no existe da 404', async ({ request }) => {
  for (const r of ['UTMs%20Sifrah%20BASES.xlsx', 'docs/cliente/UTMs%20Sifrah%20BASES.xlsx', 'README.md', 'package.json', 'netlify.toml', 'docs/inventario.md', 'test-fonts.html', 'linky-sifrah-mvp-v2.html', 'super-prompt-implementacion-linky-sifrah.md', 'tests/referencia/links.json', 'no-existe']) expect((await request.get('/' + r)).status(), r).toBe(404);
});
test('caché: la página, el css y el js se revalidan; solo fuentes y SheetJS duran', () => {
  const reglas = Object.fromEntries(readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8').split('[[headers]]').slice(1).map(b => [b.match(/for = "(.*)"/)[1], b.match(/Cache-Control = "(.*)"/)?.[1]]));
  const corto = 'public, max-age=0, must-revalidate', largo = 'public, max-age=31536000, immutable';
  expect(reglas).toEqual({ '/*': undefined, '/': corto, '/*.html': corto, '/assets/css/*': corto, '/assets/js/*': corto, '/src/*': corto, '/assets/fonts/*': largo, '/vendor/*': largo });
});
test('con la página vieja en caché, el main.js viejo lleva a la nueva una sola vez', async ({ page }) => {
  const main = readFileSync(new URL('../public/src/main.js', import.meta.url), 'utf8');
  for (const raro of [false, true]) { // raro: incluso /?v=3 devuelve la página vieja
    const visitas = [];
    const s = createServer((q, r) => { const js = q.url === '/src/main.js', doc = /^\/(\?|$)/.test(q.url); if (doc) visitas.push(q.url); r.writeHead(js || doc ? 200 : 404, { 'content-type': js ? 'text/javascript' : 'text/html' }); r.end(js ? main : doc && (q.url === '/' || raro) ? 'vieja<script type="module" src="/src/main.js"></script>' : 'nueva'); });
    await new Promise(ok => s.listen(0, ok)); const o = `http://localhost:${s.address().port}`;
    await page.goto(o + '/'); await page.waitForURL(o + '/?v=3'); await page.waitForTimeout(500); expect(visitas).toEqual(['/', '/?v=3']); s.close();
  }
});
test('entrar una vez con ?v=3 renueva la portada guardada por un año', async ({ page, baseURL }) => {
  let vieja = true;
  const s = createServer(async (q, r) => {
    if (vieja) { r.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'public, max-age=31536000, immutable' }); return r.end('<title>vieja</title>'); }
    const x = await fetch(baseURL + q.url); r.writeHead(x.status, { 'content-type': x.headers.get('content-type') ?? 'text/plain', 'cache-control': 'public, max-age=0, must-revalidate' }); r.end(Buffer.from(await x.arrayBuffer()));
  });
  await new Promise(ok => s.listen(0, ok)); const o = `http://localhost:${s.address().port}`, titulo = async r => { await page.goto('about:blank'); await page.goto(o + r); return page.title(); };
  await titulo('/'); vieja = false; expect(await titulo('/'), 'sin la cura sigue la vieja').toBe('vieja');
  const cura = page.waitForResponse(o + '/'); expect(await titulo('/?v=3')).toBe('Linky Sifrah'); await (await cura).finished();
  expect(await titulo('/')).toBe('Linky Sifrah'); s.close();
});
