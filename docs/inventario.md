# Inventario de Linky Sifrah (original)

Todo lo que hace la herramienta en el commit `fba2d62`, para comprobar que un cambio no pierde nada.
Archivo y línea son de ese commit (`git show fba2d62:src/utm.js`). Los links, descargas y vistas
congelados están en `tests/referencia/`. Lo marcado con ⚠ es un comportamiento raro o un defecto;
la sección 14 dice qué se conserva a propósito y qué se arregló. La columna «Dónde quedó» dice
qué pasó con cada cosa en la interfaz nueva (1.0.0).

## 1. Pantalla

| Qué | Detalle | Dónde | Dónde quedó |
|---|---|---|---|
| Título de pestaña e icono | «Linky · RESET 2026 Sifrah»; `linky-logo.png` como favicon (el logo no aparece en la página) | index.html:6-7 | «Linky Sifrah»; `favicon.svg` rosado. El logo pasó a docs/historico |
| Encabezado | «Linky» y «RESET — Sifrah» | index.html:38-41 | «Linky Sifrah» |
| Botón Ajustes | abre la configuración | index.html:47-50 | botón Listas, arriba a la derecha |
| Botón Temas | abre un menú con 5 temas | index.html:52-74 | botón de claro u oscuro. **Baja aprobada:** claro sigue claro, los otros cuatro pasan a oscuro |
| Card «Crear Nueva UTM» | formulario y resultado | index.html:80-224 | formulario, y panel «Tu link» al lado (barra abajo en celular) |
| Card «Historial de UTMs» | contadores, descargas, borrar, búsqueda, filtros, lista | index.html:229-283 | Historial, todo el ancho |
| Pie | «Powered by THE LAB \| Linky Sifrah v0.1» | index.html:288 | «Powered by The Lab», sin número de versión (está en CHANGELOG) |
| Botón flotante de ayuda | abre la guía | index.html:294-296 | botón de ayuda, arriba a la derecha |
| Fuentes e iconos | Bebas Neue y Montserrat (Google Fonts); Lucide desde unpkg `@latest`. Si Lucide no carga, no hay iconos pero todo funciona | index.html:10-12, 28; utils.js:51-55 | mismas fuentes, servidas desde el sitio; iconos propios. Nada se pide afuera |
| Consola | «Linky Sifrah inicializado · v0.1.0-beta» | main.js:76, constants.js:64 | se quitó, no la usa nadie |
| Adaptable | cortes en 1000, 768, 480 px, pantallas bajas y anchas; respeta `prefers-reduced-motion` y `prefers-contrast` | css/responsive.css | probado a 1440, 1080, 1079, 768, 390 y 320 |

## 2. Campos del formulario

El orden de la tabla es el orden en pantalla. Los obligatorios llevan `*`. El formulario es `novalidate`
y `autocomplete="off"`: solo valida el código, no el navegador (index.html:84).

