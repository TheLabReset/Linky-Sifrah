/* Linky Sifrah · app
   Estado, formulario, avisos, borrador, historial, listas y arranque. */
"use strict";

/* ============================================================ Estado */
const arreglo = v => Array.isArray(v) ? v : [];
const state = { config: loadConfig(), history: arreglo(store.get(LS.history, [])) };
const F = {}; let H, L;
const LIBRES = { otra:'otra', aud:'audiencia', fmt:'formato', tema:'tema' }; // campo que se limpia al escribir -> su data-f
const limpiezas = {};
const label = (lista, id) => lista.find(x => x.id === id)?.label ?? id ?? '';

/* ============================================================ Sugerencias
   Lo que la persona escribió va siempre primero: Tab o Enter lo dejan como está,
   y una sugerencia solo entra si se elige con las flechas o el mouse. */
function conLoEscrito(combo, grupos, propio = () => true){
  const t = combo ? combo.inp.value.trim() : ''; if (!t || !propio(t)) return grupos;
  const igual = grupos.flatMap(g => g.items).find(it => it.valor === t), q = norm(t);
  if (igual) return [{ items:[igual] }, ...grupos.map(g => ({ ...g, items:g.items.filter(it => it.valor !== t) }))];
  if (!grupos.some(g => g.items.some(it => norm(it.label).includes(q) || it.valor.includes(q)))) return grupos;
  return [{ label:'Lo que escribiste', items:[{ id:t, label:t, valor:t }] }, ...grupos];
}
const usados = (campo, fuera) => [...new Set(state.history.map(h => h[campo]).filter(v => v && enLink(v)))].filter(v => !fuera.includes(v)).slice(0,8).map(v => ({ id:v, label:v, valor:v }));
const sinHttps = u => u.replace(/^https?:\/\//,'');
const itemsAud = () => state.config.audiencias.map(a => ({ id:a.value, label:a.label, sub:a.value, valor:a.value }));
const itemsFmt = () => state.config.formatos.map(f => ({ id:f, label:f, valor:f }));
const gruposOtra = () => conLoEscrito(F.otra, [{ label:'Usadas antes', items:usados('plataforma', PLATAFORMAS.map(p => p.id)) }]);
const gruposAud = () => conLoEscrito(F.aud, [{ label:'De la lista', items:itemsAud() }, { label:'Usadas antes', items:usados('audiencia', state.config.audiencias.map(a => a.value)) }]);
const gruposFmt = () => conLoEscrito(F.fmt, [{ label:'De la lista', items:itemsFmt() }, { label:'Usados antes', items:usados('formato', state.config.formatos) }]);
const gruposTema = () => conLoEscrito(F.tema, [{ label:'Usados antes', items:usados('tema', []) }]);
function gruposPagina(){
  const lista = state.config.urls.map(u => ({ id:u.url, label:u.label, sub:sinHttps(u.url), valor:u.url })), ya = lista.map(i => i.id);
  const antes = [...new Set(state.history.map(h => h.urlDestino).filter(Boolean))].filter(u => !ya.includes(u)).slice(0,6).map(u => ({ id:u, label:sinHttps(u), valor:u }));
  return conLoEscrito(F.url, [{ label:'De la lista', items:lista }, { label:'Usadas antes', items:antes }], t => /^https?:\/\//i.test(t));
}

/* ============================================================ Qué hay y qué falta */
const leer = () => { const plat = radio('plat'), division = radio('div');
  return { url:F.url.value.trim(), division, plataforma: plat === OTRA ? F.otra.value : plat, objetivo:radio('obj'), audiencia: division === 'ecom' ? F.aud.value : '', formato:F.fmt.value, tema:F.tema.value, mes:F.mes.value, ano:F.ano.value, version:$('#fVer').value }; };
const NOMBRES = { pagina:'la página', division:'la división', plataforma:'la plataforma', otra:'el nombre de la plataforma', objetivo:'el objetivo', audiencia:'la audiencia', formato:'el formato', tema:'el tema', mes:'el mes', ano:'el año' };
function calcular(){
  const f = leer(), ur = leerURL(f.url), otra = radio('plat') === OTRA;
  const hay = { pagina:ur.ok, division:f.division, plataforma: otra || f.plataforma, otra: !otra || f.plataforma, objetivo:f.objetivo, audiencia: f.division !== 'ecom' || f.audiencia, formato:f.formato, tema:f.tema, mes:f.mes, ano:f.ano };
  const falta = Object.keys(hay).filter(k => !hay[k]), ok = !falta.length, utm = ok ? armar(f) : null;
  return { f, ur, falta, ok, utm, fin: ok ? linkFinal(ur.url, utm) : '' };
}
const textoFalta = r => r.falta.length > 1 ? `Faltan ${r.falta.length} campos` : r.falta[0] === 'pagina' && !r.ur.vacio ? 'Revisa la página' : `Falta ${NOMBRES[r.falta[0]]}`;

/* ============================================================ Avisos en el lugar
   Ninguno cambia el link: lo cambia la persona, si usa el botón. */
const boton = (hace, texto) => `<button type="button" class="link-btn" data-hace="${hace}">${esc(texto)}</button>`;
/* Qué se perdió al limpiar. Las mayúsculas y los espacios se ven solos en el campo. */
function quePerdio(crudo){
  const r = []; if (/[\u0300-\u036f]/.test(crudo.normalize('NFD').replace(/n\u0303/gi,'n'))) r.push('tildes');
  if (/ñ/i.test(crudo.normalize('NFC'))) r.push('ñ');
  if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(crudo)) r.push('emojis');
  if (/[^\p{L}\p{M}\p{N}\s\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\uFE0F\u200D—–-]/u.test(crudo)) r.push('signos');
  return r;
}
const NO_ENTRA = { tildes:'tildes', 'ñ':'ñ (queda n)', emojis:'emojis', signos:'signos' };
function avisoLimpieza(k){ const l = [...(limpiezas[k] || [])]; if (!l.length) return ''; const t = l.map(x => NO_ENTRA[x]); return avisoHTML(`En el link no van ${t.length > 1 ? `${t.slice(0,-1).join(', ')} ni ${t.at(-1)}` : t[0]}.`); }
/* ¿Una sola letra cambiada, de más o de menos? «ppa» y «ppl» conviven en los anuncios para el mismo formato. */
function unaLetra(a, b){ if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 3) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; return a.slice(i + (a.length >= b.length)) === b.slice(i + (b.length >= a.length)); }
/* Se parece a algo de la lista, o quedó a medias: se ofrece, no se cambia. */
function avisoCasi(k, items){ const v = enLink(F[k].value); if (v.length < 2 || items.some(i => i.valor === v)) return ''; const it = items.find(i => i.valor.startsWith(v) || enLink(i.label).startsWith(v)) ?? items.find(i => unaLetra(i.valor, v)); return it ? avisoHTML(`«${v}» va tal cual. «${it.label}» ya está en tu lista.`) + `<button type="button" class="link-btn" data-hace="usar-${k}" data-v="${esc(it.valor)}">Usar ${esc(it.valor)}</button>` : ''; }
const VACIO = {
  otra:'No tiene letras ni números, así que el link sale sin utm_source y Analytics no sabrá de qué plataforma vino.',
  aud:'No tiene letras ni números, así que la audiencia sale vacía y el link queda con dos guiones seguidos.',
  fmt:'No tiene letras ni números, así que el formato sale vacío y el link queda con dos guiones seguidos.',
  tema:'No tiene letras ni números, así que el tema sale vacío y el link termina en guion.' };
