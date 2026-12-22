/* Linky Sifrah · catálogo
   Constantes y valores de fábrica. */
"use strict";

const LS = { config:'linky_sifrah_config', history:'linky_sifrah_history', theme:'linky_sifrah_theme', draft:'linky_sifrah_draft' };
const DIVISIONES = [ { id:'branding', label:'Branding', medium:'social-media' }, { id:'retail', label:'Retail', medium:'social-media' }, { id:'ecom', label:'Ecommerce', medium:'social-ads' } ];
/* «Otra» abre un campo para escribirla; lo escrito va en utm_source. */
const OTRA = 'custom';
const PLATAFORMAS = [ { id:'facebook', label:'Meta' }, { id:'google', label:'Google' }, { id:'tiktok', label:'TikTok' }, { id:'youtube', label:'YouTube' }, { id:OTRA, label:'Otra' } ];
const OBJETIVOS = [ { id:'alc', label:'Alcance' }, { id:'rpr', label:'Reproducciones' }, { id:'traf', label:'Tráfico' }, { id:'conv', label:'Conversiones' } ];

function getDefaultConfig(){
  const u = (id,label,url) => ({ id, label, url, isCore:true }), a = (id,label,value) => ({ id, label, value, isCore:true });
  return {
    urls: [ u('url_1','Home','https://sifrah.com/'), u('url_2','Nuestras tiendas','https://sifrah.com/pages/nuestras-tiendas'), u('url_3','Nueva colección','https://sifrah.com/collections/nueva-coleccion'), u('url_4','Bisutería','https://sifrah.com/collections/bisuteria'), u('url_5','Bolsos y carteras','https://sifrah.com/collections/bolsos-y-carteras-para-mujer'), u('url_6','Accesorios de cabello','https://sifrah.com/collections/accesorios-de-cabello'), u('url_7','Ofertas Sifrah','https://sifrah.com/collections/ofertas-sifrah') ],
    audiencias: [ a('aud_1','Lookalike (LAL)','lal'), a('aud_2','Base de datos (BBDD)','bbdd'), a('aud_3','Advantage+','advantage'), a('aud_4','Intereses','intereses'), a('aud_5','Remarketing (RMKT)','rmkt') ],
    formatos: ['carrusel','video','reel','estatico','collection','ppl','link','story','imagen']
  };
}
/* Lo guardado manda, sin lo dañado; si falta una de las tres listas, entra la de fábrica. */
function loadConfig(){
  const base = getDefaultConfig(), st = store.get(LS.config, null);
  if (!st || typeof st !== 'object') return base;
  const t = v => typeof v === 'string' && v, sana = { urls:u => u && t(u.label) && t(u.url), audiencias:a => a && t(a.label) && t(a.value), formatos:t };
  for (const k of Object.keys(base)) st[k] = Array.isArray(st[k]) ? st[k].filter(sana[k]) : base[k];
  return st;
}