| Campo | Tipo | Opciones o regla | Ayuda / texto de ejemplo | Dónde | Dónde quedó |
|---|---|---|---|---|---|
| URL de Destino * | selector | «Seleccionar URL...», las URL del catálogo (texto = etiqueta, valor = URL) y «+ URL personalizada» | | index.html:87-93, form.js:29-48 | Página: se busca o se elige de la lista, o de las usadas antes |
| URL personalizada | texto `url`, solo si se elige la opción | sin limpieza en vivo; se recortan los espacios de los extremos | `https://sifrah.com/...` | index.html:92, form.js:128-131 | se pega en el mismo campo Página |
| División * | selector | Branding `branding`, Retail `retail`, Ecommerce `ecom` | | index.html:97-105 | opciones a la vista, mismos valores |
| Plataforma * | selector | Meta (FB / IG) `facebook`, Google `google`, TikTok `tiktok`, YouTube `youtube`, «+ Personalizada» | | index.html:106-115 | opciones a la vista, mismos valores; «Otra» en vez de «+ Personalizada» |
| Plataforma personalizada | texto, solo si se elige | limpieza en vivo | `ej: pinterest, linkedin` | index.html:116 | «¿Cuál plataforma?», con sugerencias de las usadas antes |
| Medium (insignia AUTO) | solo lectura | Branding y Retail `social-media`; Ecom `social-ads`; vacío sin división | `Se genera según división`; «Branding y Retail → social-media · Ecom → social-ads» | index.html:122-126, constants.js:34-38, form.js:178-179 | «Tipo de pauta, según la división» en el panel Tu link |
| Objetivo * | selector | Alcance `alc`, Reproducciones `rpr`, Tráfico `traf`, Conversiones `conv`; los cuatro para cualquier división | «En la UTM se abrevia (alc, rpr, traf, conv)» | index.html:127-137 | opciones a la vista, mismos valores |
| Audiencia * | selector, solo con Ecommerce | «Seleccionar...», las del catálogo y «+ Personalizada» | «Solo aplica a Ecommerce» | index.html:141-148, form.js:51-67 | se elige o se escribe en un solo campo, solo en Ecommerce |
| Audiencia personalizada | texto, solo si se elige | limpieza en vivo | `ej: pmax, sem` | index.html:146 | se escribe en el mismo campo Audiencia; no se guarda en la lista |
| Formato * | texto con sugerencias (`datalist`) | libre, con las sugerencias del catálogo; limpieza en vivo | `ej: carrusel, video, reel...`; «Sugerencias automáticas mientras escribes» | index.html:152-157, form.js:70-81 | igual, con sugerencias; la ayuda pasó al texto de ejemplo |
| Tema / Producto * | texto | libre, limpieza en vivo | `ej: nueva colección love boho, bisutería, 30 off`; «Campo libre · se sanitiza automáticamente» | index.html:158-162 | «Tema o producto»; ahora sugiere los usados antes |
| Mes * | selector | Enero `ene` … Agosto `ago`, Setiembre `set`, Octubre `oct` … Diciembre `dic`, más «Seleccionar...» | | index.html:167-184 | igual; sin la opción vacía, porque siempre arranca en el actual |
| Año * | selector | año anterior, actual y los dos siguientes; sin opción vacía | «Va al utm_content abreviado a 2 dígitos (ej: 26)» | index.html:185-189, form.js:84-98 | igual; el año de una pieza vieja se agrega a la lista al usarla de base |
| Número de versión (insignia OPCIONAL) | número, `min=1 max=99` | los límites no se aplican (⚠ sección 5) | `Solo si hay variantes creativas (1, 2, 3...)` | index.html:193-196 | «Versión, solo si hay variantes»; avisa si el número es raro, sin cambiarlo |
| Generar UTM | botón de envío | | | index.html:200-202 | «Generar y copiar»: además copia el link |
| Limpiar | botón | sección 7 | | index.html:203-205 | «Nueva pieza»: deja división, plataforma, mes y año |
| Atajos a la vista | «⌘+Enter generar · ⌘+K primer campo · ⌘+Shift+C copiar último» | | | index.html:207-209 | en la ayuda, sección Atajos; Ctrl+Enter también al pasar el mouse por el botón |

**Valores al abrir:** mes y año actuales (hora de la computadora), todo lo demás vacío (form.js:95, 101-106).

## 3. Condicionales

| Si… | Entonces… | Dónde | Dónde quedó |
|---|---|---|---|
| URL = «+ URL personalizada» | aparece el campo; al elegir otra opción se oculta y se vacía | form.js:161-171 | ya no aplica: un solo campo |
| Plataforma = «+ Personalizada» | igual | form.js:204-214 | «Otra» muestra el campo; al cambiar se oculta y se vacía |
| Audiencia = «+ Personalizada» | igual | form.js:217-227 | ya no aplica: un solo campo |
| División = Ecommerce | medium `social-ads`, aparece Audiencia, obligatoria | form.js:176-191 | Igual |
| División = Branding o Retail | medium `social-media`; Audiencia se oculta y se vacía, también la personalizada | form.js:186-199 | Igual |

## 4. Limpieza en vivo

**Dónde quedó:** igual, tecla por tecla (`sanitizeLive` en utm.js). El aviso ya no flota: sale debajo del campo y solo dice lo que se perdió (tildes, ñ, signos, emojis). Mayúsculas y espacios se ven en el mismo campo.

Se aplica en cada tecla o al pegar en tema, formato, plataforma personalizada y audiencia personalizada
(form.js:230-233), y en Ajustes en el valor de audiencia y el formato nuevo (config-ui.js:326-329).
No se aplica a URL ni a etiquetas.

Orden exacto (sanitize.js:25-37): minúsculas → quita tildes y diéresis (NFD) → ñ a n → quita emojis →
quita comillas tipográficas → guion largo o medio a guion normal → borra todo lo que no sea `a-z`, `0-9`,
espacio o guion → espacios a un guion → guiones seguidos a uno solo.

- Mientras se escribe se conservan los guiones de los extremos; al armar el UTM se recortan (sanitize.js:44-46).
- Los signos se borran sin dejar guion: `1.5 kg` → `15-kg`, `con_guion_bajo` → `conguionbajo`, `a+b=c` → `abc`.
- Las letras de otros alfabetos y las ligaduras se borran (`ß`, `ø`, `æ`, japonés, cirílico).
- El cursor se conserva aproximado, por diferencia de largo (sanitize.js:106-116).
- **Aviso de limpieza** (tipo advertencia, uno cada 1.2 s como máximo), con lo que aplique unido por « · »:
  «mayúsculas → minúsculas», «tildes removidas», «ñ → n», «espacios → guion», «comillas tipográficas eliminadas»,
  «guion largo → guion normal», «emojis eliminados», «caracteres especiales eliminados» (sanitize.js:55-86).
  Si el cambio no calza con ninguno (por ejemplo `_` o `ü`), no avisa.