const avisoVacio = k => F[k].value && !enLink(F[k].value) ? avisoHTML(VACIO[k], 'bloquea') : '';

function avisoPagina(r){
  const s = r.f.url; if (r.ur.vacio) return '';
  const pegado = pegadoRaro(s), out = pegado.map(t => avisoHTML(t));
  if (r.ur.sinHttp){ const p = parseURL(s); return out.join('') + avisoHTML('La página tiene que empezar con http:// o https://.', 'bloquea') + (p.ok && !pegado.length ? boton('https', `Usar https://${s}`) : ''); }
  if (!r.ur.ok) return avisoHTML('Eso no es una dirección web. Pega el link tal como aparece en el navegador.', 'bloquea');
  const u = r.ur.url, host = u.hostname.replace(/^www\./,'');
  if (/\s/.test(s)) out.push(avisoHTML('Tiene un espacio adentro. Revisa que lo hayas pegado entero.'));
  if (host !== 'sifrah.com' && !pegado.length) out.push(avisoHTML(`Este link es de ${decodeURIComponent(host) || 'otro sitio'}, no de sifrah.com. Si es a propósito, sigue nomás.`));
  if (u.username || u.password) out.push(avisoHTML('Lleva un usuario o una clave a la vista. Quien abra el link los va a ver.', 'bloquea'));
  const ks = [...new Set(u.searchParams.keys())], quedan = ks.filter(k => /^utm_/i.test(k) && !UTM_KEYS.includes(k));
  if (ks.some(k => UTM_KEYS.includes(k))) out.push(avisoHTML('Ya traía UTM. En tu link van solo los nuevos.'));
  if (quedan.length) out.push(avisoHTML(`También trae ${quedan.join(' y ')}, y eso se queda en el link.`) + boton('quedan', `Quitar ${quedan.join(' y ')}`));
  if (/[?&]utm_/i.test(u.hash)) out.push(avisoHTML('Trae UTM después del #. Analytics no los lee ahí, pero se quedan en el link.') + boton('ancla', 'Quitar lo que va después del #'));
  return out.join('');
}
function avisoVersion(v){
  if ($('#fVer').validity.badInput) return avisoHTML('Eso no es un número. El link sale sin versión.');
  if (!v || /^[1-9]\d?$/.test(v)) return '';
  const n = Math.abs(Math.trunc(Number(v)));
  return avisoHTML(`Lo usual es un entero del 1 al 99. Así como está, el link termina en «-${v}».`) + (n >= 1 && n <= 99 ? `<button type="button" class="link-btn" data-hace="version" data-v="${n}">Usar ${n}</button>` : boton('version', 'Dejarlo sin versión'));
}
function avisos(){
  const r = calcular(), f = r.f;
  $('[data-f="audiencia"]').hidden = f.division !== 'ecom'; $('[data-f="otra"]').hidden = radio('plat') !== OTRA;
  ponerAviso('#avisoUrl', avisoPagina(r)); const mal = !r.ur.ok && !r.ur.vacio; F.url.inp.classList.toggle('bad', mal); F.url.inp.setAttribute('aria-invalid', String(mal));
  for (const [k, sel, casi] of [['otra','#avisoOtra'],['aud','#avisoAud',itemsAud],['fmt','#avisoFmt',itemsFmt],['tema','#avisoTema']]) ponerAviso(sel, avisoVacio(k) || (casi && document.activeElement !== F[k].inp && avisoCasi(k, casi())) || avisoLimpieza(k));
  ponerAviso('#avisoVer', avisoVersion(f.version));
  $$('.field.pide').forEach(el => { if (!r.falta.includes(el.dataset.f)) el.classList.remove('pide'); });
}
const HACE = {
  https(){ F.url.value = `https://${F.url.value.trim()}`; F.url.enfocar(); },
  quedan(){ const u = leerURL(F.url.value).url; [...u.searchParams.keys()].filter(k => /^utm_/i.test(k) && !UTM_KEYS.includes(k)).forEach(k => u.searchParams.delete(k)); F.url.value = u.toString(); F.url.enfocar(); },
  ancla(){ const u = leerURL(F.url.value).url; u.hash = ''; F.url.value = u.toString(); F.url.enfocar(); },
  version(x){ $('#fVer').value = x.dataset.v || ''; $('#fVer').focus(); },
  'usar-aud'(x){ F.aud.value = x.dataset.v; F.aud.enfocar(); }, 'usar-fmt'(x){ F.fmt.value = x.dataset.v; F.fmt.enfocar(); }
};

