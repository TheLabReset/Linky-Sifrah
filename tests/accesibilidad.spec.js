// WCAG 2.2 AA en cada estado de la pantalla, en oscuro y claro. Una prueba por tramo para que corran a la vez.
import { test } from '@playwright/test';
import { abrir, CLAVES, escribir, leer } from './pantalla.mjs';
import { ANCHOS, axe, bordes, expect, medidas } from './visual.mjs';
const tecla = (page, k = 'Escape') => page.keyboard.press(k);
const base = (page, i = 0) => page.locator('[data-act=base]').nth(i).click();
const TRAMOS = {
  async anchos(page, ver) { const b = await bordes(page); expect(b).toEqual([]); for (const w of ANCHOS) { await page.setViewportSize({ width: w, height: 900 }); await ver(w); } await page.locator('.gen:visible').click(); await ver('faltan campos'); },
  async lleno(page, ver) { await base(page, 1); for (const w of ANCHOS) { await page.setViewportSize({ width: w, height: 900 }); await ver(`lleno ${w}`); } },
  async avisos(page, ver) {
    await base(page, 1); await escribir(page, 'cbOtra', '---'); await escribir(page, 'cbAud', 'look'); await escribir(page, 'cbFmt', '---'); await escribir(page, 'cbTema', 'Año ¡nuevo!'); await page.fill('#fVer', '1.5');
    await escribir(page, 'cbUrl', 'https://a:b@otra.com/x y?utm_id=1&utm_source=2#z?utm_term=3');
    for (const w of [1440, 768, 320]) { await page.setViewportSize({ width: w, height: 900 }); await ver(`avisos ${w}`); }
    await escribir(page, 'cbUrl', 'sifrah.com'); await ver('página inválida');
  },
  async abiertos(page, ver) {
    await base(page); for (const c of ['cbUrl', 'cbAud', 'cbFmt', 'cbTema']) { await page.fill(`#${c}-i`, ''); await page.click(`#${c}-i`); await ver(c); await tecla(page); }
    await page.locator('#cbFmt-i').pressSequentially('car'); await ver('lo que escribiste'); await tecla(page); await page.click('#ddMes-b'); await ver('mes'); await tecla(page);
  },
  async dialogos(page, ver) {
    await base(page); await page.locator('#btnGen').click(); await ver('repetido'); await page.setViewportSize({ width: 320, height: 800 }); await ver('repetido 320'); await tecla(page);
    await page.click('#btnVaciar'); await ver('confirmar'); await tecla(page);
    for (const w of [1440, 320]) { await page.setViewportSize({ width: w, height: 800 }); await page.click('#btnAyuda'); await ver(`ayuda ${w}`); await tecla(page); }
  },
  async listas(page, ver) { await page.click('#btnListas'); for (const w of [1440, 390, 320]) { await page.setViewportSize({ width: w, height: 800 }); for (const k of ['urls', 'audiencias', 'formatos']) { await page.check(`#segListas input[value=${k}]`, { force: true }); await ver(`${k} ${w}`); } } },
};
for (const tema of ['dark', 'light']) for (const [n, recorrer] of Object.entries(TRAMOS)) test(`AA ${tema}: ${n}`, async ({ page }) => {
  await abrir(page, { guardado: { [CLAVES.historial]: leer('historial'), [CLAVES.config]: leer('config'), [CLAVES.tema]: tema } });
  const mal = {}; await recorrer(page, async q => { const m = [...await axe(page), ...await medidas(page)]; if (m.length) mal[q] = m; });
  expect(mal).toEqual({});
});

test('solo con teclado: se llena, se genera y se usa de base', async ({ page }) => {
  await abrir(page); const t = async (...ks) => { for (const k of ks) await page.keyboard.press(k); };
  await page.focus('#cbUrl-i'); await t('ArrowDown', 'Enter', 'Tab', 'Space', 'ArrowRight', 'ArrowRight', 'Tab', 'Space', 'Tab', 'Space', 'Tab');
  await expect(page.locator('#cbAud-i')).toBeFocused(); await page.keyboard.type('lal'); await t('Tab'); await page.keyboard.type('reel'); await t('Tab'); await page.keyboard.type('aro');
  await t('Tab'); await expect(page.locator('#ddMes-b')).toBeFocused(); await t('Enter', 'ArrowDown', 'Enter', 'Control+Enter');
  await expect(page.locator('#hBody .lnk')).toHaveText('https://sifrah.com/?utm_source=facebook&utm_medium=social-ads&utm_campaign=sifrah-jun-ecom&utm_content=sifrah-jun-26-ecom-alc-lal-reel-aro');
  await page.focus('[data-act=base]'); await t('Enter'); await expect(page.locator('#cbUrl-i')).toBeFocused();
});