## 5. Armado del link

| Parte | Regla | Dónde | Dónde quedó |
|---|---|---|---|
| `utm_source` | plataforma, limpia | utm.js:144 | Igual |
| `utm_medium` | según división | utm.js:143 | Igual |
| `utm_campaign` | `sifrah-{mes}-{división}`, sin año | utm.js:68-71 | Igual |
| `utm_content` | `sifrah-{mes}-{año2}-{división}-{objetivo}-[audiencia]-{formato}-{tema}-[versión]`; audiencia solo con Ecom | utm.js:78-88 | Igual |
| Orden en la URL | source, medium, campaign, content, al final de los parámetros que ya había y antes del `#ancla` | utm.js:52-61, 148-153 | Igual |
| UTM previos | se borran `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` (también repetidos) | utm.js:21, 31 | igual, y avisa «Ya traía UTM» |
| Se conservan | `utm_id`, `utm_source_platform`, `UTM_SOURCE` en mayúsculas, `fbclid`, parámetros repetidos, el ancla | utm.js:21 | igual; avisa si queda otro `utm_*` o UTM después del `#`, con un botón para quitarlo |
| URL normalizada | la rehace `URL` del navegador: host en minúsculas, `/` final si no hay ruta, `%20` del query a `+`, `:443` fuera, tildes codificadas | utm.js:56-60 | Igual |

Rarezas congeladas (⚠ se conservan, los links ya están aprobados):

- **Versión 0** entra (`…-0`); `00`, `01` y `007` entran con sus ceros; `100` entra aunque el máximo diga 99.
- **Versión negativa** deja doble guion (`…--1`); decimal deja punto (`…-1.5`); `1e1` entra literal.
- Versión `1,5` tecleada queda `15`; pegada queda vacía.
- **Tema, formato o audiencia «---»** (o un solo espacio): pasa la validación, queda `-` en el campo y vacío en el UTM
  (`…-video-`, o doble guion en medio).
- **Plataforma personalizada «---»**: el link sale **sin `utm_source`**, sin aviso.
- `https:// sifrah.com` (espacio tras `//`) se acepta y sale `https://%20sifrah.com/`.
- Acepta cualquier dominio, también `localhost` o uno con usuario y clave.

## 6. Generar: validaciones y resultado

**Dónde quedó:** todas las validaciones siguen, sin aviso flotante: el botón dice qué falta («Falta el tema», «Faltan 3 campos»), marca los campos y lleva al primero en el orden de la pantalla. Lo de http:// y la dirección inválida sale debajo de Página. El link se arma en vivo. Generar además copia. Un link repetido pregunta: copiar el que existe, crear la versión siguiente o guardarlo igual.

Se detiene en la primera que falle y muestra un aviso de error, en este orden (utm.js:125-141):

1. «Selecciona una URL de destino»
2. «La URL debe empezar con http:// o https://»
3. «URL inválida»
4. «Selecciona una división»
5. «Selecciona una plataforma» (también si la personalizada está vacía)
6. «Selecciona un objetivo»
7. «Ingresa un formato»
8. «Ingresa un tema»
9. «Selecciona un mes»
10. «Selecciona un año»
11. «Audiencia es obligatoria para Ecom» (también si la personalizada está vacía)

Si todo está bien (form.js:248-265): muestra la caja «URL final etiquetada» con el link y se desplaza hasta ella;
aviso «UTM generada»; borra el borrador; agrega el link arriba del historial; empieza a verificar la URL.
**El formulario queda lleno**, para generar la siguiente variante. Generar dos veces lo mismo crea dos filas.

**Copiar** (utm.js:187-205): copia el link; el botón dice «Copiado» 2 s; aviso «URL copiada al portapapeles» o «Error al copiar».

## 7. Limpiar

**Dónde quedó:** «Nueva pieza». Por decisión de la etapa nueva, deja división, plataforma, mes y año; vacía el resto y borra el borrador.

utm.js:211-235. Vacía el formulario, oculta los campos personalizados, Audiencia y el resultado, vacía Medium,
pone el mes actual, borra el borrador y avisa «Formulario limpio». No pide confirmación ni toca historial o ajustes.

- ⚠ **Defecto:** el año quedaba en el primero de la lista (el anterior: 2025 en 2026).
- ⚠ **Defecto:** si se limpiaba a menos de 400 ms de escribir, el borrador pendiente se guardaba después de limpiar,
  con el año equivocado, y aparecía al volver a abrir.