/* ============================================================ Link en vivo */
function vistaPrevia(){
  const r = calcular(), f = r.f, v = (x, n) => x ? esc(x) : hueco(n), b = x => `<b>${x}</b>`;
  const an = f.ano ? f.ano.slice(-2) : '', medium = mediumDe(f.division);
  const camp = `sifrah-${v(f.mes,'mes')}-${v(f.division,'división')}`;
  const cont = ['sifrah', v(f.mes,'mes'), v(an,'año'), v(f.division,'división'), v(f.objetivo,'objetivo')];
  if (f.division === 'ecom') cont.push(f.audiencia ? esc(enLink(f.audiencia)) : hueco('audiencia'));
  cont.push(f.formato ? esc(enLink(f.formato)) : hueco('formato'), f.tema ? esc(enLink(f.tema)) : hueco('tema')); if (f.version) cont.push(esc(f.version));
  const fuente = f.plataforma ? esc(enLink(f.plataforma)) : hueco('plataforma'), contenido = cont.join('-');
  let html;
  if (r.ok){ const i = r.fin.indexOf(r.utm.utm_source ? 'utm_source=' : 'utm_medium='); html = esc(r.fin.slice(0,i)) + b(esc(r.fin.slice(i))); }
  else {
    let base = hueco('página'), sep = '?', hash = '';
    if (r.ur.ok){ const x = sinUTM(r.ur.url); hash = x.hash; x.hash = ''; base = esc(x.toString()); sep = x.search ? '&amp;' : '?'; }
    html = `${base}${sep}${b(`utm_source=${fuente}&amp;utm_medium=${v(medium,'tipo de pauta')}&amp;utm_campaign=${camp}&amp;utm_content=${contenido}`)}${esc(hash)}`;
  }
  Panel.pintar({ html, mini: r.ok ? r.utm.utm_content : '', falta: r.ok ? '' : textoFalta(r), partes:[
    { id:'s', rotulo:'Plataforma', html: fuente || 'no sale' }, { id:'m', rotulo:'Tipo de pauta, según la división', html:v(medium,'división') }, { id:'c', rotulo:'Campaña', html:camp }, { id:'t', rotulo:'Contenido', html:contenido } ] });
}

