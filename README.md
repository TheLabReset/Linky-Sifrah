# Linky · Sifrah

Generador de UTMs para Sifrah, desarrollado por **Reset Agency** (The Lab).

Versión: `v0.1.0-beta`

---

## Descripción

Linky-Sifrah es una herramienta web para generar URLs con parámetros UTM consistentes para las campañas de Sifrah en Meta, Google, TikTok y YouTube. Construye `utm_campaign`, `utm_medium`, `utm_source` y `utm_content` siguiendo la convención acordada con el cliente, sanitiza los inputs en vivo, valida URLs y mantiene un historial local con stats por división.

---

## Stack

- **HTML estático** + **CSS plano** con tokens del sistema Reset
- **JavaScript vanilla** con ES Modules nativos
- **Netlify** para deploy: publica `public/` tal cual, sin build
- SheetJS local en `public/vendor/` para el Excel
- Sin frameworks, sin TypeScript, sin dependencias en runtime

---

## Comandos

```bash
npm install        # instalar Playwright (solo para las pruebas)
npm run dev        # http://localhost:4273 con las cabeceras de netlify.toml
npm test           # pruebas; CHROMIUM_PATH=/ruta usa un Chromium ya instalado
```

---

## Estructura de carpetas

```
public/               lo ÚNICO que se publica
  index.html
  assets/css, assets/js   (antes css/ y src/, que se sirvieron con caché de un año)
  src/main.js         solo redirige a quien tenga la página vieja en caché
  vendor/             SheetJS
tests/                pruebas; tests/referencia/ es lo que hacía la herramienta original
docs/inventario.md    cada función y regla
docs/cliente/         archivo de bases del cliente (no se publica)
docs/historico/       prompt, MVP e identidad con que se construyó
netlify.toml
```

---

## Reglas de UTM

```
utm_campaign  =  sifrah-{mes3}-{division}
utm_medium    =  social-media   (branding/retail)
                 social-ads     (ecom)
utm_source    =  {plataforma}
utm_content   =  sifrah-{mes3}-{año2}-{division}-{obj_abrev}-[audiencia]-{formato}-{tema}-[version]
```

Componentes:

| Token            | Valores                                                                          |
|------------------|----------------------------------------------------------------------------------|
| `{mes3}`         | `ene, feb, mar, abr, may, jun, jul, ago, set, oct, nov, dic`                     |
| `{año2}`         | últimos 2 dígitos del año (ej: 2026 → `26`). Solo en `utm_content`.              |
| `{division}`     | `branding`, `retail`, `ecom`                                                     |
| `{obj_abrev}`    | `alc` (Alcance), `rpr` (Reproducciones), `traf` (Tráfico), `conv` (Conversiones) |
| `{audiencia}`    | solo si división = `ecom`. Valores: `lal`, `bbdd`, `advantage`, `intereses`, `rmkt` o custom |
| `{formato}`      | input libre con autocompletado, sanitizado                                       |
| `{tema}`         | input libre, sanitizado                                                          |
| `{version}`      | opcional, número 1–99                                                            |

### Lógica condicional

| Si...                              | Entonces...                                          |
|------------------------------------|------------------------------------------------------|
| División = `branding` o `retail`   | `medium = social-media` (auto-fill, readonly)        |
| División = `ecom`                  | `medium = social-ads` (auto-fill, readonly)          |
| División = `ecom`                  | aparece campo Audiencia (required)                   |
| División ≠ `ecom`                  | el campo Audiencia se oculta y se limpia             |
| URL = `+ Personalizada`            | aparece input libre debajo                           |
| Plataforma = `+ Personalizada`     | aparece input libre debajo                           |
| Audiencia = `+ Personalizada`      | aparece input libre debajo                           |

### Sanitización

Todo input libre que entra al UTM se procesa con dos funciones:

- `sanitizeLive(str)`: limpieza en vivo durante el typing. Pasa a minúsculas, quita tildes, ñ, emojis, comillas tipográficas, normaliza guiones largos, deja solo `[a-z0-9\-]`, convierte espacios a guiones, colapsa guiones repetidos. **No** trimea guiones extremos para no interrumpir al usuario.
- `sanitizeForUTM(str)`: aplica `sanitizeLive` y además trimea guiones de los extremos. Es la función que se usa al construir el UTM final.

Inputs con limpieza en vivo: `tema`, `formato`, `plataformaCustom`, `audienciaCustom`, `newAudValue`, `newFormato`.

---

## Sistema de catálogos editables

Todo lo siguiente se gestiona desde el modal **Ajustes** y se persiste en `localStorage`:

- **URLs precargadas** (7 seeds): home, nuestras tiendas, nueva colección, bisutería, bolsos y carteras, accesorios de cabello, ofertas Sifrah.
- **Audiencias** (5 seeds): LAL, BBDD, Advantage, Intereses, RMKT.
- **Formatos sugeridos** (9 seeds): carrusel, video, reel, estatico, collection, ppl, link, story, imagen.

Plataformas, meses y objetivos están cerrados (no editables desde la UI).

---

## Temas disponibles

5 temas predefinidos (cambiables desde el dropdown del header):

- **Dark** — verde neón sobre negro 
- **Light** — verde sobre blanco
- **Ocean** — cyan sobre azul oscuro
- **Forest** — verde bosque sobre fondo verde oscuro
- **Pink** — magenta sobre fondo vino (por defecto)

El tema seleccionado se persiste en `localStorage.linky_sifrah_theme`.

---

## Persistencia (localStorage keys)

| Key                     | Contenido                                        |
|-------------------------|--------------------------------------------------|
| `linky_sifrah_config`   | catálogos editables (URLs, audiencias, formatos) |
| `linky_sifrah_history`  | historial de UTMs generadas                      |
| `linky_sifrah_theme`    | tema seleccionado                                |
| `linky_sifrah_draft`    | borrador del formulario                          |

---

## Deploy

El proyecto se despliega como sitio estático en Netlify a partir de `public/`. El `netlify.toml` define las cabeceras de seguridad y de caché.

---

## Licencia

MIT — Reset Agency