## 8. Borrador

**Dónde quedó:** igual: misma clave, misma forma, 400 ms; los viejos cargan. El aviso dice de qué mes es. Un borrador que solo trae mes y año se ignora, porque lo dejaba el defecto de Limpiar.

- Se guarda solo, 400 ms después del último cambio en el formulario (form.js:283-302), en `linky_sifrah_draft`:
  `{url, division, plataforma, objetivo, audiencia, formato, tema, mes, ano, version}`. Guarda valores finales:
  una URL o plataforma personalizada se guarda como su texto, no como «custom».
- Al abrir se restaura y avisa «Borrador restaurado» (main.js:65-68). Si el valor no está en el catálogo, pasa a
  personalizado (form.js:322-409). Audiencia solo se restaura con Ecom.
- Se borra al generar y al limpiar. Un formulario del todo vacío no pisa el borrador.
- Un borrador dañado se ignora sin error. Si su año ya no está en la lista, el año queda sin elegir.

## 9. Atajos de teclado

No funcionan con una confirmación abierta (main.js:92). Valen Ctrl o ⌘.

| Atajo | Hace | Dónde | Dónde quedó |
|---|---|---|---|
| Ctrl/⌘ + Enter | genera | main.js:98-107 | igual, y copia |
| Ctrl/⌘ + K | foco en el primer campo vacío (URL, división, plataforma, objetivo, audiencia si se ve, formato, tema, mes, año); si no falta nada, en URL | main.js:110-123 | Igual |
| Ctrl/⌘ + Shift + C | copia el último link del historial, «URL copiada»; sin historial, «Aún no has generado ninguna UTM» | main.js:126-135 | igual; el aviso sale en el panel Tu link |
| Escape | cancela la confirmación; si no hay, cierra ayuda y ajustes. ⚠ No cierra el menú de temas | modals.js:133-141 | cierra el diálogo o la lista abierta |
| Enter en un campo | envía el formulario (nativo) | | igual, con lo escrito; si una opción está marcada con las flechas, primero la acepta |

## 10. Historial

| Qué | Detalle | Dónde | Dónde quedó |
|---|---|---|---|
| Guardado | `linky_sifrah_history`, lo más nuevo primero, sin límite; si el almacenamiento está lleno o bloqueado sigue en memoria sin avisar | history.js:29-47, 59-63 | misma clave y misma forma; si no se puede guardar, ahora avisa |
| Contadores | Total, Branding, Retail, Ecom; siempre sobre todo el historial, no cambian con el filtro | history.js:175-185 | cantidades dentro del filtro: Todas, Branding, Retail, Ecommerce |
| Fila | campaña, estado, fecha y hora (`es-PE`), link completo, copiar y eliminar | history.js:147-168 | división y tema, fecha, detalle, estado, link; Copiar, Usar de base y Quitar. 50 a la vez |
| Copiar fila | «URL copiada» / «Error al copiar» | history.js:191-198 | el botón dice «Copiado» o «No se pudo» |
| Eliminar fila | confirma «Eliminar UTM»: «¿Eliminar esta UTM del historial? Esta acción no se puede deshacer.»; luego «UTM eliminada» | history.js:200-214 | Quitar, con confirmación |
| Borrar | vacío: «El historial ya está vacío». Si no, confirma «Limpiar historial»: «¿Borrar todas las UTMs del historial (N)? Considera exportar a CSV antes.» [Borrar todo]; luego «Historial borrado» | history.js:216-232 | Vaciar: pide escribir BORRAR. Con el historial vacío, el botón no aparece |
| Búsqueda | `Buscar en campaña, content, tema o URL...`; 150 ms de espera; sin distinguir mayúsculas; sin los espacios de los extremos. Busca en campaña, content, tema, link, formato, audiencia y objetivo. ⚠ Sí distingue tildes: «día» no encuentra `dia` | index.html:270, history.js:97-110, 255-261 | igual, y además ignora tildes y lee los nombres (Alcance, Meta) |
| Filtros | Todas, Branding, Retail, Ecom; se combinan con la búsqueda | index.html:272-277, history.js:246-252 | Igual |
| Al generar con filtro | el link nuevo se guarda, pero no se ve si no calza con el filtro activo | history.js:62 | el filtro se quita solo si iba a esconder lo recién hecho |
| Vacío | «Sin UTMs aún» / «Crea tu primera UTM con el formulario de arriba.» | history.js:118-127 | «Los links que generes aparecen acá.» |
| Sin resultados | «Sin coincidencias» / «Ningún UTM calza con el filtro o la búsqueda actual.» | history.js:133-142 | «Ningún link coincide con lo que buscas.» |
| Seguridad | todo texto de la persona se escapa antes de pintarse | utils.js:32-40 | igual, más una política de seguridad que bloquea scripts ajenos |

