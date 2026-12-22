# Nomenclatura UTM de Sifrah

La regla que arma Linky. La aprobaron el equipo y el cliente. El código está en `public/assets/js/utm.js` y `tests/referencia/links.json` guarda 860 links que no pueden cambiar.

## Estructura

```
utm_source   = {plataforma}
utm_medium   = social-media | social-ads
utm_campaign = sifrah-{mes}-{división}
utm_content  = sifrah-{mes}-{año}-{división}-{objetivo}[-{audiencia}]-{formato}-{tema}[-{versión}]
```

| Parte | Valores |
|---|---|
| plataforma | `facebook` (Meta), `google`, `tiktok`, `youtube`, u otra escrita a mano |
| medium | `social-media` en Branding y Retail, `social-ads` en Ecommerce |
| mes | `ene feb mar abr may jun jul ago set oct nov dic` |
| año | 2 dígitos, solo en `utm_content` |
| división | `branding`, `retail`, `ecom` |
| objetivo | `alc`, `rpr`, `traf`, `conv` |
| audiencia | solo con `ecom`: `lal`, `bbdd`, `advantage`, `intereses`, `rmkt`, u otra escrita a mano |
| formato, tema | texto libre, limpio |
| versión | opcional, el número tal como se escribió |

## Limpieza

Plataforma, audiencia, formato y tema escritos a mano pasan por estos pasos, en este orden: minúsculas, sin tildes, ñ a n, sin emojis, sin comillas tipográficas, guion largo a guion, fuera todo lo que no sea letra, número, espacio o guion, espacios a guion, guiones seguidos a uno. Al armar el link se quitan los guiones de los extremos.

Un signo se borra sin dejar separación: «1.5 kg» queda `15-kg`.

## Página de destino

- Tiene que empezar con `http://` o `https://`.
- Se quitan `utm_source`, `utm_medium`, `utm_campaign`, `utm_content` y `utm_term` si ya venían. Los demás parámetros y el `#ancla` se conservan.
- Las UTM van al final de los parámetros y antes del `#`.

## Casos raros que salen igual que siempre

La pantalla avisa y ofrece corregirlos, pero no cambia nada por su cuenta.

| Se escribe | Sale |
|---|---|
| versión `0`, `-3`, `1.5`, `007` | `…-0`, `…--3`, `…-1.5`, `…-007` |
| tema `---` | `…-video-` |
| formato o audiencia `---` | dos guiones seguidos |
| otra plataforma `---` | el link sale sin `utm_source` |
| página con `utm_id` u otro `utm_*` | se queda en el link |

## Dónde se pega en Meta

En «URL del sitio web» va el link entero. En «Parámetros de URL» van solo los UTM (`utm_source=…&utm_medium=…&utm_campaign=…&utm_content=…`): es lo que copia «Generar y copiar solo los UTM». Pegar ahí el link entero hace perder la plataforma.

`ppl` es el formato de la lista. En anuncios reales aparece también `ppa` para lo mismo: Linky avisa y no lo cambia.

## Ejemplo

```
Ecommerce · Google · Conversiones · Lookalike · carrusel · «colección love boho» · versión 1 · mayo de 2026
https://sifrah.com/collections/nueva-coleccion?utm_source=google&utm_medium=social-ads&utm_campaign=sifrah-may-ecom&utm_content=sifrah-may-26-ecom-conv-lal-carrusel-coleccion-love-boho-1
```
