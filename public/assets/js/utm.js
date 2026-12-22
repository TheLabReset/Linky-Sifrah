/* Linky Sifrah · reglas de las UTM
   Aprobadas por el equipo y el cliente. tests/referencia/links.json las congela:
   si una prueba de referencia falla, el cambio está mal, no la referencia. */
"use strict";

/* Limpieza mientras se escribe: a-z, 0-9 y guion. Conserva los guiones de los extremos para no cortar a quien escribe. */
function sanitizeLive(str){
  return String(str ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ñ/g,'n')
    .replace(/[\u{1F300}-\u{1FAFF}\u{1F600}-\u{1F64F}\u{2600}-\u{27BF}]/gu,'').replace(/[“”‘’]/g,'').replace(/[—–]/g,'-')
    .replace(/[^a-z0-9\s-]/g,'').replace(/\s+/g,'-').replace(/-{2,}/g,'-');
}
/* Al salir del campo no se recorta nada: así lo escrito queda igual que siempre en el historial y las descargas. */
const sanitizeValue = sanitizeLive;
/* Lo que entra al link: además, sin guiones en los extremos. «---» queda vacío. */
const enLink = str => sanitizeLive(str).replace(/^-+|-+$/g,'');

const mediumDe = division => DIVISIONES.find(d => d.id === division)?.medium || '';
/* e: { division, plataforma, objetivo, audiencia, formato, tema, mes, ano, version }, ya completo.
   La versión va tal cual, también 0 o decimal; un formato, tema o audiencia que queda vacío deja su guion. */
function armar(e){
  const c = ['sifrah', e.mes, String(e.ano).slice(-2), e.division, e.objetivo];
  if (e.division === 'ecom') c.push(enLink(e.audiencia));
  c.push(enLink(e.formato), enLink(e.tema));
  if (e.version) c.push(String(e.version));
  return { utm_source:enLink(e.plataforma), utm_medium:mediumDe(e.division), utm_campaign:`sifrah-${e.mes}-${e.division}`, utm_content:c.join('-') };
}

const UTM_KEYS = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];
/* Acepta lo mismo de siempre: cualquier dirección que empiece con http:// o https:// y el navegador entienda. */
function leerURL(raw){
  const s = String(raw ?? '').trim(); if (!s) return { ok:false, vacio:true };
  if (!/^https?:\/\//i.test(s)) return { ok:false, sinHttp:true };
  try{ return { ok:true, url:new URL(s) }; }catch{ return { ok:false }; }
}
/* Quita los UTM que ya traía y pone los nuevos después de los demás parámetros y antes del #. Una parte vacía no se pone. */
function sinUTM(url){ const x = new URL(url); UTM_KEYS.forEach(k => x.searchParams.delete(k)); return x; }
function linkFinal(url, utm){ const x = sinUTM(url); for (const [k,v] of Object.entries(utm)) if (v) x.searchParams.set(k,v); return x.toString(); }

/* Repetidos: las cuatro partes iguales. La versión siguiente mira todas las piezas que solo se distinguen por el número. */
const duplicado = utm => state.history.find(h => Object.entries(utm).every(([k,v]) => (h[k] ?? '') === v));
const sinVersion = h => h.version ? String(h.utm_content ?? '').slice(0, -(String(h.version).length + 1)) : h.utm_content;
function versionLibre(e){
  const { utm_source, utm_campaign, utm_content } = armar({ ...e, version:'' }); let max = 1;
  state.history.forEach(h => { if (h.utm_source === utm_source && h.utm_campaign === utm_campaign && sinVersion(h) === utm_content) max = Math.max(max, /^[1-9]\d?$/.test(h.version) ? Number(h.version) : 1); });
  return max + 1;
}