Forma de cada registro (utm.js:157-177): `id, division, plataforma, medium, objetivo, audiencia, formato, tema, mes, ano, version,
urlDestino, utm_source, utm_medium, utm_campaign, utm_content, urlCompleta, createdAt (ISO), urlStatus {status, code, message}`.

### Estados de verificación

Al generar se consulta el link final: HEAD y, si el navegador lo bloquea, GET sin CORS. 8 s de límite cada uno (validation.js:26-67).
Si la fila se eliminó mientras tanto, se descarta sin aviso (history.js:69).

| Estado | Etiqueta | Cuándo | Aviso | Dónde quedó |
|---|---|---|---|---|
| `checking` | Verificando... | consulta en curso. ⚠ Si se cierra la página antes, queda así para siempre | | «Revisando la página…»; si quedó a medias, «No se alcanzó a revisar la página» |
| `ok` | OK 200 | respondió bien, **o** la respuesta fue opaca | «URL verificada correctamente» | «La página responde» |
| `warning` | Redirect | HTTP 300-399 | «URL con redirect» | «La página lleva a otra» |
| `error` | Error | otro código HTTP, o más de 8 s (`TIMEOUT`) | «URL no accesible o con error» | «La página da error 404» o «La página tardó demasiado» |
| `unknown` | CORS | fallaron las dos consultas (también sin internet) | «URL no verificable (CORS)» | «No se pudo revisar la página» |
| sin `urlStatus` | sin etiqueta | registro antiguo; se descarga como `pending` | | Igual |

⚠ Si el destino no permite CORS, la respuesta opaca cuenta como «OK 200» aunque la página dé 404 (validation.js:59-61).

## 11. Descargas

**Dónde quedó:** CSV y Excel idénticos en columnas, orden y valores. La fecha del nombre ahora es la de Lima. La revisión de la página guarda los mismos estados.

Siempre exportan **todo** el historial, sin importar filtro ni búsqueda. Sin registros: «Sin UTMs para exportar».

- Nombre: `utm_sifrah_AAAA-MM-DD.csv` / `.xlsx`. ⚠ La fecha es UTC: desde las 7 p. m. de Lima sale la del día siguiente (export.js:71-73).
- 18 columnas (export.js:18-43). Las 7 primeras calzan con la fila de encabezados del archivo de bases del cliente:
  `utm_campaign, utm_medium, utm_source, utm_content, URL destino, URL etiquetada, Bitly` (Bitly siempre vacío),
  y siguen `fecha_creacion, division, plataforma, objetivo, audiencia, formato, tema, mes, año, version, status_url`.
- **CSV** (export.js:80-104): BOM UTF-8, todo entre comillas, coma, fin de línea CRLF. «CSV descargado».
- **Excel** (export.js:116-179): hoja «UTMs Sifrah», anchos por columna, todo como texto. Avisos «Cargando Excel...» y «Excel descargado».
  ⚠ **Defecto:** publicado nunca funcionó; siempre daba «Error al exportar Excel · usa CSV», porque importaba `xlsx` sin empaquetar.
  El estilo de encabezado (verde, negrita) se define pero SheetJS no lo escribe.

## 12. Ajustes

**Dónde quedó:** diálogo Listas. Misma clave y misma forma. La vista previa usa el mes actual.

Ventana «Configuración del Generador» con tres pestañas; recuerda la última mientras no se recargue. Se cierra con X, clic fuera o Escape.
Se guarda en `linky_sifrah_config` = `{urls:[{id,label,url,isCore}], audiencias:[{id,label,value,isCore}], formatos:[texto]}`.
Si falta una de las tres listas, se completa con la de fábrica; si está dañado, usa todo de fábrica (config.js:50-68).
No hay edición: solo agregar y eliminar.