/* ============================================================ Borrador
   Se guarda solo, con los valores finales. Lo de versiones anteriores carga igual. */
const Borrador = { t:0,
  guardar(){ clearTimeout(this.t); this.t = setTimeout(() => store.set(LS.draft, leer()), 400); },
  borrar(){ clearTimeout(this.t); try{ localStorage.removeItem(LS.draft); }catch{} },
  retomar(){ const d = store.get(LS.draft, null); if (!d || typeof d !== 'object') return;
    if (!['url','division','plataforma','objetivo','audiencia','formato','tema','version'].some(k => String(d[k] ?? '').trim())) return; // solo mes y año: mejor los de hoy
    cargar(d); const cuando = F.mes.value && F.ano.value ? `, en ${F.mes.label(F.mes.value).toLowerCase()} de ${F.ano.value}` : '';
    ponerAviso('#notaBase', avisoHTML(`Acá está lo que dejaste a medias${cuando}.`)); }
};
const cambio = () => { avisos(); vistaPrevia(); Borrador.guardar(); };

/* Pone en el formulario un borrador o una pieza del historial: los dos usan los mismos nombres. */
function cargar(d){
  Object.keys(limpiezas).forEach(k => delete limpiezas[k]);
  const p = String(d.plataforma ?? ''), conocida = PLATAFORMAS.some(x => x.id === p && x.id !== OTRA);
  setRadio('div', d.division || ''); setRadio('plat', !p ? '' : conocida ? p : OTRA); F.otra.value = conocida ? '' : p; setRadio('obj', d.objetivo || '');
  F.url.value = d.url || ''; F.aud.value = d.division === 'ecom' ? d.audiencia || '' : ''; F.fmt.value = d.formato || ''; F.tema.value = d.tema || '';
  if (d.mes) F.mes.value = d.mes; if (d.ano) F.ano.setGroups([{ items:aniosItems(d.ano) }], String(d.ano));
  $('#fVer').value = d.version || '';
}

