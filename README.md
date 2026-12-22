# Linky Sifrah

Herramienta para armar los links etiquetados (UTM) de la pauta de Sifrah. La persona elige o escribe los campos, el link se arma en vivo, se copia con un clic y queda en un historial descargable.

Hecha por The Lab (Reset) sobre el sistema visual SiReset 3.0, con el rosado de la marca (`#FD0197`, el de sifrah.com). La nomenclatura está aprobada y no se toca: ver [docs/nomenclatura.md](docs/nomenclatura.md).

**Publicado:** https://linky-sifrah.netlify.app

## Uso local

Es un sitio estático: HTML, CSS y JavaScript sin paso de build.

```bash
npm install
npx playwright install chromium   # solo la primera vez, para las pruebas
PORT=4273 npm run dev             # http://localhost:4273
npm test                          # links de referencia, aceptación y accesibilidad AA
```

Para usar un Chromium ya instalado: `CHROMIUM_PATH=/ruta/al/chromium npm test`.

## Estructura

```
linky-sifrah/
├── public/                      ← lo único que se publica
│   ├── index.html               ← la pantalla y la ayuda
│   ├── favicon.svg
│   ├── assets/css/marca.css     ← el color de Sifrah, lo único visual propio
│   ├── assets/css/              ← base común: linky.css y fonts.css
│   ├── assets/fonts/            ← Bebas Neue y Montserrat, subconjunto latino
│   ├── assets/js/
│   │   ├── catalogo.js          ← divisiones, plataformas, objetivos y listas de fábrica
│   │   ├── utm.js               ← las reglas de las UTM: limpieza y armado del link
│   │   ├── app.js               ← formulario, avisos, borrador, historial y listas
│   │   └── tema.js, nucleo.js, componentes.js  ← base común
│   ├── src/main.js              ← manda a la página nueva a quien tenga la vieja en caché
│   └── vendor/                  ← SheetJS, se carga solo al descargar Excel
├── tests/
│   ├── referencia.spec.js       ← los links aprobados no cambian
│   ├── referencia/              ← lo que hacía la herramienta original, y cómo recrearlo
│   ├── linky.spec.js            ← pruebas de aceptación
│   ├── accesibilidad.spec.js    ← WCAG 2.2 AA en cada estado, oscuro y claro
│   ├── pantalla.mjs             ← cómo se maneja la pantalla desde las pruebas
│   └── visual.mjs, server.mjs   ← base común
├── docs/
│   ├── nomenclatura.md          ← la regla de las UTM
│   ├── decisiones.md            ← qué se decidió, quién y por qué
│   ├── inventario.md            ← cada función de la original y dónde quedó
│   ├── cliente/                 ← archivo de bases del cliente. No se publica
│   └── historico/               ← con qué se construyó la primera versión
├── scripts/                     ← nucleo.mjs y verificar-despliegue.sh
└── netlify.toml                 ← publicación, cabeceras de seguridad y caché
```

Los archivos de `js/` son scripts clásicos que se cargan en orden con `defer` y comparten el ámbito global.

## La base común de los tres Linky

Los archivos de `scripts/nucleo.mjs` son iguales, byte por byte, en Linky BAIC, Linky Sifrah y Linky San Fernando. Lo propio de cada marca vive en `marca.css`, `catalogo.js`, `utm.js`, `app.js` e `index.html`.

Si hay que cambiar la base: cámbiala, corre `node scripts/nucleo.mjs --sellar`, copia esos archivos y `nucleo.sha256` a los otros dos repos, y corre las pruebas de los tres. Una prueba falla si la base cambió sin sellarse.

## Cambiar las listas de fábrica

Están en `getDefaultConfig()`, en `catalogo.js`. **Ojo:** quien ya abrió la herramienta tiene su copia guardada y no ve el cambio hasta usar «Restaurar valores de fábrica» en Listas, que borra lo que haya agregado. Así funcionó siempre.

## Dónde se guardan los datos

Todo queda en el `localStorage` del navegador de cada persona. No hay servidor ni base de datos.

| Clave | Qué guarda |
|---|---|
| `linky_sifrah_history` | el historial |
| `linky_sifrah_config` | páginas, audiencias y formatos |
| `linky_sifrah_draft` | lo que quedó a medias |
| `linky_sifrah_theme` | `light` o `dark`, como texto |

Si alguien borra los datos de su navegador, pierde su historial: conviene descargarlo seguido.

## Despliegue

Netlify publica `public/` en cada push a `main`, sin comando de build. Para revisar un borrador o producción: `scripts/verificar-despliegue.sh <url>`.

Hasta diciembre de 2026 la portada se sirvió con caché de un año. Quien ya entró puede seguir viendo la versión vieja hasta recargar la página. Entrar una vez a https://linky-sifrah.netlify.app/?v=3 lo resuelve para siempre en ese navegador.

## Créditos

- Bebas Neue y Montserrat, licencia SIL Open Font License 1.1.
- SheetJS Community Edition, licencia Apache 2.0 (`public/vendor/LICENSE-sheetjs.txt`).