| Pestaña | De fábrica | Agregar | Eliminar | Dónde quedó |
|---|---|---|---|---|
| **URLs** «URLs frecuentes de Sifrah» | Home, Nuestras tiendas, Nueva colección, Bisutería, Bolsos y carteras, Accesorios de cabello, Ofertas Sifrah (config.js:25-33) | «Agregar Nueva URL»: Etiqueta * y URL completa *. «Completa etiqueta y URL»; «La URL debe empezar con http:// o https://»; «Ya existe una URL con esa dirección»; «URL agregada» (config-ui.js:76-97) | las de fábrica no: insignia «Core» y botón «Protegido». Las propias («Custom») sí: «¿Eliminar la URL "X"?», «URL eliminada» (config-ui.js:99-110) | Listas, Páginas. Mismas reglas; además rechaza una dirección inválida |
| **Audiencias** «Audiencias de Ecommerce» | Lookalike (LAL) `lal`, Base de datos (BBDD) `bbdd`, Advantage+ `advantage`, Intereses `intereses`, Remarketing (RMKT) `rmkt` (config.js:34-40) | Etiqueta * y Valor en UTM * (limpieza en vivo). «Completa etiqueta y valor»; «Ya existe una audiencia con ese valor»; «Audiencia agregada» (config-ui.js:163-183) | igual que URLs: «¿Eliminar la audiencia "X"?», «Audiencia eliminada» (config-ui.js:185-196) | Listas, Audiencias. Mismas reglas |
| **Formatos** «Formatos sugeridos (autocompletado)» | carrusel, video, reel, estatico, collection, ppl, link, story, imagen (config.js:41) | Formato * (limpieza en vivo). «Ingresa un formato»; «Ya existe ese formato»; «Formato agregado» (config-ui.js:252-265) | **todos, también los de fábrica**: «¿Eliminar el formato "X"?», «Formato eliminado» (config-ui.js:267-276) | Listas, Formatos. Mismas reglas |

- Textos de ejemplo: `Ej: Colección Pets`, `https://sifrah.com/...`, `Ej: Performance Max`, `Ej: pmax, sem, prospecting`, `Ej: short, vertical-video, story-multi`.
- **Vista previa**: en URLs, «Las URLs configuradas aparecen en el dropdown **URL de Destino** del formulario.»; en Audiencias y Formatos, en vivo:
  `sifrah-may-26-ecom-conv-[Tu valor]-formato-tema` y `sifrah-may-26-branding-alc-[Tu formato]-tema` (config-ui.js:199-209, 278-288).
- Cada formato dice «Aparece como sugerencia al escribir formato»; cada audiencia muestra «UTM: valor».
- **Restaurar**: «¿Restaurar todos los valores por defecto? Se perderán los cambios personalizados de URLs, audiencias y formatos.»
  Avisa «Configuración restaurada». No toca historial, borrador ni tema (config-ui.js:294-309).
- Abrir «Agregar» pone el foco en el primer campo; Cancelar vacía y oculta; cerrar la ventana no.
- Al cambiar un catálogo, el formulario se actualiza al momento y conserva la URL elegida.
  ⚠ La audiencia elegida se pierde, y si era personalizada su campo queda a la vista con el texto pero sin contar (form.js:51-67).
  ⚠ Si se elimina la URL elegida, el selector queda en blanco.

## 13. Avisos, confirmaciones y temas

**Dónde quedó:** sin avisos flotantes: todo sale en el lugar. La confirmación es un diálogo nativo. El tema se guarda igual, como texto.

- **Avisos**: aparecen 2.5 s y se desvanecen; tipos éxito, advertencia, error y neutro; pueden acumularse (utils.js:16-25).
- **Confirmación** propia, no la del navegador; Cancelar, clic fuera y Escape cancelan. Botón rojo, salvo Restaurar (utils.js:73-107, modals.js:109-126).
- **Temas**: Oscuro `dark`, Claro `light`, Ocean Blue `ocean`, Forest Green `forest`, Pink `pink`. Por defecto **Pink** (theme.js:11-12).
  Se guarda en `linky_sifrah_theme` como texto simple; un valor desconocido vuelve a Pink. Marca el activo, cierra el menú y avisa «Tema: pink» (theme.js:16-56).
  El menú se cierra con clic fuera. ⚠ Sus opciones son `div`: no se alcanzan con teclado (index.html:58-72).
- **Ayuda**: se abre con el botón flotante; se cierra con X, clic fuera o Escape (modals.js:20-29).

## 14. Qué se conserva y qué se arregló

| Rareza | Estado |
|---|---|
| Todas las de la sección 5 (versión 0, negativa, decimal; «---»; sin `utm_source`) | se conservan: definen el link |
| Limpiar dejaba el año anterior y podía revivir el borrador | arreglado en la etapa 0 |
| Excel fallaba siempre | arreglado en la etapa 0 |
| «Verificando...» eterno, búsqueda con tildes, fecha UTC del archivo, audiencia perdida al tocar Ajustes, menú de temas sin teclado | arreglado en la interfaz nueva |
| «OK 200» con respuesta opaca | el dato se guarda igual (`ok`); la pantalla ya no afirma un 200: dice «La página responde». Sin permiso del otro sitio no se puede saber más |

## 15. Ayuda: texto completo

**Dónde quedó:** reescrita en el diálogo de ayuda con los mismos datos. Se corrigieron los dos errores de abajo y lo que ya no describe la pantalla (modal, toast, pestañas).

«Guía Completa del Generador UTM» (index.html:443-758), sacado de la página. Errores del original que conviene corregir si se reescribe:
dice que las opciones de fábrica «no se pueden borrar» (los formatos sí) y se coló un «su own modelo».