/* ============================================================ Generar */
async function generar(){
  const r = calcular(); if (!r.ok){ Panel.decir(textoFalta(r) + '.', true); return pedir(r.falta); }
  const d = duplicado(r.utm); if (!d) return guardar(r);
  const nv = versionLibre(r.f), otraPagina = d.urlCompleta !== r.fin;
  $('#dupIgual').onclick = () => { $('#dlgDup').close(); guardar(r); };
  avisarDuplicado({ url:d.urlCompleta, texto:`La generaste el ${fecha(d.createdAt)}${otraPagina ? ', con otra página' : ''}. ¿Es la misma pieza?`,
    nueva:{ texto:`Es otra: crear la versión ${nv}`, hacer(){ $('#fVer').value = nv; avisos(); vistaPrevia(); guardar(calcular()); } } });
}
const revisando = new Set();
async function guardar(r){
  const f = r.f, u = r.utm;
  const e = { id:'utm_' + uid(), division:f.division, plataforma:f.plataforma, medium:u.utm_medium, objetivo:f.objetivo, audiencia:f.audiencia, formato:f.formato, tema:f.tema, mes:f.mes, ano:f.ano, version:f.version, urlDestino:f.url,
    ...u, urlCompleta:r.fin, createdAt:new Date().toISOString(), urlStatus:{ status:'checking', message:'Revisando la página…' } };
  state.history.unshift(e); store.set(LS.history, state.history); Borrador.borrar(); revisando.add(e);
  if (!H.filtrados().some(([h]) => h === e)){ H.g = '*'; setRadio('hg','*'); $('#hBuscar').value = ''; } // que se vea lo recién hecho
  Panel.hecho(await copiar(Panel.texto(r.fin))); H.pintar(e);
  const { kind, label:message, code } = await revisarPagina(e.urlCompleta); revisando.delete(e);
  const status = kind === 'ok' ? 'ok' : code >= 300 && code < 400 ? 'warning' : kind === 'err' || code === 'TIMEOUT' ? 'error' : 'unknown';
  e.urlStatus = { status, code, message }; store.set(LS.history, state.history); H.pintar();
}
/* Deja división, plataforma, mes y año. */
function nuevaPieza(){
  const f = leer(); cargar({ division:f.division, plataforma:f.plataforma, mes:f.mes, ano:f.ano }); if (radio('plat') !== OTRA) F.otra.value = '';
  Panel.limpio(); ponerAviso('#notaBase',''); $$('.field.pide').forEach(el => el.classList.remove('pide'));
  avisos(); vistaPrevia(); Borrador.borrar(); F.url.enfocar();
}

