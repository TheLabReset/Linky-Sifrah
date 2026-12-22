// La regla máxima: para una misma entrada, el link es el que daba la herramienta original.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import * as M from './referencia/manejar.mjs';

const leer = n => JSON.parse(readFileSync(new URL(`./referencia/${n}.json`, import.meta.url), 'utf8'));
const casos = leer('links'), config = leer('config');
const TAM = 80;

test('la referencia está completa', () => {
  expect(casos.length).toBe(912);
  expect(casos.filter(c => c.salida.urlFinal).length).toBe(860);
});

const grupos = [...Object.entries(Object.groupBy(casos, c => (c.grupo === 'con-config' ? 'con-config' : 'links')))];
for (const [grupo, lista] of grupos) for (let i = 0; i < lista.length; i += TAM) {
  test(`${grupo} ${i + 1}-${Math.min(i + TAM, lista.length)}: mismo link que el original`, async ({ page, baseURL }) => {
    const trozo = lista.slice(i, i + TAM);
    const res = await M.correr(page, baseURL + '/', trozo.map(c => c.entrada), grupo === 'con-config' ? { [M.CLAVES.config]: config } : {});
    expect(res).toEqual(trozo.map(({ limpio, salida }) => ({ limpio, salida })));
  });
}

for (const b of leer('borrador')) test(`borrador «${b.nombre}» se restaura y da el mismo link`, async ({ page, baseURL }) => {
  await M.abrir(page, baseURL + '/', { guardado: { [M.CLAVES.borrador]: b.guardado } });
  expect(await M.enviar(page)).toEqual({ limpio: b.limpio, salida: b.salida });
});