### ¿Qué es Linky?

Linky es la herramienta de Reset para crear URLs etiquetadas (UTM) de las campañas digitales de **Sifrah**. Las UTMs permiten identificar exactamente de dónde viene cada usuario, qué creatividad funcionó mejor y cómo distribuir el presupuesto en Google Analytics 4 y Looker Studio.

### ¿Por qué importa?

- **Medición precisa:** sabes exactamente qué pieza, audiencia o plataforma genera ventas
- **Optimización de presupuesto:** inviertes en lo que realmente performa
- **Reportes claros:** filtras por mes, división, audiencia o creatividad sin ambigüedad
- **Trazabilidad:** cada UTM cuenta una historia única, no se canibalizan datos

### División: Branding / Retail / Ecommerce

Sifrah trabaja con tres divisiones, cada una con un objetivo y una mecánica distinta:

| Característica | BRANDING | RETAIL | ECOMMERCE |
|---|---|---|---|
| **Medium auto** | `social-media` | `social-media` | `social-ads` |
| **Audiencia** | No aplica | No aplica | Sí (obligatoria) |
| **Objetivos típicos** | Alcance · Reproducciones | Alcance · Tráfico | Conversiones |
| **Ejemplo campaign** | `sifrah-may-branding` | `sifrah-may-retail` | `sifrah-may-ecom` |
| **Ejemplo content** | `sifrah-may-26-branding-alc-video-club-brillo` | `sifrah-may-26-retail-traf-estatico-30-off-2` | `sifrah-may-26-ecom-conv-lal-carrusel-love-boho-1` |

### Plataformas Disponibles

Etiquetas: Meta (FB / IG) · Google · TikTok · YouTube · + Personalizada

Si la plataforma del cliente cambia (ej: Pinterest), usa **+ Personalizada**: el valor se sanitiza automáticamente y queda como `utm_source`.

### Objetivos y Medium

**Objetivos disponibles (todos para las 3 divisiones):**

- **Alcance (alc):** maximizar impresiones
- **Reproducciones (rpr):** video views
- **Tráfico (traf):** llevar usuarios al sitio
- **Conversiones (conv):** generar compras o acciones específicas

**Medium (se genera automáticamente según división):**

- **Branding / Retail → `social-media`** (orgánico social pago tradicional)
- **Ecommerce → `social-ads`** (paid ads con audiencias específicas)

### Audiencia (solo Ecommerce)

El campo audiencia **solo aparece** cuando la división es Ecommerce. Identifica el segmento del público al que se le sirvió la creatividad:

- **LAL (Lookalike):** usuarios similares a clientes existentes
- **BBDD:** base de datos propia del cliente (CRM upload)
- **Advantage+:** audiencia automatizada de Meta Advantage
- **Intereses:** targeting por intereses declarados
- **RMKT (Retargeting):** usuarios que ya interactuaron con la marca
- **+ Personalizada:** cualquier otra (pmax, sem, prospecting...)

> [consejo] **Tip:** en el modal de Ajustes puedes agregar audiencias custom permanentes para no escribirlas cada vez.

### Cómo Filtrar en Google Analytics 4

**Ruta básica:**

```
Reports → Acquisition → Traffic Acquisition
```

**Por mes específico de un año:**

```
Session manual ad content CONTAINS "-may-26-"
(captura todas las UTMs de mayo 2026, sin importar división)
```

**Por año completo:**

```
Session manual ad content CONTAINS "-26-"
(captura todo el 2026)
```

**Por división específica:**

```
Session campaign ENDS WITH "-ecom" → solo Ecommerce
Session campaign ENDS WITH "-branding" → solo Branding
Session campaign ENDS WITH "-retail" → solo Retail
```

**Por audiencia (solo Ecom):**

```
Session manual ad content CONTAINS "-lal-" → Lookalike
Session manual ad content CONTAINS "-rmkt-" → Retargeting
Session manual ad content CONTAINS "-bbdd-" → Base de datos
```

**Por plataforma:**

```
Session source = "facebook" → Meta (FB+IG)
Session source = "google"
Session source = "tiktok"
Session source = "youtube"
```

> [consejo] **Consejo Pro:** usa **Explorations** en GA4 para análisis combinados (Source + Medium + Campaign + Content).

### Caracteres Prohibidos

Los campos libres (**tema**, **formato**, plataforma custom, audiencia custom) **se sanitizan automáticamente mientras escribes**. Aún así, esta es la regla:

> [aviso] NO uses estos caracteres:

```
• Espacios: "love boho" → se convierten en guiones
• Tildes: "promoción", "más" → se quitan
• Eñes: "diseño", "niño" → se reemplazan por n
• Puntuación española: "¿qué?", "¡wow!" → se eliminan
• Emojis: 🔥💚 → se eliminan
• Comillas tipográficas: "smart quotes" → se eliminan
• Especiales: %, &, #, ×, /, \, <, > → se eliminan
```