/* ============================================================ Historial */
function estadoDe(h){
  const s = h.urlStatus; if (!s || !s.status) return null;
  if (s.status === 'checking') return { kind:'gris', label: revisando.has(h) ? 'Revisando la página…' : 'No se alcanzó a revisar la página' };
  if (s.status === 'ok') return { kind:'ok', label:'La página responde' };
  if (s.status === 'warning') return { kind:'gris', label:'La página lleva a otra' };
  if (s.status === 'error') return s.code === 'TIMEOUT' ? { kind:'gris', label:'La página tardó demasiado' } : { kind:'err', label:`La página da error ${s.code ?? ''}`.trim() };
  return { kind:'gris', label:'No se pudo revisar la página' };
}
const mesDe = h => { const i = MES3.indexOf(h.mes); return i < 0 ? '' : `${MESES[i].toLowerCase()} ${h.ano}`; };
function filaDe(h){
  return { titulo:`${label(DIVISIONES, h.division)}, ${enLink(h.tema) || 'sin tema'}`, fecha:fecha(h.createdAt), url:h.urlCompleta, estado:estadoDe(h),
    detalle:[label(PLATAFORMAS, h.plataforma), label(OBJETIVOS, h.objetivo), h.audiencia, h.formato, mesDe(h), h.version && `versión ${h.version}`].filter(Boolean).join(', ') };
}
function usarDeBase(h){
  cargar({ ...h, url:h.urlDestino }); Panel.limpio(); cambio();
  ponerAviso('#notaBase', avisoHTML(`Cargaste la pieza del ${fecha(h.createdAt)}. Cambia lo que necesites.`));
  window.scrollTo({ top:0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); F.url.quieto = true; F.url.inp.focus({ preventScroll:true }); F.url.quieto = false;
}
/* Las 7 primeras son las del archivo de bases del cliente, con los mismos nombres y en el mismo orden. Bitly va vacío: lo llena el equipo. */
const COLS = [ ['utm_campaign',h=>h.utm_campaign??'',26],['utm_medium',h=>h.utm_medium??'',16],['utm_source',h=>h.utm_source??'',14],['utm_content',h=>h.utm_content??'',60],['URL destino',h=>h.urlDestino??'',50],['URL etiquetada',h=>h.urlCompleta??'',70],['Bitly',()=>'',25],
  ['fecha_creacion',h=>h.createdAt ? new Date(h.createdAt).toLocaleString('es-PE') : '',22],['division',h=>h.division??'',14],['plataforma',h=>h.plataforma??'',14],['objetivo',h=>h.objetivo??'',14],['audiencia',h=>h.audiencia||'',16],['formato',h=>h.formato??'',16],['tema',h=>h.tema??'',30],['mes',h=>h.mes??'',8],['año',h=>h.ano??'',8],['version',h=>h.version||'',10],['status_url',h=>h.urlStatus?.status||'pending',14] ];

/* ============================================================ Listas */
const C = () => state.config;
const ejemplo = (division, resto) => { const { anio, mes } = limaNow(); return ['sifrah', MES3[mes-1], String(anio).slice(-2), division, ...resto].join('-'); };
const deFabrica = it => it.isCore ? ['de fábrica'] : [];
const TABS = [
  { key:'urls', label:'Páginas', uno:'página', nota:'Aparecen al escribir en el campo Página.', items:()=>C().urls, nombre:it=>it.label, valor:it=>it.url, etiquetas:deFabrica, accion:it=>it.isCore ? null : 'quitar',
    campos:[{ id:'nombre', label:'Agregar página', ph:'Colección Pets' },{ id:'url', label:'Dirección completa', ph:'https://sifrah.com/…', mono:true }], previa:v=>v.nombre.trim() && v.url.trim(),
    agregar(v){ const label = v.nombre.trim(), url = v.url.trim();
      if (!label || !url) return { error:'Escribe el nombre y la dirección de la página.' };
      if (leerURL(url).sinHttp) return { error:'La dirección tiene que empezar con http:// o https://.' };
      if (!leerURL(url).ok) return { error:'Eso no es una dirección web. Pega el link tal como aparece en el navegador.' };
      if (C().urls.some(u => u.url === url)) return { error:'Esa dirección ya está en la lista.' };
      C().urls.push({ id:'url_' + uid(), label, url, isCore:false }); return { bien:`Agregaste ${label}.` }; } },
  { key:'audiencias', label:'Audiencias', uno:'audiencia', nota:'Solo se usan en Ecommerce.', items:()=>C().audiencias, nombre:it=>it.label, valor:it=>it.value, etiquetas:deFabrica, accion:it=>it.isCore ? null : 'quitar',
    campos:[{ id:'nombre', label:'Agregar audiencia', ph:'Performance Max' },{ id:'valor', label:'Valor en el link', ph:'pmax', mono:true }], previa:v=>v.nombre.trim() && enLink(v.valor) && ejemplo('ecom',['conv',enLink(v.valor),'formato','tema']),
    agregar(v){ const label = v.nombre.trim(), value = enLink(v.valor);
      if (!label || !value) return { error:'Escribe el nombre y el valor que va en el link, con letras o números.' };
      if (C().audiencias.some(a => a.value === value)) return { error:`Ya hay una audiencia que queda como ${value} en el link.` };
      C().audiencias.push({ id:'aud_' + uid(), label, value, isCore:false }); return { bien:`Agregaste ${label}. En el link queda como ${value}.` }; } },
  { key:'formatos', label:'Formatos', uno:'formato', nota:'Son sugerencias. En el campo Formato puedes escribir cualquier otro.', items:()=>C().formatos.map(f => ({ id:f, f })), nombre:it=>it.f, valor:it=>it.f, accion:()=>'quitar',
    campos:[{ id:'formato', label:'Agregar formato', ph:'short, vertical-video, story-multi', full:true }], previa:v=>enLink(v.formato) && ejemplo('branding',['alc',enLink(v.formato),'tema']),
    agregar(v){ const f = enLink(v.formato);
      if (!f) return { error:'Escribe el formato con letras o números.' };
      if (C().formatos.includes(f)) return { error:`${f} ya está en la lista.` };
      C().formatos.push(f); return { bien:`Agregaste ${f}.` }; } }
];

/* ============================================================ Atajos
   Ctrl o ⌘ + Enter lo pone Panel. */
async function atajos(e){
  if (!(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]')) return; const t = e.key.toLowerCase();
  if (t === 'k' && !e.shiftKey){ e.preventDefault(); const r = calcular(), k = r.falta[0] || 'pagina', el = $(`.field[data-f="${k}"]`)?.querySelector('input,.dd-btn'); el?.focus(); }
  if (t === 'c' && e.shiftKey){ const u = state.history[0]; if (!u) return Panel.decir('Todavía no hay links en el historial.', true); e.preventDefault(); const ok = await copiar(u.urlCompleta); Panel.decir(ok ? 'Copiaste el último link del historial.' : 'El navegador no dejó copiar.', !ok); }
}

/* ============================================================ Arranque */
function init(){
  $('#segDiv').innerHTML = opsHTML('div', DIVISIONES, ''); $('#segPlat').innerHTML = opsHTML('plat', PLATAFORMAS, ''); $('#segObj').innerHTML = opsHTML('obj', OBJETIVOS, '');
  const libre = (id, labelledby, placeholder, grupos, mas = {}) => new Combo($(id), { labelledby, placeholder, modo:'libre', mono:true, grupos, onChange:cambio, limpiar:sanitizeLive, ...mas });
  F.url  = libre('#cbUrl',  'lUrl',  'Elige una o pega la tuya', gruposPagina, { limpiar:undefined });
  F.otra = libre('#cbOtra', 'lOtra', 'pinterest, linkedin…', gruposOtra);
  F.aud  = libre('#cbAud',  'lAud',  'Elige una o escribe la tuya', gruposAud);
  F.fmt  = libre('#cbFmt',  'lFmt',  'carrusel, video, reel…', gruposFmt);
  F.tema = libre('#cbTema', 'lTema', 'love boho, bisutería, 30 off…', gruposTema);
  F.mes  = new Pill($('#ddMes'), { labelledby:'lMes', placeholder:'Elige el mes', onChange:cambio });
  F.ano  = new Pill($('#ddAno'), { labelledby:'lAno', placeholder:'Elige el año', onChange:cambio });
  const hoy = limaNow();
  F.mes.setGroups([{ items: MESES.map((m,i) => ({ id:MES3[i], label:m })) }], MES3[hoy.mes-1]);
  F.ano.setGroups([{ items: aniosItems() }], String(hoy.anio));

  const form = $('#form');
  /* antes de que el campo limpie, para poder decir qué no entró */
  form.addEventListener('input', e => { const k = Object.keys(LIBRES).find(k => F[k].inp === e.target); if (!k) return; const v = e.target.value; if (!v) return delete limpiezas[k]; quePerdio(v).forEach(x => (limpiezas[k] ??= new Set()).add(x)); }, true);
  form.addEventListener('focusout', () => setTimeout(avisos));
  form.addEventListener('change', e => { if (e.target.name === 'div' && e.target.value !== 'ecom') F.aud.value = ''; if (e.target.name === 'plat' && e.target.value !== OTRA) F.otra.value = ''; if (e.target.type === 'radio') cambio(); });
  $('#fVer').addEventListener('input', cambio);
  form.addEventListener('click', e => { const x = e.target.closest('[data-hace]'); if (x){ HACE[x.dataset.hace](x); cambio(); } });
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && e.target.tagName === 'INPUT'){ e.preventDefault(); $('#btnGen').click(); } });
  form.addEventListener('submit', e => e.preventDefault());
  $('#btnNueva').addEventListener('click', nuevaPieza);
  document.addEventListener('keydown', atajos);

  Panel.init(generar);
  H = new Historial({ datos:()=>state.history, fila:filaDe, grupo:{ items:DIVISIONES, de:h=>h.division },
    texto:h=>[h.utm_campaign, h.utm_content, h.tema, h.urlCompleta, h.formato, h.audiencia, h.objetivo, filaDe(h).titulo, filaDe(h).detalle].join(' '),
    onBase:usarDeBase, onQuitar(h){ state.history = state.history.filter(y => y !== h); store.set(LS.history, state.history); } });
  montarDescargas({ cols:COLS, datos:()=>state.history, archivo:()=>`utm_sifrah_${hoyLima()}`, hoja:'UTMs Sifrah', ancho:(n,i)=>COLS[i][2], onVaciar(){ state.history = []; store.set(LS.history, state.history); H.pintar(); } });
  L = new Listas({ tabs:TABS, textoRestaurar:'Se borran las páginas, audiencias y formatos que agregaste, y vuelven los formatos que quitaste. El historial no se toca.',
    onCambio(){ store.set(LS.config, state.config); avisos(); }, onRestaurar(){ state.config = getDefaultConfig(); },
    onAccion(k, a, it){ C()[k] = C()[k].filter(x => (x.id ?? x) !== it.id); } });
  $('#btnListas').addEventListener('click', () => L.abrir());
  montarPagina({ guardarTema:t => { try{ localStorage.setItem(LS.theme, t); }catch{} } });
  Borrador.retomar(); avisos(); vistaPrevia(); H.pintar();
  /* Hasta diciembre de 2026 la portada se sirvió con caché de un año. Quien llega con ?v=3
     (ver src/main.js) renueva esa copia, y desde ahí la dirección de siempre abre esta página. */
  if (location.search.includes('v=3')) fetch('/', { cache:'reload' }).catch(() => {});
  window.linky = { F, state };
}
document.addEventListener('DOMContentLoaded', init);