**Linky aplica esta limpieza automáticamente:**

```
[Tipeas] "Colección Niñas Otoño 2026"
[Linky] "coleccion-ninas-otono-2026"

[Tipeas] "🔥 30% OFF — Verano!"
[Linky] "30-off-verano"
```

**Tip:** verás un toast informativo cuando Linky haga limpiezas relevantes (tildes removidas, emojis eliminados, etc.).

### Ejemplos Prácticos

**Ejemplo 1 · Branding en Meta**

```
URL: https://sifrah.com/
División: Branding
Plataforma: Meta (FB / IG)
Objetivo: Alcance
Formato: video
Tema: lanzamiento club brillo
Mes / Año: Mayo / 2026

UTM generada:
utm_source=facebook
utm_medium=social-media
utm_campaign=sifrah-may-branding
utm_content=sifrah-may-26-branding-alc-video-lanzamiento-club-brillo
```

**Ejemplo 2 · Retail en TikTok**

```
URL: https://sifrah.com/collections/ofertas-sifrah
División: Retail
Plataforma: TikTok
Objetivo: Tráfico
Formato: estatico
Tema: 30 off verano
Versión: 2
Mes / Año: Mayo / 2026

UTM generada:
utm_source=tiktok
utm_medium=social-media
utm_campaign=sifrah-may-retail
utm_content=sifrah-may-26-retail-traf-estatico-30-off-verano-2
```

**Ejemplo 3 · Ecommerce en Google con audiencia LAL**

```
URL: https://sifrah.com/collections/nueva-coleccion
División: Ecommerce
Plataforma: Google
Objetivo: Conversiones
Audiencia: LAL
Formato: carrusel
Tema: colección love boho
Versión: 1
Mes / Año: Mayo / 2026

UTM generada:
utm_source=google
utm_medium=social-ads
utm_campaign=sifrah-may-ecom
utm_content=sifrah-may-26-ecom-conv-lal-carrusel-coleccion-love-boho-1
```

### Preguntas Frecuentes

- P: ¿Por qué Ecom usa audiencia y Branding/Retail no?
  R: Porque el modelo de medición de Ecom requiere identificar el segmento de público (LAL vs RMKT vs BBDD) para optimizar la inversión por audiencia. Branding y Retail tienen objetivos masivos (awareness, tráfico) y no necesitan ese nivel de granularidad.

- P: ¿Qué es exactamente `lal`?
  R: Lookalike Audience: usuarios que se parecen a tus mejores clientes existentes (basado en compras, interacciones o lista propia). Es uno de los tipos de targeting más rentables en Meta Ads y Google Ads.

- P: ¿El año va en utm_campaign también?
  R: No. `utm_campaign` es `sifrah-{mes}-{división}` (sin año). El año va solo en `utm_content` abreviado a 2 dígitos (ej: `26`). Esto facilita filtrar "todas las campañas de Mayo de cualquier año" en GA4.

- P: ¿Puedo agregar URLs / audiencias / formatos custom?
  R: Sí, en el modal de **Ajustes** hay 3 tabs (URLs, Audiencias, Formatos) donde puedes agregar y eliminar items. Los seed (badge **CORE**) no se pueden borrar; los tuyos sí.

- P: ¿Puedo exportar mi historial?
  R: Sí. Usa los botones **CSV** o **Excel** en la sección de historial. CSV incluye BOM UTF-8 (compatible con Excel/Sheets); Excel descarga un .xlsx con headers en español.

- P: ¿Qué pasa si la URL ya tiene UTMs?
  R: Linky elimina automáticamente cualquier `utm_*` preexistente antes de agregar los nuevos. Así pegas cualquier link y queda limpio.

- P: ¿Y si la URL tiene un fragment (`#anchor`)?
  R: Linky lo preserva. Los UTMs van entre el query y el fragment, igual que la spec de URLs requiere.

### Buenas Prácticas Finales

- Completa siempre todos los campos obligatorios marcados con *
- Sé descriptivo en **tema**: "club brillo" es mejor que "promo"
- Usa **versión** cuando hay 2-3 variantes creativas de la misma pieza
- Exporta el CSV regularmente: el historial vive en *localStorage* y se borra si limpias el caché
- Si pegas la URL en Meta/Google y la herramienta agrega su propio `utm_*`, ese gana — no es problema de Linky
- No reuses la misma UTM para piezas diferentes (perderás granularidad)

> [aviso] **RECUERDA:** Sifrah trabaja con 3 divisiones (Branding, Retail, Ecom). Cada una tiene su own modelo: respetar la división correcta es lo más importante para que los reportes lleguen a la persona correcta.
