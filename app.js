(function () {
'use strict';

/* ================= piccoli aiuti ================= */
const $ = s => document.querySelector(s);
const SVGNS = 'http://www.w3.org/2000/svg';
function el(tag, attr, ...figli) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const f of figli.flat()) if (f != null && f !== false) e.append(f);
  return e;
}
function svg(tag, attr) { const e = document.createElementNS(SVGNS, tag); for (const k in attr) e.setAttribute(k, attr[k]); return e; }
const lim = (v, a, b) => Math.max(a, Math.min(b, v));
const testo = v => typeof v === 'string' ? v.slice(0, 20000) : '';
const num = v => Number.isFinite(v) ? v : 0;
const nuovoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);   // in ordine di nascita: i colleghi si mettono in fila così
const r1 = v => Math.round(v * 10) / 10;

/* Icone degli strumenti: disegni fissi di questa pagina, mai testo scritto da qualcuno. */
const ICONE = {
  dati: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3"/>',
  grafico: '<path d="M4 20h16"/><path d="M7.5 20v-6M12 20V5M16.5 20v-9" stroke-width="2.6"/>',
  bersaglio: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".8"/>',
  documento: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  cartella: '<path d="M3 6h6l2 2.5h10V19H3z"/>',
  video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.3v5.4l4.6-2.7z"/>',
  immagine: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="M3.5 17.5l5.5-4.5 4 3 3-2 4.5 3.5"/>',
  foto: '<path d="M4 8h3.2l1.4-2h6.8l1.4 2H20v11H4z"/><circle cx="12" cy="13.2" r="3.2"/>',
  megafono: '<path d="M4 10v4h3l8 4.5v-13L7 10z"/><path d="M18 9.5c1.6 1.4 1.6 3.6 0 5M7.5 14l1 5h2.3l-.9-4.3"/>',
  messaggio: '<path d="M4 5h16v11h-9.5L6 20v-4H4z"/>',
  posta: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7.5l8.5 6 8.5-6"/>',
  calendario: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  orologio: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
  globo: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.3 3.8 5.2 3.8 8.5s-1.3 6.2-3.8 8.5c-2.5-2.3-3.8-5.2-3.8-8.5s1.3-6.2 3.8-8.5z"/>',
  lente: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/>',
  ingranaggio: '<circle cx="12" cy="12" r="2.8"/><circle cx="12" cy="12" r="6.4"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.4 5.4l2.1 2.1M16.5 16.5l2.1 2.1M5.4 18.6l2.1-2.1M16.5 7.5l2.1-2.1"/>',
  robot: '<rect x="5" y="8" width="14" height="11" rx="2.5"/><path d="M12 8V5M9.5 12.5V14M14.5 12.5V14M2.5 12.5v3M21.5 12.5v3"/><circle cx="12" cy="3.8" r="1.2"/>',
  codice: '<path d="M8.5 7l-5 5 5 5M15.5 7l5 5-5 5M13.5 5l-3 14"/>',
  nuvola: '<path d="M7 18.5a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10.6a4 4 0 0 1-.5 7.9z"/>',
  telefono: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18h2"/>',
  microfono: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M8.5 21h7"/>',
  persone: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.8 14.2c2.4.4 4.2 2.6 4.2 5.3"/>',
  cuore: '<path d="M12 20s-7.5-4.6-7.5-10.2a4.2 4.2 0 0 1 7.5-2.6 4.2 4.2 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z"/>',
  stella: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
  lampadina: '<path d="M9.5 17.5h5M10.5 20.5h3M9.5 17.5v-2.7C7.9 13.7 7 12 7 10a5 5 0 0 1 10 0c0 2-.9 3.7-2.5 4.8v2.7"/>',
  soldi: '<circle cx="12" cy="12" r="8.5"/><path d="M15.3 8.8c-.8-.9-1.7-1.3-2.8-1.3-2.2 0-3.7 1.9-3.7 4.5s1.5 4.5 3.7 4.5c1.1 0 2-.4 2.8-1.3M7 11h5.5M7 13.2h5.5"/>',
  chiave: '<circle cx="8" cy="15.5" r="4"/><path d="M11 12.5L19.5 4M16.5 7l2.5 2.5M14 9.5l2 2"/>',
  scarica: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M4.5 19.5h15"/>',
};
const NOMI_ICONE = { dati: 'Banca dati', grafico: 'Numeri', bersaglio: 'Obiettivo', documento: 'Documento', cartella: 'Cartella', video: 'Video', immagine: 'Immagine', foto: 'Foto', megafono: 'Pubblicazione', messaggio: 'Messaggi', posta: 'Posta', calendario: 'Calendario', orologio: 'Orologio', globo: 'Web', lente: 'Ricerca', ingranaggio: 'Programma', robot: 'Intelligenza artificiale', codice: 'Codice', nuvola: 'Nuvola', telefono: 'Telefono', microfono: 'Voce', persone: 'Persone', cuore: 'Follower', stella: 'Stella', lampadina: 'Idee', soldi: 'Soldi', chiave: 'Chiavi', scarica: 'Download', lettere: 'Iniziali del nome' };
const COLORI = { blu: '#2563eb', verde: '#16a34a', arancio: '#ea580c', rosa: '#db2777', viola: '#7c3aed', grigio: '#52525b', nero: '#18181b' };
const TIPI = ['agente', 'persone', 'strumento'];
const NOME_TIPO = { agente: 'Agente', persone: 'Persone', strumento: 'Strumento o dati' };
const SENZA = { agente: 'Agente senza nome', persone: 'Persone senza nome', strumento: 'Strumento senza nome' };

function icona(nome, lato) {
  const s = svg('svg', { viewBox: '0 0 24 24', width: lato, height: lato, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  s.innerHTML = ICONE[nome] || ICONE.dati;
  return s;
}
function iniziali(nome) {
  const p = nome.trim().split(/\s+/).filter(Boolean);
  if (!p.length) return '?';
  return (p.length === 1 ? p[0].slice(0, 2) : p[0][0] + p[1][0]).toUpperCase();
}
function tessera(n, mini) {
  const t = el('span', { class: 'tessera' + (mini ? ' mini' : '') });
  t.style.background = COLORI[n.colore] || COLORI.blu;
  if (n.icona === 'lettere') t.textContent = iniziali(n.nome); else t.append(icona(n.icona, mini ? 18 : 30));
  return t;
}

/* ================= modello ================= */
const S = {
  schemi: new Map(), sid: null, nodi: new Map(), archi: new Map(),
  sel: null, scelta: null, collega: null, vista: { x: 0, y: 0, k: 1 },
  caricati: { schemi: false, nodi: false, archi: false },
  confermato: false, locale: false, lento: false, guasto: false,
};
const nSchema = (id, d) => ({ id, nome: testo(d && d.nome).slice(0, 200), creato: num(d && d.creato), auto: !(d && d.auto === false) });
function nNodo(id, d) {
  d = d || {};
  return {
    id, tipo: TIPI.includes(d.tipo) ? d.tipo : 'agente', nome: testo(d.nome), x: num(d.x), y: num(d.y), px: num(d.x), py: num(d.y),   // px, py: il posto scritto nel database
    istruzioni: testo(d.istruzioni), compito: testo(d.compito), nota: testo(d.nota),
    icona: d.icona === 'lettere' || Object.hasOwn(ICONE, d.icona) ? d.icona : 'dati',
    colore: Object.hasOwn(COLORI, d.colore) ? d.colore : 'blu',
  };
}
function nArco(id, d) {
  d = d || {};
  const anche = d.tipo !== 'accesso' && Array.isArray(d.anche) ? [...new Set(d.anche)].filter(x => typeof x === 'string' && x && x !== d.a && x !== d.da).slice(0, 20) : [];   // gli altri a cui arriva la stessa freccia
  return { id, anche, tipo: d.tipo === 'accesso' ? 'accesso' : 'istruzioni', da: testo(d.da), a: testo(d.a), etichetta: testo(d.etichetta).slice(0, 600), nota: testo(d.nota), livello: d.livello === 'modifica' ? 'modifica' : 'vede' };
}
function corpoNodo(n) {
  const b = { tipo: n.tipo, nome: n.nome, x: n.x, y: n.y };
  if (n.tipo === 'agente') { b.istruzioni = n.istruzioni; b.compito = n.compito; }
  else if (n.tipo === 'persone') b.compito = n.compito;
  else { b.icona = n.icona; b.colore = n.colore; b.nota = n.nota; }
  return b;
}
const corpoArco = a => a.tipo === 'accesso' ? { tipo: 'accesso', da: a.da, a: a.a, livello: a.livello, nota: a.nota } : { tipo: 'istruzioni', da: a.da, a: a.a, etichetta: a.etichetta, ...(a.anche.length ? { anche: a.anche } : {}) };
const arrivi = a => [a.a, ...a.anche].filter(id => S.nodi.has(id));                    // a chi arriva davvero, adesso
const rami = a => a.anche.length ? arrivi(a).map((id, i) => ({ id: a.id + (i ? '~' + id : ''), tipo: a.tipo, da: a.da, a: id, etichetta: a.etichetta, fascio: a.id })) : [a];   // come la vede ordine.js: un ramo per ogni arrivo
const nomeDi = n => n ? (n.nome.trim() || SENZA[n.tipo]) : '?';
const perNome = (a, b) => nomeDi(a).localeCompare(nomeDi(b), 'it');
const pNodo = id => 'schemi/' + S.sid + '/nodi/' + id;
const pArco = id => 'schemi/' + S.sid + '/archi/' + id;
const pTesto = id => 'schemi/' + S.sid + '/testi/' + id;                          // le istruzioni di un agente: un documento loro, possono essere lunghissime
const istruzioniDi = n => (testi && testi.leggi(pTesto(n.id))) || n.istruzioni;
const schemiOrdinati = () => [...S.schemi.values()].sort((a, b) => a.creato - b.creato || a.nome.localeCompare(b.nome, 'it'));

/* ================= dati: database condiviso, oppure memoria di questo dispositivo ================= */
const CHIAVE = 'schemi-agentici-v1';
let db = null, locale = null, testi = null;
const coda = new Map();     // percorso -> ultima scrittura (una alla volta per documento)
const attese = new Map();   // percorso -> { patch, t } ritocchi non ancora mandati
const nuovi = new Set();    // creati qui, non ancora confermati
const tolti = new Set();    // eliminati qui, da non far riapparire
const visteDoc = new Map(); // percorso -> ultima istantanea vista
let inCorso = 0, erroreSalva = false, stacca = [], tLento = 0, tLoc = 0;

function msgErrore(e) {
  const c = e && e.code;
  if (c === 'quota_exceeded') return 'Spazio pieno: elimina qualcosa e riprova.';
  if (c === 'invalid_argument') return 'Modifica non salvata: forse qui puoi solo guardare.';
  if (c === 'revoked') return 'Questo dispositivo non è più dentro: non posso salvare.';
  if (c === 'offline') return 'Senza rete: questa modifica non è stata salvata.';
  return 'Modifica non salvata. Riprova tra poco.';
}
function accoda(path, fn) {
  inCorso++; stato();
  const prova = () => fn().catch(e => e && e.code === 'unavailable' ? new Promise(r => setTimeout(r, 400 + Math.random() * 700)).then(fn) : Promise.reject(e));
  const p = (coda.get(path) || Promise.resolve()).then(prova).then(() => { erroreSalva = false; return true; }, e => { erroreSalva = true; avviso(msgErrore(e)); return false; })
    .then(ok => { inCorso--; if (coda.get(path) === p) { coda.delete(path); if (!attese.has(path)) sopra.delete(path); } stato(); return ok; });
  coda.set(path, p);
  return p;
}
function scrivi(path, dati, nuovo, muto) {
  if (!db) { salvaLocale(); return Promise.resolve(true); }
  if (!muto) segna([{ path, intero: true, prima: ultimo(path), dopo: { ...dati } }]);
  sopra.set(path, { ...dati });
  if (nuovo) nuovi.add(path);
  return accoda(path, () => db.doc(path).set(dati)).then(ok => { nuovi.delete(path); return ok; });
}
function ritocca(path, patch, ms) {
  if (!db) return salvaLocale();
  segna([ritocco(path, patch)], ms > 0);
  let a = attese.get(path);
  if (!a) attese.set(path, a = { patch: {}, t: 0 });
  Object.assign(a.patch, patch); clearTimeout(a.t);
  if (ms) { a.t = setTimeout(() => manda(path), ms); stato(); } else manda(path);
}
function manda(path) {
  const a = attese.get(path); if (!a || !db) return;
  clearTimeout(a.t); attese.delete(path);
  accoda(path, () => db.doc(path).update(a.patch));
}
function ritoccaInsieme(lista) {                         // più ritocchi in una scrittura sola: gli altri li vedono arrivare tutti insieme
  if (!db) return salvaLocale();
  for (const [p] of lista) manda(p);
  segna(lista.map(([p, d]) => ritocco(p, d)));
  accoda(lista[0][0], () => db.insieme(lista)).then(() => { for (const [p] of lista) if (!coda.has(p) && !attese.has(p)) sopra.delete(p); });
}
function mandaTutto() { for (const p of [...attese.keys()]) manda(p); if (testi) { testi.fissaTutto(); testi.mandaTutto(); } if (S.locale) scriviLocale(); }
function togli(path, muto) {
  if (!db) { salvaLocale(); return Promise.resolve(true); }
  if (!muto) { const prima = ultimo(path); if (prima) segna([{ path, intero: true, prima, dopo: null }]); }
  sopra.set(path, null);
  const a = attese.get(path); if (a) { clearTimeout(a.t); attese.delete(path); }
  tolti.add(path);
  return accoda(path, () => db.doc(path).delete()).then(ok => { setTimeout(() => tolti.delete(path), 5000); return ok; });
}
/* ---------- «Annulla»: ogni azione ricorda com'erano prima i documenti che ha toccato ---------- */
// Un'azione è tutto quello che parte dallo stesso tocco; quando si scrive, tutto quello che si scrive di fila nella stessa casella.
// Annullando si rimette solo ciò che è ancora come l'ho lasciato io: se nel frattempo l'ha cambiato un altro, il suo lavoro resta.
const sopra = new Map();    // percorso -> com'è adesso qui, finché la scrittura non è arrivata al deposito
const fatte = [], rifare = [];
let aperta = null, annullando = false;
const ultimo = path => { const d = sopra.has(path) ? sopra.get(path) : db.vedi(path); return d ? { ...d } : null; };
const valore = (d, k) => d && d[k] !== undefined ? d[k] : k === 'auto' ? true : k === 'anche' ? [] : '';
const uguali = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function ritocco(path, patch) {
  const ora = ultimo(path) || {}, prima = {};
  for (const k in patch) prima[k] = valore(ora, k);
  sopra.set(path, { ...ora, ...patch });
  return { path, prima, dopo: { ...patch } };
}
function segna(cambi, scrivendo) {
  const t = Date.now(), u = fatte[fatte.length - 1], sid = cambi[0].path.split('/')[1];
  rifare.length = 0;
  if (scrivendo && u && u.scrivendo && u.sid === sid && (cambi[0].dopo.testo === undefined ? t - u.t < 5000 : t - u.t < 2500 && t - u.da < 20000) && uguali([u.cambi[0].path, Object.keys(u.cambi[0].dopo)], [cambi[0].path, Object.keys(cambi[0].dopo)])) { Object.assign(u.cambi[0].dopo, cambi[0].dopo); u.t = t; return segnaAnnulla(); }
  if (!aperta || aperta.sid !== sid) {
    aperta = { sid, cambi: [], t, da: t, scrivendo: !!scrivendo }; fatte.push(aperta); if (fatte.length > 100) fatte.shift();
    setTimeout(() => { aperta = null; }, 0);
  }
  for (const c of cambi) {
    const v = aperta.cambi.find(x => x.path === c.path);
    if (v && !c.intero && v.dopo) { for (const k in c.prima) if (!v.intero && !(k in v.prima)) v.prima[k] = c.prima[k]; Object.assign(v.dopo, c.dopo); } else aperta.cambi.push(c);
  }
  segnaAnnulla();
}
function segnaAnnulla() { $('#b-annulla').disabled = !fatte.length || annullando; $('#b-rifai').hidden = !rifare.length; $('#b-rifai').disabled = annullando; }
function racconta(e) {
  const c = e.cambi, uno = c.find(x => x.path.includes('/nodi/')) || c[0], chi = k => { const d = uno.path.includes('/nodi/') ? { ...(db.vedi(uno.path) || {}), ...(uno.prima || {}), ...(uno.dopo || {}) } : null; return d && d.nome && d.nome.trim() ? k + ' «' + d.nome.trim().slice(0, 40) + '»' : k.replace(/ di$/, ''); };
  if (/^schemi\/[^/]+$/.test(uno.path) && uno.intero) return uno.dopo ? 'schema nuovo' : 'schema eliminato';
  if (uno.intero) return uno.path.includes('/archi/') ? (uno.dopo ? 'collegamento nuovo' : 'collegamento tolto') : uno.dopo ? 'blocco nuovo' : chi('eliminazione di');
  const k = Object.keys(uno.dopo);
  if (k.includes('x')) { const m = c.filter(x => x.dopo && 'x' in x.dopo && (x.dopo.x !== x.prima.x || x.dopo.y !== x.prima.y)); return m.length === 1 && c.length === 1 ? chi('spostamento di') : 'spostamento'; }
  if (k.includes('testo')) return 'testo delle istruzioni';
  if (k.includes('auto')) return 'ordine automatico';
  if (k.includes('livello')) return 'tipo di accesso';
  if (k.includes('da')) return k.includes('a') ? 'direzione della freccia' : 'partenza del collegamento';
  if (k.includes('a') || k.includes('anche')) return 'arrivo del collegamento';
  if (k.includes('icona') || k.includes('colore')) return chi('aspetto di');
  return k.includes('nome') ? 'nome' : 'testo';
}
async function annulla(indietro) {
  const pila = indietro ? fatte : rifare;
  if (annullando || !db || !pila.length) return;
  if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  finisciCollega(); mandaTutto(); aperta = null;
  const e = pila.pop(), base = 'schemi/' + e.sid; annullando = true; segnaAnnulla();
  try {
    await Promise.all(e.cambi.map(c => c.path.includes('/testi/') ? testi.manda(c.path) : coda.get(c.path)).filter(Boolean));
    const ops = [], schema = e.cambi.find(c => c.path === base && c.intero), arrivo = schema && (indietro ? schema.prima : schema.dopo);
    let saltati = 0;
    if (schema && !arrivo) {                              // togliere uno schema intero: solo se dentro non c'è il lavoro di altri
      const miei = new Set(e.cambi.map(c => c.path));
      if (db.vedi(base) && !db.sotto(base).some(p => !miei.has(p))) ops.push({ op: 'delete', path: base }); else saltati++;
    } else for (const c of e.cambi) {
      const da = indietro ? c.dopo : c.prima, a = indietro ? c.prima : c.dopo, ora = db.vedi(c.path);
      if (c.intero) {
        const senzaPosto = d => { const { x, y, ...r } = d; return Object.entries(r).sort(); };
        if (a ? !ora : ora && uguali(senzaPosto(ora), senzaPosto(da))) ops.push(a ? { op: 'set', path: c.path, data: a } : { op: 'delete', path: c.path }); else saltati++;
      } else {
        const patch = {};
        if (ora) for (const k in da) if (uguali(valore(ora, k), da[k])) patch[k] = a[k];
        if (Object.keys(patch).length) ops.push({ op: 'update', path: c.path, data: patch }); else saltati++;
      }
    }
    if (!ops.length) return avviso('Qualcun altro l\'ha cambiato dopo di te: lo lascio com\'è.');
    for (const o of ops) { tolti.delete(o.path); nuovi.delete(o.path); }
    inCorso++; stato();
    try { await db.tutto(ops); erroreSalva = false; }
    catch (x) { erroreSalva = true; pila.push(e); return avviso(msgErrore(x)); }
    finally { inCorso--; stato(); }
    (indietro ? rifare : fatte).push(e);
    if (S.sid !== e.sid && S.schemi.has(e.sid) && (!schema || arrivo)) { chiudiSchemi(); apri(e.sid); }
    avviso((indietro ? 'Annullato: ' : 'Rifatto: ') + racconta(e) + '.' + (saltati ? ' Il resto l\'ha cambiato qualcun altro.' : ''));
  } finally { annullando = false; segnaAnnulla(); }
}
const sovrapponi = (path, d) => { const a = attese.get(path); return a ? { ...d, ...a.patch } : d; };

function salvaLocale() { clearTimeout(tLoc); tLoc = setTimeout(scriviLocale, 250); }
function scriviLocale() {
  clearTimeout(tLoc); if (!locale) return;
  for (const id of Object.keys(locale.schemi)) if (!S.schemi.has(id)) delete locale.schemi[id];
  for (const [id, s] of S.schemi) locale.schemi[id] = { ...(locale.schemi[id] || {}), nome: s.nome, creato: s.creato, auto: s.auto };
  if (S.sid && locale.schemi[S.sid]) {
    locale.schemi[S.sid].nodi = Object.fromEntries([...S.nodi.values()].map(n => [n.id, corpoNodo(n)]));
    locale.schemi[S.sid].archi = Object.fromEntries([...S.archi.values()].map(a => [a.id, corpoArco(a)]));
  }
  try { localStorage.setItem(CHIAVE, JSON.stringify(locale)); } catch (e) { avviso('Questo dispositivo non mi lascia salvare.'); }
}
function rete() { S.confermato = true; S.lento = false; clearTimeout(tLento); stato(); }
function attendiRete() { clearTimeout(tLento); tLento = setTimeout(() => { S.lento = true; stato(); vuoto(); }, 10000); }
function guasto() { S.guasto = true; clearTimeout(tLento); stato(); vuoto(); }

function suSchemi(snap) {
  const visti = new Set();
  for (const d of snap.docs) {
    const path = 'schemi/' + d.id; visti.add(d.id);
    if (tolti.has(path)) continue;
    S.schemi.set(d.id, nSchema(d.id, sovrapponi(path, d.data())));
  }
  for (const id of [...S.schemi.keys()]) if (!visti.has(id) && !nuovi.has('schemi/' + id)) S.schemi.delete(id);
  S.caricati.schemi = true;
  if (!snap.metadata.fromCache) rete();
  dopoSchemi();
}
function suNodi(sid, snap) {
  if (sid !== S.sid) return;
  const visti = new Set();
  for (const d of snap.docs) {
    const path = pNodo(d.id); visti.add(d.id);
    if (tolti.has(path) || visteDoc.get(path) === d) continue;
    visteDoc.set(path, d);
    const n = nNodo(d.id, sovrapponi(path, d.data())), v = S.nodi.get(d.id);
    const p = inOrdine() ? posti.get(d.id) : null;
    if (v && gesto && gesto.tipo === 'nodo' && gesto.mosso) { n.x = v.x; n.y = v.y; } else if (p) { n.x = p.x; n.y = p.y; }
    S.nodi.set(d.id, n); disegnaNodo(d.id);
  }
  for (const id of [...S.nodi.keys()]) if (!visti.has(id) && !nuovi.has(pNodo(id))) { S.nodi.delete(id); disegnaNodo(id); }
  S.caricati.nodi = true;
  if (!snap.metadata.fromCache) rete();
  dopoDati();
}
function suArchi(sid, snap) {
  if (sid !== S.sid) return;
  const visti = new Set();
  for (const d of snap.docs) {
    const path = pArco(d.id); visti.add(d.id);
    if (tolti.has(path) || visteDoc.get(path) === d) continue;
    visteDoc.set(path, d);
    S.archi.set(d.id, nArco(d.id, sovrapponi(path, d.data())));
  }
  for (const id of [...S.archi.keys()]) if (!visti.has(id) && !nuovi.has(pArco(id))) S.archi.delete(id);
  S.caricati.archi = true;
  if (!snap.metadata.fromCache) rete();
  dopoDati();
}
function suTesti(sid, snap) {
  if (sid !== S.sid) return;
  const visti = new Set();
  for (const d of snap.docs) { const path = pTesto(d.id); visti.add(path); if (visteDoc.get(path) !== d) { visteDoc.set(path, d); testi.arrivato(path); } }
  for (const path of [...visteDoc.keys()]) if (path.includes('/testi/') && !visti.has(path)) { visteDoc.delete(path); testi.arrivato(path); }
  pallini();
}
function dopoDati() {
  const pronto = S.caricati.nodi && S.caricati.archi, primo = piano.classList.contains('attesa');
  if (pronto) { riordina(!primo); piano.classList.remove('attesa'); }
  pallini(); vuoto();
  if (!toccato && pronto) centra(!primo);
  if (pronto && primo && !P) try {                       // l'app si è ricaricata mentre si leggeva una pagina: si torna lì
    const [sid, id, sez] = JSON.parse(sessionStorage.getItem('schemi.pagina') || '[]');
    if (sid === S.sid && S.nodi.has(id)) { if (history.state && history.state.pagina) history.replaceState(null, ''); apriPagina(id, sez); }
  } catch (e) {}
  aggiornaScheda();
}
function dopoSchemi() {
  titolo();
  const p = $('#schemi');
  if (!p.hidden && !p.contains(document.activeElement)) disegnaSchemi();
  if (S.sid && !S.schemi.has(S.sid)) chiudiSchema();
  if (S.sid && eraAuto !== inOrdine()) cambiatoModo();
  if (!S.sid) {
    const lista = schemiOrdinati(), pref = [caldo.sid, ricordato()].find(id => id && S.schemi.has(id));
    if (pref || lista.length) return apri(pref || lista[0].id);
  }
  vuoto();
}
function ricordato() { try { return localStorage.getItem(CHIAVE + '-ultimo'); } catch (e) { return null; } }

function chiudiSchema() {
  tornaAllaMappa(); mandaTutto();
  for (const f of stacca) try { f(); } catch (e) {}
  stacca = []; S.sid = null; S.nodi.clear(); S.archi.clear(); S.sel = null; S.scelta = null;
  S.caricati.nodi = S.caricati.archi = false;
  mondo.replaceChildren(); gLinee.replaceChildren(); gScritte.replaceChildren(); elNodi.clear(); dim.clear(); visteDoc.clear();
  finisciCollega(); disegnaScheda(); document.body.classList.remove('con-scheda'); titolo();
}
function apri(sid) {
  chiudiSchema();
  S.sid = sid; toccato = false; titolo(); eraAuto = inOrdine(); posti = new Map(); chiaveOrdine = ''; piano.classList.add('attesa'); segnaOrdina();
  try { localStorage.setItem(CHIAVE + '-ultimo', sid); } catch (e) {}
  if (caldo.sid === sid && caldo.vista && Number.isFinite(caldo.vista.k)) { S.vista = { x: num(caldo.vista.x), y: num(caldo.vista.y), k: lim(caldo.vista.k, KMIN, KMAX) }; toccato = true; applicaVista(); }
  caldo = {};
  if (db) {
    attendiRete();
    const b = 'schemi/' + sid + '/';
    stacca.push(db.collection(b + 'nodi').onSnapshot(s => suNodi(sid, s), guasto));
    stacca.push(db.collection(b + 'archi').onSnapshot(s => suArchi(sid, s), guasto));
    stacca.push(db.collection(b + 'testi').onSnapshot(s => suTesti(sid, s), guasto));
  } else {
    const s = locale.schemi[sid] || {};
    for (const [id, d] of Object.entries(s.nodi || {})) { S.nodi.set(id, nNodo(id, d)); disegnaNodo(id); }
    for (const [id, d] of Object.entries(s.archi || {})) S.archi.set(id, nArco(id, d));
    S.caricati.nodi = S.caricati.archi = true;
    dopoDati();
  }
  vuoto();
}
function modoLocale() {
  S.locale = true;
  try { locale = JSON.parse(localStorage.getItem(CHIAVE)); } catch (e) { locale = null; }
  if (!locale || typeof locale.schemi !== 'object' || !locale.schemi) locale = { schemi: {} };
  for (const [id, s] of Object.entries(locale.schemi)) S.schemi.set(id, nSchema(id, s));
  S.caricati.schemi = true; S.confermato = true; clearTimeout(tLento); S.lento = false;
  stato(); dopoSchemi();
}

/* ================= tela ================= */
const KMIN = 0.08, KMAX = 2.5, KPIENO = 1.4;             // KPIENO: quanto si ingrandisce al massimo da solo uno schema piccolo
const piano = $('#piano'), mondo = $('#mondo'), gLinee = $('#g-linee'), gScritte = $('#g-scritte'), tela = $('#tela'), scheda = $('#scheda');
const elNodi = new Map(), dim = new Map();
let toccato = false, caldo = {}, quadro = 0, animazione = 0;
const largo = () => matchMedia('(min-width: 820px), (orientation: landscape) and (min-width: 560px)').matches;

function applicaVista() {
  const { x, y, k } = S.vista;
  mondo.style.transform = 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')';
  for (const g of [gLinee, gScritte]) g.setAttribute('transform', 'translate(' + x + ' ' + y + ') scale(' + k + ')');
}
function animaVista(fine) {
  cancelAnimationFrame(animazione);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { S.vista = fine; return applicaVista(); }
  const da = { ...S.vista }, t0 = performance.now();
  const passo = t => {
    const p = lim((t - t0) / 220, 0, 1), e = 1 - Math.pow(1 - p, 3);
    S.vista = { x: da.x + (fine.x - da.x) * e, y: da.y + (fine.y - da.y) * e, k: da.k + (fine.k - da.k) * e };
    applicaVista();
    if (p < 1) animazione = requestAnimationFrame(passo);
  };
  animazione = requestAnimationFrame(passo);
}
/* L'inquadratura: tutto lo schema in vista, il più grande possibile, senza finire sotto la legenda, i pulsanti o la scheda. */
const ARIA = 12;
function misureMappa() {                                 // quanto occupa lo schema, linee ed etichette comprese
  if (!S.nodi.size) return null;
  if (quadro) disegnaArchi();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const n of S.nodi.values()) {
    const d = dim.get(n.id) || { w: 172, h: 64 };
    x0 = Math.min(x0, n.x - d.w / 2); x1 = Math.max(x1, n.x + d.w / 2);
    y0 = Math.min(y0, n.y - d.h / 2); y1 = Math.max(y1, n.y + d.h / 2);
  }
  for (const g of [gLinee, gScritte]) if (g.childElementCount) { const b = g.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); }
  return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 };
}
function inquadratura(m) {                               // prova tutti i rettangoli liberi dello schermo e tiene quello in cui lo schema viene più grande
  const r = piano.getBoundingClientRect(), aperta = !!S.sel, lato = largo();
  const W = Math.max(140, r.width - (aperta && lato ? scheda.offsetWidth : 0));
  const H = Math.max(110, r.height - (aperta && !lato ? scheda.offsetHeight : parseFloat(getComputedStyle(scheda).paddingBottom) || 0));
  const pieni = ['.legenda', '.attrezzi'].map(q => { const b = $(q).getBoundingClientRect(); return { x0: b.left - r.left, y0: b.top - r.top, x1: b.right - r.left, y1: b.bottom - r.top }; }).filter(b => b.y0 < H && b.x0 < W);
  let meglio = null;
  for (const x0 of [0, ...pieni.map(b => b.x1)]) for (const x1 of [W, ...pieni.map(b => b.x0)]) for (const y0 of [0, ...pieni.map(b => b.y1)]) for (const y1 of [H, ...pieni.map(b => b.y0)]) {
    const w = x1 - x0 - 2 * ARIA, h = y1 - y0 - 2 * ARIA;
    if (w < 40 || h < 40 || pieni.some(b => b.x0 < x1 && b.x1 > x0 && b.y0 < y1 && b.y1 > y0)) continue;
    const k = lim(Math.min(w / m.w, h / m.h), KMIN, KPIENO), mw = Math.min(w, m.w * k) / 2 + ARIA, mh = Math.min(h, m.h * k) / 2 + ARIA;
    const cx = lim(W / 2, x0 + mw, x1 - mw), cy = lim(H / 2, y0 + mh, y1 - mh), via = Math.hypot(cx - W / 2, cy - H / 2);   // più vicino possibile al centro dello schermo
    if (!meglio || k > meglio.k * 1.01 || (k > meglio.k * .99 && via < meglio.via)) meglio = { k, cx, cy, via, x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  return meglio || { k: KMIN, cx: W / 2, cy: H / 2, x: 0, y: 0, w: W, h: H };
}
function areaLibera() { return inquadratura(misureMappa() || { w: 172, h: 64 }); }
function centra(anima) {
  const m = misureMappa(), q = inquadratura(m || { w: 172, h: 64 });
  const fine = m ? { k: q.k, x: q.cx - (m.x0 + m.x1) / 2 * q.k, y: q.cy - (m.y0 + m.y1) / 2 * q.k } : { k: 1, x: q.cx, y: q.cy };
  if (anima) animaVista(fine); else { cancelAnimationFrame(animazione); S.vista = fine; applicaVista(); }
}
function mostraNodo(id) {
  const n = S.nodi.get(id); if (!n) return;
  const a = areaLibera(), v = S.vista, d = dim.get(id) || { w: 172, h: 64 };
  const sx = n.x * v.k + v.x, sy = n.y * v.k + v.y, mw = Math.min(d.w * v.k / 2 + 14, a.w / 2), mh = Math.min(d.h * v.k / 2 + 14, a.h / 2);
  let dx = 0, dy = 0;
  if (sx - mw < a.x) dx = a.x - (sx - mw); else if (sx + mw > a.x + a.w) dx = a.x + a.w - (sx + mw);
  if (sy - mh < a.y) dy = a.y - (sy - mh); else if (sy + mh > a.y + a.h) dy = a.y + a.h - (sy + mh);
  if (dx || dy) animaVista({ k: v.k, x: v.x + dx, y: v.y + dy });
}

function caratteristiche(n) {
  let acc = false, da = false, ric = false;
  for (const a of S.archi.values()) {
    if (a.tipo === 'accesso') { if (a.da === n.id && S.nodi.has(a.a)) acc = true; }
    else { const l = arrivi(a); if (a.da === n.id && l.length) da = true; if (l.includes(n.id) && S.nodi.has(a.da)) ric = true; }
  }
  return [!!istruzioniDi(n).trim(), !!n.compito.trim(), acc, da, ric];
}
function disegnaNodo(id) {
  const n = S.nodi.get(id); let e = elNodi.get(id);
  if (!n) { if (e) e.remove(); elNodi.delete(id); dim.delete(id); return; }
  if (!e || e.dataset.tipo !== n.tipo) {
    if (e) e.remove();
    e = el('div', { class: 'nodo ' + n.tipo, 'data-id': id, 'data-tipo': n.tipo, tabindex: '0', role: 'button' });
    mondo.append(e); elNodi.set(id, e);
  }
  const nome = el('div', { class: 'n-nome' + (n.nome.trim() ? '' : ' senza'), text: nomeDi(n) });
  if (n.tipo === 'strumento') e.replaceChildren(tessera(n), nome);
  else {
    const c = n.tipo === 'agente' ? caratteristiche(n) : null;
    e.replaceChildren(...[nome, n.compito.trim() ? el('div', { class: 'n-sotto', text: n.compito.trim() }) : null,
      c ? el('div', { class: 'n-pallini', title: c.filter(Boolean).length + ' caratteristiche su 5 scritte' }, c.map(si => el('i', { class: si ? 'si' : '' }))) : null].filter(Boolean));
  }
  e.setAttribute('aria-label', NOME_TIPO[n.tipo] + ': ' + nomeDi(n));
  e.style.left = n.x + 'px'; e.style.top = n.y + 'px';
  e.classList.toggle('scelto', !!S.sel && S.sel.tipo === 'nodo' && S.sel.id === id);
  e.classList.toggle('origine', !!S.collega && S.collega.da === id);
  dim.set(id, misura(e));
}
function pallini() {
  for (const [id, e] of elNodi) {
    const n = S.nodi.get(id); if (!n || n.tipo !== 'agente') continue;
    const c = caratteristiche(n), p = e.querySelector('.n-pallini'); if (!p) continue;
    p.title = c.filter(Boolean).length + ' caratteristiche su 5 scritte';
    p.querySelectorAll('i').forEach((i, k) => i.classList.toggle('si', c[k]));
  }
}
function misura(e) {
  const w = e.offsetWidth, h = e.offsetHeight, t = e.dataset.tipo === 'strumento' ? e.firstElementChild : null;
  return { w, h, tw: t ? t.offsetWidth : w, th: t ? t.offsetHeight : h, ty: t ? t.offsetTop + t.offsetHeight / 2 - h / 2 : 0 };
}
const perOrdine = () => [...S.nodi.values()].map(n => ({ id: n.id, tipo: n.tipo, x: n.x, y: n.y, ...(dim.get(n.id) || { w: 172, h: 64, tw: 172, th: 64, ty: 0 }) })).sort((a, b) => (a.id < b.id ? -1 : 1));

/* ---------- l'ordine automatico: i posti li decide ordine.js, uguali su ogni dispositivo ---------- */
let posti = new Map(), chiaveOrdine = '', eraAuto = true, tOrdine = 0;
function inOrdine() { const s = S.schemi.get(S.sid); return !!s && s.auto; }
function riordina(anima) {
  clearTimeout(tOrdine);
  if (!inOrdine() || !S.nodi.size || (gesto && gesto.tipo === 'nodo' && gesto.mosso)) return disegnaArchi();
  const nodi = perOrdine(), archi = [...S.archi.values()].flatMap(rami), k = JSON.stringify([nodi.map(n => [n.id, n.tipo, n.w, n.h]), archi.map(a => [a.id, a.tipo, a.da, a.a, a.etichetta.trim()]).sort()]);
  if (k !== chiaveOrdine) { chiaveOrdine = k; posti = Ordine.disponi(nodi, archi); }
  let mosso = false;
  for (const n of S.nodi.values()) { const p = posti.get(n.id); if (p && (p.x !== n.x || p.y !== n.y)) { n.x = p.x; n.y = p.y; mosso = true; } }
  if (mosso) metti(anima);
  disegnaArchi();
}
function metti(anima) {                                  // porta i blocchi al loro posto; le linee ricompaiono quando sono arrivati
  if (anima) {
    mondo.classList.add('ordina'); for (const g of [gLinee, gScritte]) g.classList.remove('appare'); void mondo.offsetWidth; for (const g of [gLinee, gScritte]) g.classList.add('appare');
    clearTimeout(metti.t); metti.t = setTimeout(() => { mondo.classList.remove('ordina'); for (const g of [gLinee, gScritte]) g.classList.remove('appare'); }, 420);
  }
  for (const [id, e] of elNodi) { const n = S.nodi.get(id); if (n) { e.style.left = n.x + 'px'; e.style.top = n.y + 'px'; } }
}
function ordinaTraPoco() { clearTimeout(tOrdine); tOrdine = setTimeout(() => { riordina(true); rivedi(); }, 500); }
function rivedi() {                                      // dopo che i blocchi si sono spostati: tutto in vista, oppure il blocco scelto
  if (!inOrdine()) return;
  if (!toccato && (!S.sel || largo())) centra(true); else if (S.sel && S.sel.tipo === 'nodo') mostraNodo(S.sel.id);
}
function segnaOrdina() { $('#b-ordina').hidden = !S.sid || inOrdine(); }
function cambiatoModo() {                                // qualcuno (anche un altro dispositivo) ha spostato a mano o rimesso in ordine
  eraAuto = inOrdine(); segnaOrdina();
  if (!eraAuto) { for (const n of S.nodi.values()) { n.x = n.px; n.y = n.py; } metti(true); disegnaArchi(); }
  else { chiaveOrdine = ''; riordina(true); }
  if (!toccato) centra(true);
}
function rimettiInOrdine() {
  const s = S.schemi.get(S.sid); if (!s || s.auto) return;
  s.auto = true; ritocca('schemi/' + S.sid, { auto: true }, 0);
  toccato = false; cambiatoModo();
}

/* Le linee si tracciano in due tempi: subito un disegno veloce, che muove solo quelle dei blocchi spostati; poi, dietro le quinte,
   ordine.js cerca il disegno più pulito e lo si mette al suo posto. L'ultimo resta sul dispositivo: riaprendo si vede subito quello buono. */
const DISEGNO = 'schemi.vie.1';                          // si alza se cambia il modo di tracciare
let vie = new Map(), chiaveVie = '', ultimeVie = 0, quantoVie = 0, prima = { nodi: new Map(), archi: new Map() }, pulite, chiesta = '', daFare = null, occupato = false, cantiere, tPulite = 0;
const trascinando = () => !!gesto && gesto.tipo === 'nodo' && gesto.mosso;
function calcolaVie(nodi, pezzi, k) {
  const t = performance.now(), ora = { nodi: new Map(nodi.map(n => [n.id, JSON.stringify(n)])), archi: new Map(pezzi.map(a => [a.id, [a.tipo, a.da, a.a, a.livello || '', a.fascio || ''].join(' ')])) };
  if (pulite === undefined) { pulite = null; try { const p = JSON.parse(localStorage.getItem(DISEGNO)); if (p && typeof p.k === 'string' && Array.isArray(p.vie)) pulite = { k: p.k, vie: new Map(p.vie) }; } catch (e) {} }
  let ferme = 0;
  if (pulite && pulite.k === k) { vie = pulite.vie; ferme = pezzi.length; }
  else {
    const ferma = a => vie.has(a.id) && prima.archi.get(a.id) === ora.archi.get(a.id) && [a.da, a.a].every(n => prima.nodi.get(n) === ora.nodi.get(n)), stanno = new Set(pezzi.filter(ferma).map(a => a.id)); ferme = stanno.size;
    const nuove = ferme === pezzi.length ? vie : Ordine.traccia(nodi, pezzi, true);
    vie = Ordine.scritte(nodi, pezzi, new Map(pezzi.filter(a => nuove.has(a.id)).map(a => [a.id, (stanno.has(a.id) ? vie : nuove).get(a.id)])));
  }
  const soloScritte = ferme === pezzi.length && prima.archi.size === pezzi.length;
  chiaveVie = k; prima = ora; ultimeVie = performance.now(); quantoVie = ultimeVie - t;
  return soloScritte;
}
function chiediPulite(k, nodi, pezzi, soloScritte) {     // mentre si scrive su una freccia si aspetta che le dita si fermino
  if (chiesta === k) return;
  chiesta = k; clearTimeout(tPulite); daFare = null;
  tPulite = setTimeout(() => { daFare = { k, nodi, archi: pezzi.map(({ id, tipo, da, a, etichetta, livello, fascio }) => ({ id, tipo, da, a, etichetta, livello, fascio })) }; pulisciVie(); }, soloScritte ? 700 : 0);
}
function pulisciVie() {
  if (occupato || !daFare) return;
  const o = daFare; daFare = null; occupato = true;
  const fine = v => {
    occupato = false;
    if (o.k === chiaveVie) {
      pulite = { k: o.k, vie: new Map(v) }; vie = pulite.vie; try { localStorage.setItem(DISEGNO, JSON.stringify({ k: o.k, vie: v })); } catch (e) {}
      disegnaArchi(); if (!toccato && !S.sel) centra();
    } else if (chiesta === o.k) chiesta = '';
    pulisciVie();
  };
  if (cantiere === undefined) try { cantiere = new Worker(document.querySelector('script[src^="ordine.js"]').src); } catch (e) { cantiere = null; }
  const qui = () => setTimeout(() => fine([...Ordine.traccia(o.nodi, o.archi)]), 30);      // se il dispositivo non lo permette si fa qui
  if (!cantiere) return qui();
  cantiere.onmessage = e => fine(e.data.vie);
  cantiere.onerror = () => { cantiere.terminate(); cantiere = null; qui(); };
  cantiere.postMessage({ nodi: o.nodi, archi: o.archi });
}
function chiediArchi() {                                 // mentre si trascina si ridisegna quando il dispositivo ce la fa
  if (quadro) return;
  const manca = ultimeVie + Math.min(250, quantoVie * 3) - performance.now();
  if (manca > 0) { if (!chiediArchi.t) chiediArchi.t = setTimeout(() => { chiediArchi.t = 0; chiediArchi(); }, manca); return; }
  quadro = requestAnimationFrame(disegnaArchi);
}
function tracciato(p) {
  let d = 'M' + r1(p[0][0]) + ' ' + r1(p[0][1]);
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), r = Math.min(7, la / 2, lc / 2);
    d += 'L' + r1(b[0] + (a[0] - b[0]) / la * r) + ' ' + r1(b[1] + (a[1] - b[1]) / la * r) + 'Q' + r1(b[0]) + ' ' + r1(b[1]) + ' ' + r1(b[0] + (c[0] - b[0]) / lc * r) + ' ' + r1(b[1] + (c[1] - b[1]) / lc * r);
  }
  const u = p[p.length - 1]; return d + 'L' + r1(u[0]) + ' ' + r1(u[1]);
}
function disegnaArchi(lasciato) {
  cancelAnimationFrame(quadro); quadro = 0;
  const fr = document.createDocumentFragment(), scr = document.createDocumentFragment(), tutti = [...S.archi.values()].filter(a => S.nodi.has(a.da) && arrivi(a).length).sort((a, b) => (a.id < b.id ? -1 : 1)), nodi = perOrdine(), pezzi = tutti.flatMap(rami);
  const k = JSON.stringify([nodi, pezzi.map(a => [a.id, a.tipo, a.da, a.a, a.etichetta, a.livello || ''])]);
  const soloScritte = k !== chiaveVie && calcolaVie(nodi, pezzi, k);
  if ((!pulite || pulite.k !== k) && pezzi.length && (lasciato === true || !trascinando())) chiediPulite(k, nodi, pezzi, soloScritte);
  for (const a of tutti) {
    const istr = a.tipo === 'istruzioni', scelto = !!S.sel && S.sel.tipo === 'arco' && S.sel.id === a.id;
    const g = svg('g', { class: 'arco ' + (istr ? 'istruzioni' : a.livello) + (scelto ? ' scelto' : ''), 'data-arco': a.id });
    for (const ramo of rami(a)) {
      const via = vie.get(ramo.id); if (!via || via.punti.length < 2) continue;
      const p = via.punti, q = p[p.length - 1], z = p[p.length - 2], L = Math.hypot(q[0] - z[0], q[1] - z[1]) || 1, ux = (q[0] - z[0]) / L, uy = (q[1] - z[1]) / L;
      const corta = istr ? [...p.slice(0, -1), [q[0] - ux * Math.min(8, L * .6), q[1] - uy * Math.min(8, L * .6)]] : p;
      g.append(svg('path', { class: 'colpo', d: tracciato(p) }), svg('path', { class: 'linea', d: tracciato(istr ? corta : [...p].reverse()) }));
      if (istr) {
        const bx = q[0] - ux * 11.5, by = q[1] - uy * 11.5;
        g.append(svg('path', { class: 'punta', d: 'M' + r1(q[0]) + ' ' + r1(q[1]) + 'L' + r1(bx - uy * 5) + ' ' + r1(by + ux * 5) + 'L' + r1(bx + uy * 5) + ' ' + r1(by - ux * 5) + 'Z' }));
      } else {
        g.append(svg('circle', { class: 'capo', cx: r1(q[0]), cy: r1(q[1]), r: 3.8 }));
        for (const [x, y] of via.bivi || []) g.append(svg('circle', { class: 'capo', cx: r1(x), cy: r1(y), r: 3.1 }));      // qui il cavo si divide: senza pallino è solo un incrocio
      }
      if (via.etichetta) {
        const e = via.etichetta, t = svg('text', { class: 'etichetta' + (scelto ? ' scelta' : ''), 'text-anchor': e.ancora, 'data-di': a.id });
        e.righe.forEach((r, i) => { const s = svg('tspan', { x: r1(e.x), y: r1(e.y + i * Ordine.RIGA) }); s.textContent = r; t.append(s); });
        scr.append(svg('rect', { class: 'dietro', x: r1(e.r.l), y: r1(e.r.t), width: r1(e.r.r - e.r.l), height: r1(e.r.b - e.r.t), rx: 3 }), t);
      }
    }
    fr.append(g);
  }
  gLinee.replaceChildren(fr); gScritte.replaceChildren(scr);
}
function rimisura() { for (const [id, e] of elNodi) dim.set(id, misura(e)); riordina(); if (!toccato && S.caricati.nodi) centra(); }

/* ---------- gesti: trascinare un blocco, spostare la tela, pizzicare per ingrandire ---------- */
const punt = new Map();
function arcoVicino(cx, cy, entro) {
  const r = piano.getBoundingClientRect(), v = S.vista, x = (cx - r.left - v.x) / v.k, y = (cy - r.top - v.y) / v.k;
  let meglio = null, d = entro ? entro / v.k : Math.max(13, 17 / v.k); const quanto = [];
  for (const [ramo, via] of vie) {
    const id = ramo.split('~')[0]; if (!S.archi.has(id)) continue;
    let m = Infinity; const p = via.punti, q = via.etichetta && via.etichetta.r;
    for (let i = 1; i < p.length; i++) m = Math.min(m, Math.hypot(x - lim(x, Math.min(p[i - 1][0], p[i][0]), Math.max(p[i - 1][0], p[i][0])), y - lim(y, Math.min(p[i - 1][1], p[i][1]), Math.max(p[i - 1][1], p[i][1]))));
    if (q && x > q.l - 3 && x < q.r + 3 && y > q.t - 3 && y < q.b + 3) m = Math.min(m, 2.5);
    if (m < d + 1) quanto.push([id, m]); if (m < d) { d = m; meglio = id; }
  }
  const a = S.archi.get(meglio); arcoVicino.cavo = a && a.tipo === 'accesso' && quanto.filter(([id, m]) => m < d + .7 && Ordine.cavo(S.archi.get(id)) === Ordine.cavo(a)).length > 1 ? a.a : null;      // dove passano insieme le linee di più agenti
  return meglio;
}
let gesto = null;
piano.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  chiudiTendina(); cancelAnimationFrame(animazione);
  punt.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { piano.setPointerCapture(e.pointerId); } catch (err) {}
  if (punt.size === 2) {
    if (gesto && gesto.tipo === 'nodo' && gesto.mosso) fineTrascina(gesto);
    const [a, b] = [...punt.values()];
    gesto = { tipo: 'pizzico', d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, v0: { ...S.vista } };
    toccato = true; return;
  }
  if (punt.size > 2) return;
  let en = e.target.closest && e.target.closest('.nodo');
  if (en) { const q = en.getBoundingClientRect(); if ((e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) && arcoVicino(e.clientX, e.clientY)) en = null; }   // il telefono sposta il tocco sul blocco più vicino: se il dito era fuori, vince la linea
  if (en && en === e.target && en.dataset.tipo === 'strumento' && arcoVicino(e.clientX, e.clientY, 14)) en = null;   // di fianco all'icona il riquadro è vuoto: lì sotto passa la linea
  const n = en && S.nodi.get(en.dataset.id);
  gesto = n ? { tipo: 'nodo', id: n.id, sx: e.clientX, sy: e.clientY, x0: n.x, y0: n.y, mosso: false }
    : { tipo: 'fondo', arco: arcoVicino(e.clientX, e.clientY), cavo: arcoVicino.cavo, sx: e.clientX, sy: e.clientY, v0: { ...S.vista }, mosso: false };
});
piano.addEventListener('pointermove', e => {
  const p = punt.get(e.pointerId); if (!p || !gesto) return;
  p.x = e.clientX; p.y = e.clientY;
  if (gesto.tipo === 'pizzico') {
    if (punt.size < 2) return;
    const [a, b] = [...punt.values()], r = piano.getBoundingClientRect(), v0 = gesto.v0;
    const k = lim(v0.k * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / gesto.d0, KMIN, KMAX);
    const wx = (gesto.mx - r.left - v0.x) / v0.k, wy = (gesto.my - r.top - v0.y) / v0.k;
    S.vista = { k, x: (a.x + b.x) / 2 - r.left - wx * k, y: (a.y + b.y) / 2 - r.top - wy * k };
    return applicaVista();
  }
  if (gesto.tipo === 'niente') return;
  const dx = e.clientX - gesto.sx, dy = e.clientY - gesto.sy;
  if (!gesto.mosso && Math.hypot(dx, dy) < (e.pointerType === 'mouse' ? 3 : 8)) return;
  gesto.mosso = true; toccato = true;
  if (gesto.tipo === 'nodo') {
    const n = S.nodi.get(gesto.id), en = elNodi.get(gesto.id); if (!n || !en) return;
    n.x = gesto.x0 + dx / S.vista.k; n.y = gesto.y0 + dy / S.vista.k;
    en.style.left = n.x + 'px'; en.style.top = n.y + 'px'; en.classList.add('trascina');
    chiediArchi();
  } else { S.vista.x = gesto.v0.x + dx; S.vista.y = gesto.v0.y + dy; applicaVista(); }
});
function fineGesto(e) {
  if (!punt.delete(e.pointerId)) return;
  const g = gesto; if (!g) return;
  if (g.tipo === 'pizzico') { gesto = punt.size ? { tipo: 'niente' } : null; return; }
  if (punt.size) return;
  gesto = null;
  if (g.tipo === 'nodo') { if (g.mosso) fineTrascina(g); else if (e.type === 'pointerup') toccaNodo(g.id); }
  else if (g.tipo === 'fondo' && !g.mosso && e.type === 'pointerup') { if (g.arco && S.archi.has(g.arco) && !(S.collega && S.collega.da)) { finisciCollega(); seleziona(g.cavo ? { tipo: 'nodo', id: g.cavo } : { tipo: 'arco', id: g.arco }); if (g.cavo && liste.utenti) liste.utenti.closest('section').scrollIntoView({ block: 'start' }); } else toccaFondo(); }
}
piano.addEventListener('pointerup', fineGesto);
piano.addEventListener('pointercancel', fineGesto);
piano.addEventListener('touchend', e => { if (P && e.cancelable) e.preventDefault(); }, { passive: false });   // il tocco che apre una pagina non deve finire anche sul suo testo e aprire la tastiera
piano.addEventListener('contextmenu', e => e.preventDefault());
piano.addEventListener('wheel', e => {
  e.preventDefault(); toccato = true; cancelAnimationFrame(animazione);
  const r = piano.getBoundingClientRect(), v = S.vista, px = e.clientX - r.left, py = e.clientY - r.top;
  const k = lim(v.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)), KMIN, KMAX);
  S.vista = { k, x: px - (px - v.x) / v.k * k, y: py - (py - v.y) / v.k * k };
  applicaVista();
}, { passive: false });
piano.addEventListener('keydown', e => {
  const en = e.target.closest && e.target.closest('.nodo');
  if (en && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); toccaNodo(en.dataset.id); }
});
function fineTrascina(g) {
  const n = S.nodi.get(g.id), en = elNodi.get(g.id), s = S.schemi.get(S.sid); if (!n) return;
  const asse = o => o.y + (dim.get(o.id) || { ty: 0 }).ty;
  let dx = 13, dy = 13;
  for (const o of S.nodi.values()) if (o.id !== n.id) { if (Math.abs(o.x - n.x) < Math.abs(dx)) dx = o.x - n.x; if (Math.abs(asse(o) - asse(n)) < Math.abs(dy)) dy = asse(o) - asse(n); }
  n.x = Math.round(dx < 13 ? n.x + dx : Math.round(n.x / 8) * 8); n.y = Math.round(dy < 13 ? n.y + dy : Math.round(n.y / 8) * 8);
  if (en) { en.style.left = n.x + 'px'; en.style.top = n.y + 'px'; en.classList.remove('trascina'); }
  n.px = n.x; n.py = n.y;
  if (s && s.auto) {
    s.auto = false; eraAuto = false; segnaOrdina();
    for (const o of S.nodi.values()) { o.px = o.x; o.py = o.y; }
    ritoccaInsieme([['schemi/' + S.sid, { auto: false }], ...[...S.nodi.values()].map(o => [pNodo(o.id), { x: o.x, y: o.y }])]);
    avviso('Ora i blocchi restano dove li metti tu. «Ordina» rimette tutto in ordine.');
  } else ritocca(pNodo(n.id), { x: n.x, y: n.y }, 0);
  disegnaArchi(true);
}
function toccaNodo(id) {
  if (!S.nodi.has(id)) return;
  if (S.scelta && S.scelta.arco) { if (scegliCapo(id)) { S.scelta = null; disegnaScheda(); } return; }   // si sta scegliendo un capo di una freccia
  if (S.collega) {
    if (!S.collega.da) S.collega.da = id;
    else if (S.collega.da === id) S.collega.da = null;
    else if (collegaNodi(S.collega.da, id)) return finisciCollega();   // fatto: si torna subito a toccare normalmente
    return segnaCollega();
  }
  vaiA(id);
}
function vaiA(id) {                                      // un agente ha la sua pagina, uno strumento la sua scheda sulla mappa
  const n = S.nodi.get(id); if (!n) return;
  if (n.tipo !== 'strumento') return apriPagina(id);
  tornaAllaMappa(); seleziona({ tipo: 'nodo', id });
}
function toccaFondo() {
  if (S.collega) return finisciCollega();
  if (S.sel) seleziona(null);
}

/* ---------- collegare ---------- */
function segnaCollega() {
  const c = S.collega, g = $('#guida');
  $('#b-collega').setAttribute('aria-pressed', String(!!c));
  $('#t-collega').textContent = c ? 'Esci' : 'Collega';
  g.hidden = !c;
  if (c) g.textContent = c.da ? 'Ora tocca il blocco da collegare a ' + nomeDi(S.nodi.get(c.da)) : 'Tocca il primo blocco';
  for (const [id, e] of elNodi) e.classList.toggle('origine', !!c && c.da === id);
}
function finisciCollega() { S.collega = null; segnaCollega(); }
function collegaNodi(idA, idB) {
  const A = S.nodi.get(idA), B = S.nodi.get(idB); if (!A || !B) return;
  const sA = A.tipo === 'strumento', sB = B.tipo === 'strumento';
  if (sA && sB) { avviso('Uno strumento si collega a un agente o a delle persone.'); return false; }
  if (sA || sB) {
    const chi = sA ? B : A, cosa = sA ? A : B;
    if (!creaArco('accesso', chi.id, cosa.id)) return false;
    avviso(nomeDi(chi) + ' può vedere ' + nomeDi(cosa) + '. Tocca la linea per scrivere che cosa ci fa.');
  } else {
    if (!creaArco('istruzioni', idA, idB)) return false;
    avviso(nomeDi(A) + ' dà istruzioni a ' + nomeDi(B) + '. Tocca la freccia per scriverci sopra.');
  }
  return true;
}
function creaArco(tipo, da, a) {
  if ([...S.archi.values()].some(o => o.tipo === tipo && o.da === da && arrivi(o).includes(a))) { avviso('Sono già collegati così.'); return null; }
  const arco = nArco(nuovoId(), { tipo, da, a });
  S.archi.set(arco.id, arco); scrivi(pArco(arco.id), corpoArco(arco), true); if (!inOrdine()) toccato = true;
  riordina(true); pallini(); rivedi();
  return arco;
}
function eliminaArco(id) {
  if (!S.archi.delete(id)) return;
  togli(pArco(id)); riordina(true); pallini(); rivedi();
  if (S.sel && S.sel.tipo === 'arco' && S.sel.id === id) seleziona(null); else aggiornaScheda();
}
function aggiungiArrivo(id, nodo) {                      // la stessa freccia arriva anche a un altro
  const a = S.archi.get(id), n = S.nodi.get(nodo); if (!a || !n) return false;
  if (n.tipo === 'strumento') { avviso('Questa freccia porta istruzioni: può arrivare solo ad agenti o persone.'); return false; }
  if (nodo === a.da) { avviso('Parte già da ' + nomeDi(n) + '.'); return false; }
  if (arrivi(a).includes(nodo)) { avviso('Arriva già a ' + nomeDi(n) + '.'); return false; }
  arriviNuovi(a, [...arrivi(a), nodo]); avviso('Ora la freccia arriva anche a ' + nomeDi(n) + '.');
  return true;
}
function togliArrivo(id, nodo) {
  const a = S.archi.get(id); if (!a) return;
  const l = arrivi(a).filter(x => x !== nodo); if (!l.length) return eliminaArco(id);
  arriviNuovi(a, l); aggiornaScheda();
}
function arriviNuovi(a, l) {
  a.a = l[0]; a.anche = l.slice(1); if (!inOrdine()) toccato = true;
  ritocca(pArco(a.id), { a: a.a, anche: a.anche }, 0); riordina(true); pallini(); rivedi();
}
// Sposta un capo del collegamento su un altro blocco: «da» = da chi parte, «a» = a chi arriva (al posto di vecchio). Scritte e permessi restano.
function cambiaCapo(id, capo, vecchio, nuovo) {
  const a = S.archi.get(id), n = S.nodi.get(nuovo); if (!a || !n || nuovo === (capo === 'da' ? a.da : vecchio)) return false;
  const no = perche(a, capo, vecchio, n); if (no) { avviso(no); return false; }
  if (!inOrdine()) toccato = true;
  if (capo === 'da') { a.da = nuovo; ritocca(pArco(id), { da: nuovo }, 0); riordina(true); pallini(); rivedi(); }
  else if (a.tipo === 'accesso') { a.a = nuovo; ritocca(pArco(id), { a: nuovo }, 0); riordina(true); pallini(); rivedi(); }
  else arriviNuovi(a, arrivi(a).map(x => (x === vecchio ? nuovo : x)));
  avviso(capo === 'da' ? 'Ora parte da ' + nomeDi(n) + '.' : 'Ora arriva a ' + nomeDi(n) + '.');
  return true;
}
function perche(a, capo, vecchio, n) {                   // perché quel blocco non va bene; niente se va bene
  const strumento = n.tipo === 'strumento';
  if (capo === 'da' ? strumento : strumento !== (a.tipo === 'accesso')) return capo === 'da' ? 'Un collegamento parte da un agente o da delle persone.' : a.tipo === 'accesso' ? 'Questa linea arriva a uno strumento o a dei dati.' : 'Questa freccia porta istruzioni: può arrivare solo ad agenti o persone.';
  if (capo === 'da' ? arrivi(a).includes(n.id) : n.id === a.da) return a.anche.length || a.tipo === 'accesso' ? 'È già all\'altro capo di questa freccia.' : 'È già all\'altro capo: per girarla usa «Inverti la direzione».';
  if (capo === 'a' && arrivi(a).includes(n.id)) return 'Arriva già a ' + nomeDi(n) + '.';
  const da = capo === 'da' ? n.id : a.da, verso = capo === 'da' ? arrivi(a) : [n.id];
  return [...S.archi.values()].some(o => o !== a && o.tipo === a.tipo && o.da === da && arrivi(o).some(x => verso.includes(x))) ? 'C\'è già un collegamento uguale.' : '';
}
function cambiaLivello(id, liv) {
  const a = S.archi.get(id); if (!a || a.livello === liv) return;
  a.livello = liv; ritocca(pArco(id), { livello: liv }, 0); disegnaArchi(); aggiornaScheda();
}
function inverti(id) {
  const a = S.archi.get(id); if (!a || arrivi(a).length !== 1) return;
  if ([...S.archi.values()].some(o => o.tipo === 'istruzioni' && o.da === a.a && arrivi(o).includes(a.da))) return avviso('C\'è già un collegamento nell\'altra direzione.');
  [a.da, a.a, a.anche] = [arrivi(a)[0], a.da, []];
  ritocca(pArco(id), { da: a.da, a: a.a, anche: [] }, 0); riordina(true); pallini(); disegnaScheda(); rivedi();
}

/* ---------- blocchi ---------- */
function postoLibero(x, y) {
  const occupato = (px, py) => [...S.nodi.values()].some(n => Math.abs(n.x - px) < 150 && Math.abs(n.y - py) < 84);
  const passi = [[0, 0]];
  for (let r = 1; r <= 4; r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if (Math.max(Math.abs(i), Math.abs(j)) === r) passi.push([i, j]);
  passi.sort((a, b) => Math.hypot(a[0] * 1.6, a[1]) - Math.hypot(b[0] * 1.6, b[1]));
  for (const [i, j] of passi) if (!occupato(x + i * 200, y + j * 112)) return { x: x + i * 200, y: y + j * 112 };
  return { x: x + 40, y: y + 40 };
}
function creaNodo(tipo, p, nome) {
  const n = nNodo(nuovoId(), { tipo, nome: nome || '', x: Math.round(p.x / 8) * 8, y: Math.round(p.y / 8) * 8, icona: 'dati', colore: 'blu' });
  S.nodi.set(n.id, n); scrivi(pNodo(n.id), corpoNodo(n), true); if (!inOrdine()) toccato = true;
  disegnaNodo(n.id); riordina(true); vuoto();
  return n;
}
function aggiungi(tipo) {
  chiudiTendina(); finisciCollega();
  const a = areaLibera(), v = S.vista;
  const n = creaNodo(tipo, postoLibero((a.x + a.w / 2 - v.x) / v.k, (a.y + a.h / 2 - v.y) / v.k));
  seleziona({ tipo: 'nodo', id: n.id });
  if (campi.nome) campi.nome.focus({ preventScroll: true });
}
function eliminaNodo(id) {
  for (const a of [...S.archi.values()]) {
    const l = arrivi(a).filter(x => x !== id);
    if (a.da === id || (arrivi(a).includes(id) && !l.length)) { S.archi.delete(a.id); togli(pArco(a.id)); }
    else if (arrivi(a).includes(id)) { a.a = l[0]; a.anche = l.slice(1); ritocca(pArco(a.id), { a: a.a, anche: a.anche }, 0); }   // agli altri continua ad arrivare
  }
  const pt = pTesto(id), t = testi.leggi(pt);
  if (t) segna([{ path: pt, intero: true, prima: { testo: t }, dopo: null }]);
  testi.scarta(pt); if (db.vedi(pt)) togli(pt, true);
  S.nodi.delete(id); togli(pNodo(id)); disegnaNodo(id);
  seleziona(null); riordina(true); pallini(); vuoto(); rivedi();
}

/* ================= scheda ================= */
let campi = {}, liste = {};
function seleziona(sel) {
  S.sel = sel; S.scelta = null;
  for (const [id, e] of elNodi) e.classList.toggle('scelto', !!sel && sel.tipo === 'nodo' && sel.id === id);
  document.body.classList.toggle('con-scheda', !!sel);
  disegnaArchi(); disegnaScheda();
  if (!toccato && S.caricati.nodi && (!sel || largo())) requestAnimationFrame(() => centra(true));
  else if (sel && sel.tipo === 'nodo') requestAnimationFrame(() => mostraNodo(sel.id));
}
function cresci(t) { t.style.height = 'auto'; t.style.height = Math.max(68, t.scrollHeight + 2) + 'px'; }
function disegnaScheda() {
  const corpo = $('#scheda-corpo');
  campi = {}; liste = {};
  if (!S.sel) { scheda.classList.remove('aperta'); corpo.replaceChildren(); return; }
  let pezzi;
  if (S.sel.tipo === 'arco') {
    const a = S.archi.get(S.sel.id);
    if (!a || !S.nodi.has(a.da) || !arrivi(a).length) return seleziona(null);
    pezzi = S.scelta && S.archi.has(S.scelta.arco) ? schedaCapo(S.archi.get(S.scelta.arco)) : schedaArco(a);
  } else {
    const n = S.nodi.get(S.sel.id);
    if (!n) return seleziona(null);
    pezzi = S.scelta ? schedaScelta(n) : schedaNodo(n);
  }
  scheda.classList.add('aperta');
  corpo.replaceChildren(...pezzi.filter(Boolean)); corpo.scrollTop = 0;
  corpo.querySelectorAll('textarea').forEach(cresci);
}
function aggiornaScheda() {
  aggiornaPagina();
  if (!S.sel) return;
  const attivo = document.activeElement, scrivendo = scheda.contains(attivo) && /^(INPUT|TEXTAREA)$/.test(attivo.tagName);
  if (S.sel.tipo === 'arco') {
    const a = S.archi.get(S.sel.id);
    if (!a || !S.nodi.has(a.da) || !arrivi(a).length) return seleziona(null);
    if (!scrivendo) disegnaScheda();
    return;
  }
  const n = S.nodi.get(S.sel.id);
  if (!n) return seleziona(null);
  if (S.scelta) return disegnaScheda();
  for (const [k, c] of Object.entries(campi)) if (attivo !== c && c.value !== n[k]) { c.value = n[k]; if (c.tagName === 'TEXTAREA') cresci(c); }
  riempiListe(n);
}
function testa(classe, nome) {
  return el('div', { class: 'testa' }, el('span', { class: 'tipo ' + classe, text: nome }),
    el('button', { class: 'x', type: 'button', 'aria-label': 'Chiudi la scheda', text: '×', onclick: () => seleziona(null) }));
}
function sezione(n, nome, spiega, ...dentro) {
  return el('section', { class: 'sez' }, el('h3', { class: 'sez-t' }, n ? el('span', { class: 'num', text: String(n) }) : null, nome),
    spiega ? el('p', { class: 'sez-d', text: spiega }) : null, ...dentro);
}
function campo(tag, n, chiave, attr) {
  const c = el(tag, { ...attr, autocomplete: 'off', ...(tag === 'input' ? { type: 'text' } : { rows: '2' }) });
  c.value = n[chiave];
  c.addEventListener('input', () => {
    const nodo = S.nodi.get(n.id); if (!nodo) return;
    nodo[chiave] = c.value; if (tag === 'textarea') cresci(c);
    ritocca(pNodo(n.id), { [chiave]: c.value }, 700);
    disegnaNodo(n.id); chiediArchi(); if (inOrdine()) ordinaTraPoco();
    if (chiave === 'nome' && liste.icone) riempiListe(nodo);
  });
  c.addEventListener('blur', () => { if (S.sid) manda(pNodo(n.id)); });
  campi[chiave] = c;
  return c;
}
function bConferma(scritta, conferma, fn) {
  const b = el('button', { class: 'b pericolo', type: 'button', text: scritta }); let t = 0;
  b.addEventListener('click', () => {
    if (b.classList.contains('sicuro')) { clearTimeout(t); return fn(); }
    b.classList.add('sicuro'); b.textContent = conferma;
    t = setTimeout(() => { b.classList.remove('sicuro'); b.textContent = scritta; }, 3500);
  });
  return b;
}
function schedaNodo(n) {
  const out = [testa('t-' + n.tipo, NOME_TIPO[n.tipo])];
  const segna = n.tipo === 'strumento' ? 'Nome, per esempio Dati di Instagram' : n.tipo === 'persone' ? 'Chi sono' : 'Nome dell\'agente';
  out.push(campo('input', n, 'nome', { class: 'c-nome', id: 'c-nome', placeholder: segna, 'aria-label': 'Nome' }));
  const lista = k => (liste[k] = el('div'));
  if (n.tipo !== 'strumento') {                          // appena aggiunto: nome e due parole, il resto sta nella sua pagina
    const ag = n.tipo === 'agente';
    out.push(sezione(0, ag ? 'Compito' : 'Ruolo', 'In breve: si legge sulla mappa, sotto al nome.', campo('textarea', n, 'compito', { id: 'c-compito', 'aria-label': ag ? 'Compito' : 'Ruolo', placeholder: ag ? 'Per esempio: decide che cosa esce, dove e quando.' : 'Per esempio: decidono l\'obiettivo e hanno il veto.' })));
    out.push(el('div', { class: 'fila' }, el('button', { class: 'b pieno', type: 'button', text: ag ? 'Scrivi le istruzioni' : 'Apri la pagina', onclick: () => vaiA(n.id) })));
  } else {
    out.push(sezione(0, 'Icona', '', lista('icone')));
    out.push(sezione(0, 'Colore', '', lista('colori')));
    out.push(sezione(0, 'Che cos\'è', 'Che cosa contiene o che cosa permette di fare.', campo('textarea', n, 'nota', { id: 'c-nota', 'aria-label': 'Che cos\'è', placeholder: 'Per esempio: visualizzazioni e follower di ogni video.' })));
    out.push(sezione(0, 'Chi lo usa', 'Ogni linea dice se può solo vedere o anche modificare.', lista('utenti')));
  }
  out.push(el('div', { class: 'fondo' }, bConferma('Elimina ' + (n.tipo === 'agente' ? 'questo agente' : n.tipo === 'persone' ? 'queste persone' : 'questo strumento'), 'Tocca ancora per eliminare', () => eliminaNodo(n.id))));
  riempiListe(n);
  return out;
}
function segmento(a, grande) {
  const b = (liv, t) => el('button', { type: 'button', class: liv, 'aria-pressed': String(a.livello === liv), text: t, onclick: () => cambiaLivello(a.id, liv) });
  return el('div', { class: 'seg' + (grande ? ' grande' : ''), role: 'group', 'aria-label': 'Tipo di accesso' }, b('vede', grande ? 'Può solo vedere' : 'Vede'), b('modifica', grande ? 'Può anche modificare' : 'Modifica'));
}
function bNome(altro) { return el('button', { class: 'riga-nome', type: 'button', text: nomeDi(altro), onclick: () => vaiA(altro.id) }); }
function bTogli(a, altro, arrivo) { return el('button', { class: 'x', type: 'button', 'aria-label': 'Togli il collegamento con ' + nomeDi(altro), text: '×', onclick: () => arrivo ? togliArrivo(a.id, arrivo) : eliminaArco(a.id) }); }
function rigaAccesso(a, altro) {
  const nota = a.nota.trim();
  return el('div', { class: 'riga accesso' }, altro.tipo === 'strumento' ? tessera(altro, true) : null, bNome(altro), segmento(a), bTogli(a, altro),
    el('button', { class: 'riga-uso' + (nota ? ' scritta' : ''), type: 'button', text: nota || 'Scrivi che cosa ci fa', onclick: () => seleziona({ tipo: 'arco', id: a.id }) }));
}
function riempi(cont, righe, niente, invito, cosa) {
  cont.replaceChildren(...(righe.length ? righe : [el('p', { class: 'niente', text: niente })]),
    el('button', { class: 'b tratto', type: 'button', text: '+ ' + invito, onclick: () => { S.scelta = { cosa }; disegnaScheda(); } }));
}
function riempiListe(n) {
  const archi = [...S.archi.values()], altro = (a, k) => S.nodi.get(a[k]);
  const ordina = (lista, k) => lista.filter(a => altro(a, k)).sort((p, q) => perNome(altro(p, k), altro(q, k)));
  if (liste.utenti) riempi(liste.utenti, ordina(archi.filter(a => a.tipo === 'accesso' && a.a === n.id), 'da').map(a => rigaAccesso(a, altro(a, 'da'))), 'Per ora non lo usa nessuno.', 'Aggiungi chi lo usa', 'utente');
  if (liste.icone) {
    liste.icone.className = 'griglia';
    liste.icone.replaceChildren(...[...Object.keys(ICONE), 'lettere'].map(k => {
      const b = el('button', { type: 'button', 'aria-pressed': String(n.icona === k), 'aria-label': NOMI_ICONE[k] || k, title: NOMI_ICONE[k] || k, onclick: () => cambiaAspetto(n.id, { icona: k }) });
      if (k === 'lettere') b.textContent = iniziali(n.nome); else b.append(icona(k, 24));
      return b;
    }));
  }
  if (liste.colori) {
    liste.colori.className = 'colori';
    liste.colori.replaceChildren(...Object.keys(COLORI).map(k => {
      const b = el('button', { type: 'button', 'aria-pressed': String(n.colore === k), 'aria-label': 'Colore ' + k, title: k, onclick: () => cambiaAspetto(n.id, { colore: k }) });
      b.style.background = COLORI[k];
      return b;
    }));
  }
}
function cambiaAspetto(id, patch) {
  const n = S.nodi.get(id); if (!n) return;
  Object.assign(n, patch); ritocca(pNodo(id), patch, 0); disegnaNodo(id); riempiListe(n);
}
const elencoNomi = l => l.length < 2 ? nomeDi(l[0]) : l.slice(0, -1).map(nomeDi).join(', ') + ' e ' + nomeDi(l[l.length - 1]);
const freccia = o => nomeDi(S.nodi.get(o.da)) + ' → ' + elencoNomi(arrivi(o).map(id => S.nodi.get(id)));
// S.scelta di una freccia: { arco, cosa: 'anche' } un arrivo in più; { arco, cosa: 'da' } o { arco, cosa: 'a', vecchio } un capo da cambiare
const scegliCapo = id => S.scelta.cosa === 'anche' ? aggiungiArrivo(S.scelta.arco, id) : cambiaCapo(S.scelta.arco, S.scelta.cosa, S.scelta.vecchio, id);
function schedaCapo(a) {
  const { cosa, vecchio } = S.scelta, capo = cosa === 'da' ? 'da' : 'a', ora = S.nodi.get(cosa === 'da' ? a.da : vecchio);
  const l = [...S.nodi.values()].filter(o => o !== ora && !perche(a, capo, vecchio, o)).sort(perNome);
  const T = { da: 'Da chi deve partire?', a: a.tipo === 'accesso' ? 'A quale strumento deve arrivare?' : 'A chi deve arrivare?', anche: 'A chi altro arriva questa freccia?' }[cosa];
  return [el('button', { class: 'indietro', type: 'button', text: '← Indietro', onclick: () => { S.scelta = null; disegnaScheda(); } }),
    el('h2', { class: 'titolo', text: T }), el('p', { class: 'sez-d', text: 'Toccalo sulla mappa, oppure sceglilo qui. Adesso: ' + freccia(a) + '.' }),
    l.length ? null : el('p', { class: 'niente', text: 'Non c\'è nessun altro blocco adatto.' }),
    ...l.map(o => el('button', { class: 'voce', type: 'button', onclick: () => { scegliCapo(o.id); S.scelta = null; disegnaScheda(); } }, o.tipo === 'strumento' ? tessera(o, true) : el('span', { class: 'campione ' + o.tipo }), nomeDi(o)))];
}
function capi(a) {                                       // «Parte da» e «Arriva a»: il nome apre il blocco, «Cambia» sposta la freccia su un altro
  const riga = (scritta, n, cosa, ...altro) => el('div', { class: 'riga capo' }, el('span', { class: 'capo-t', text: scritta }), bNome(n),
    el('button', { class: 'p-link cambia', type: 'button', 'aria-label': 'Cambia ' + scritta.toLowerCase() + ' ' + nomeDi(n), text: 'Cambia', onclick: () => { S.scelta = { arco: a.id, cosa, vecchio: n.id }; disegnaScheda(); } }), ...altro);
  const l = arrivi(a).map(id => S.nodi.get(id));
  return el('div', { class: 'capi' }, riga('Parte da', S.nodi.get(a.da), 'da'), ...l.map((n, i) => riga(i ? 'e a' : 'Arriva a', n, 'a', l.length > 1 ? bTogli(a, n, n.id) : null)),
    a.tipo === 'istruzioni' ? el('button', { class: 'p-link', type: 'button', text: '+ Falla arrivare anche a un altro', onclick: () => { S.scelta = { arco: a.id, cosa: 'anche' }; disegnaScheda(); } }) : null);
}
function segnaVerso() { document.querySelectorAll('#scheda-corpo .verso').forEach(e => e.classList.toggle('attiva', !!S.sel && e.dataset.verso === S.sel.id)); }
function schedaArco(a) {
  const da = S.nodi.get(a.da), verso = S.nodi.get(a.a), out = [testa('t-arco', 'Collegamento')];
  if (a.tipo === 'istruzioni') {
    const tutte = [a, ...[...S.archi.values()].filter(o => o !== a && o.tipo === 'istruzioni' && arrivi(a).includes(o.da) && arrivi(o).includes(a.da))];   // questa freccia e quelle che tornano indietro
    const casella = (o, id) => {
      const c = el('textarea', { id, rows: '2', maxlength: '600', autocomplete: 'off', placeholder: 'Per esempio: correzioni', 'aria-label': 'Che cosa gli passa: ' + freccia(o) });
      c.value = o.etichetta;
      c.addEventListener('focus', () => { if (S.sel && S.sel.id !== o.id && S.archi.has(o.id)) { S.sel = { tipo: 'arco', id: o.id }; disegnaArchi(); segnaVerso(); } });
      c.addEventListener('input', () => { const arco = S.archi.get(o.id); if (!arco) return; arco.etichetta = c.value; cresci(c); ritocca(pArco(o.id), { etichetta: c.value }, 700); chiediArchi(); if (inOrdine()) ordinaTraPoco(); });
      c.addEventListener('blur', () => { if (S.sid) manda(pArco(o.id)); });
      return c;
    };
    const elimina = o => el('button', { class: 'b pericolo', type: 'button', text: tutte.length > 1 ? 'Elimina questa freccia' : 'Elimina il collegamento', onclick: () => eliminaArco(o.id) });
    if (tutte.length > 1) {                              // andata e ritorno: si scrive su tutte da qui, senza dover toccare quella giusta
      out.push(el('p', { class: 'sez-d', text: tutte.length === 2 ? 'Qui ci sono due frecce, una per verso.' : 'Qui ci sono ' + tutte.length + ' frecce, tra andata e ritorno.' }));
      tutte.sort((x, y) => (x.id < y.id ? -1 : 1)).forEach((o, i) => out.push(el('section', { class: 'sez verso', 'data-verso': o.id }, el('h2', { class: 'titolo', text: freccia(o) }), casella(o, 'c-etichetta' + (i ? '-' + (i + 1) : '')), capi(o), el('div', { class: 'fila' }, elimina(o)))));
      requestAnimationFrame(segnaVerso);
      return out;
    }
    out.push(el('h2', { class: 'titolo', text: freccia(a) }), capi(a), sezione(0, 'Che cosa gli passa', 'Facoltativo: compare scritto sulla freccia.', casella(a, 'c-etichetta')));
    if (arrivi(a).length === 1) out.push(el('div', { class: 'fila' }, el('button', { class: 'b', type: 'button', text: 'Inverti la direzione', onclick: () => inverti(a.id) })));
  } else {
    out.push(el('h2', { class: 'titolo', text: freccia(a) }), capi(a));
    const c = el('textarea', { id: 'c-uso', rows: '3', autocomplete: 'off', placeholder: a.livello === 'modifica' ? 'Per esempio: aggiunge la scheda di ogni video nuovo.' : 'Per esempio: legge le visualizzazioni di ogni video.', 'aria-label': 'Che cosa fa ' + nomeDi(da) + ' con ' + nomeDi(verso) });
    c.value = a.nota;
    c.addEventListener('input', () => { const arco = S.archi.get(a.id); if (!arco) return; arco.nota = c.value; cresci(c); ritocca(pArco(a.id), { nota: c.value }, 700); });
    c.addEventListener('blur', () => { if (S.sid) manda(pArco(a.id)); });
    out.push(segmento(a, true), sezione(0, 'Che cosa ci fa', '', c));
  }
  out.push(el('div', { class: 'fondo' }, el('button', { class: 'b pericolo', type: 'button', text: 'Elimina il collegamento', onclick: () => eliminaArco(a.id) })));
  return out;
}
function candidati(n, cosa, arco) {                      // chi si può ancora collegare a n in quel modo
  const archi = [...S.archi.values()];
  const gia = id => arco ? id === arco.da || arrivi(arco).includes(id) : archi.some(a => cosa === 'accesso' ? a.tipo === 'accesso' && a.da === n.id && a.a === id
    : cosa === 'utente' ? a.tipo === 'accesso' && a.a === n.id && a.da === id
    : cosa === 'da' ? a.tipo === 'istruzioni' && a.da === n.id && arrivi(a).includes(id)
    : a.tipo === 'istruzioni' && arrivi(a).includes(n.id) && a.da === id);
  return [...S.nodi.values()].filter(o => o.id !== n.id && (cosa === 'accesso' ? o.tipo === 'strumento' : o.tipo !== 'strumento') && !gia(o.id)).sort(perNome);
}
const domanda = (n, cosa) => ({ accesso: 'A che cosa ha accesso ' + nomeDi(n) + '?', utente: 'Chi usa ' + nomeDi(n) + '?', da: 'A chi dà istruzioni ' + nomeDi(n) + '?', riceve: 'Da chi riceve istruzioni ' + nomeDi(n) + '?' })[cosa];
function schedaScelta(n) {                               // nella scheda di uno strumento: chi lo usa
  const cosa = S.scelta.cosa, l = candidati(n, cosa);
  return [
    el('button', { class: 'indietro', type: 'button', text: '← Indietro', onclick: () => { S.scelta = null; disegnaScheda(); } }),
    el('h2', { class: 'titolo', text: domanda(n, cosa) }),
    l.length ? null : el('p', { class: 'niente', text: 'Non ce ne sono altri: creane uno nuovo.' }),
    ...l.map(o => el('button', { class: 'voce', type: 'button', onclick: () => { legaScelta(n, cosa, o.id); S.scelta = null; disegnaScheda(); } }, el('span', { class: 'campione ' + o.tipo }), nomeDi(o))),
    el('button', { class: 'b tratto', type: 'button', text: '+ Nuovo agente', onclick: () => {
      const nuovo = creaNodo('agente', postoLibero(n.x - 240, n.y));
      legaScelta(n, cosa, nuovo.id); seleziona({ tipo: 'nodo', id: nuovo.id });
      if (campi.nome) campi.nome.focus({ preventScroll: true });
    } }),
  ];
}
function legaScelta(n, cosa, altro) {
  if (cosa === 'accesso') creaArco('accesso', n.id, altro);
  else if (cosa === 'utente') creaArco('accesso', altro, n.id);
  else if (cosa === 'da') creaArco('istruzioni', n.id, altro);
  else creaArco('istruzioni', altro, n.id);
}

/* ================= la pagina di un agente: tutto lo schermo, le istruzioni per prime ================= */
const pagina = $('#pagina'), pNav = $('#p-nav'), pCorpo = $('#p-corpo'), pNome = $('#p-nome');
let P = null;                                            // { id, sez, scelta, prof: quante pagine si sono aperte una dall'altra }
const SEZIONI = { istruzioni: 'Istruzioni', compito: 'Compito', accessi: 'Accessi', da: 'Dà istruzioni a', riceve: 'Riceve istruzioni da' };
const SEZIONI_PERSONE = { compito: 'Ruolo', accessi: 'Accessi', da: 'Danno istruzioni a', riceve: 'Ricevono istruzioni da' };
const sezioniDi = n => (n.tipo === 'persone' ? SEZIONI_PERSONE : SEZIONI);
const fermate = new Map();                               // agente e parte -> dove si era arrivati a leggere, finché l'app resta aperta
const quanteParole = t => (t.match(/\S+/g) || []).length, inParole = k => k.toLocaleString('it-IT') + (k === 1 ? ' parola' : ' parole');
const ricordaPagina = v => { try { if (v) sessionStorage.setItem('schemi.pagina', JSON.stringify(v)); else sessionStorage.removeItem('schemi.pagina'); } catch (e) {} };

function apriPagina(id, sez) {
  const n = S.nodi.get(id); if (!n || n.tipo === 'strumento') return;
  const prof = (P ? P.prof : 0) + 1; lasciaPagina();
  try { history.pushState({ pagina: id, prof }, ''); } catch (e) {}   // il tasto indietro del telefono torna alla mappa, non esce dall'app
  mostraPagina(id, prof, sez);
}
function mostraPagina(id, prof, sez) {
  const n = S.nodi.get(id); if (!n) return chiudiPagina();
  if (S.collega) finisciCollega();
  chiudiTendina(); if (S.sel) seleziona(null);
  P = { id, prof, sez: sezioniDi(n)[sez] ? sez : Object.keys(sezioniDi(n))[0], scelta: null };
  document.body.classList.add('in-pagina'); pagina.hidden = false; ricordaPagina([S.sid, id, P.sez]);
  tastiera(); disegnaPagina();
}
function lasciaPagina() {                                // prima di cambiare pagina: si segna il punto e si manda quello che manca
  if (!P) return;
  const t = $('#p-testo'); if (t) fermate.set(P.id + P.sez, t.scrollTop);
  const a = document.activeElement; if (pagina.contains(a) || a === pNome) a.blur();
  mandaTutto();
}
function chiudiPagina() {
  if (!P) return;
  lasciaPagina(); P = null; pagina.hidden = true; pNav.replaceChildren(); pCorpo.replaceChildren(); document.body.classList.remove('in-pagina');
  ricordaPagina(null); tastiera(); riordina(false); if (!toccato && S.caricati.nodi) centra(false);
}
function tornaAllaMappa() {
  if (!P) return;
  const prof = history.state && history.state.prof === P.prof ? P.prof : 0; chiudiPagina(); if (prof) history.go(-prof);
}
addEventListener('popstate', e => {
  const s = e.state; if (!P && !(s && s.pagina)) return;
  if (s && s.pagina && S.nodi.has(s.pagina)) { lasciaPagina(); mostraPagina(s.pagina, s.prof || 1); } else chiudiPagina();
});
function tastiera() {                                    // quando si apre la tastiera la pagina si accorcia: la riga che si scrive resta in vista
  const v = window.visualViewport, b = document.body.style;
  if (P && v && v.scale < 1.02 && v.height < document.documentElement.clientHeight - 60) { b.height = v.height + 'px'; b.top = v.offsetTop + 'px'; } else b.height = b.top = '';
}
if (window.visualViewport) for (const x of ['resize', 'scroll']) visualViewport.addEventListener(x, tastiera);

function conteggi(n) {
  const archi = [...S.archi.values()], q = l => l.length ? String(l.length) : 'nessuno', p = t => { const k = quanteParole(t); return k ? inParole(k) : 'da scrivere'; };
  return { istruzioni: p(istruzioniDi(n)), compito: p(n.compito), accessi: q(archi.filter(a => a.tipo === 'accesso' && a.da === n.id && S.nodi.has(a.a))),
    da: q(archi.filter(a => a.tipo === 'istruzioni' && a.da === n.id).flatMap(arrivi)), riceve: q(archi.filter(a => a.tipo === 'istruzioni' && arrivi(a).includes(n.id) && S.nodi.has(a.da))) };
}
function disegnaNav(n) {
  const k = conteggi(n);
  pNav.replaceChildren(...Object.entries(sezioniDi(n)).map(([s, nome], i) => el('button', { class: 'p-voce', type: 'button', 'data-sez': s, 'aria-current': s === P.sez ? 'page' : null, onclick: () => vaiSezione(s) },
    el('span', { class: 'num', text: String(i + 1) }), el('span', {}, nome, el('small', { text: k[s] })))));
}
function vaiSezione(s) {
  if (!P || (P.sez === s && !P.scelta)) return;
  lasciaPagina(); P.sez = s; P.scelta = null; ricordaPagina([S.sid, P.id, s]); disegnaPagina();
}
function disegnaPagina() {
  const n = P && S.nodi.get(P.id); if (!n) return;
  if (document.activeElement !== pNome) pNome.value = n.nome;
  pNome.placeholder = n.tipo === 'persone' ? 'Chi sono' : 'Nome dell\'agente';
  disegnaNav(n); disegnaCorpo();
  const v = pNav.querySelector('[aria-current]'); if (v) v.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function aggiornaPagina() {                              // è arrivato qualcosa di nuovo: si aggiorna senza disturbare chi sta scrivendo
  if (!P) return;
  const n = S.nodi.get(P.id);
  if (!n) { if (S.caricati.nodi) { tornaAllaMappa(); avviso('Questo agente non c\'è più.'); } return; }
  const attivo = document.activeElement; if (attivo !== pNome && pNome.value !== n.nome) pNome.value = n.nome;
  disegnaNav(n);
  if (P.sez === 'istruzioni' && !P.scelta) return;       // le istruzioni le aggiorna testoCambiato, senza spostare il cursore
  if (P.sez === 'compito' && !P.scelta) { const t = $('#p-testo'); if (t && t !== attivo && t.value !== n.compito) t.value = n.compito; return; }
  if (pCorpo.contains(attivo) && /^(INPUT|TEXTAREA)$/.test(attivo.tagName)) { P.dopo = true; return; }
  const y = pCorpo.firstElementChild ? pCorpo.firstElementChild.scrollTop : 0; disegnaCorpo(); pCorpo.firstElementChild.scrollTop = y;
}
pCorpo.addEventListener('focusout', () => setTimeout(() => { if (P && P.dopo && !pCorpo.contains(document.activeElement)) { P.dopo = false; aggiornaPagina(); } }, 0));
pCorpo.addEventListener('pointerdown', e => { const a = document.activeElement; if (a && a.tagName === 'TEXTAREA' && a.id !== 'p-testo' && pCorpo.contains(a) && e.target.closest('button')) a.blur(); }, true);

function foglio(n, valore, segna, quando, piede) {       // un testo a tutto spazio
  const t = el('textarea', { id: 'p-testo', 'aria-label': sezioniDi(n)[P.sez] + ' di ' + nomeDi(n), placeholder: segna }), conto = el('span'); let tc = 0;
  t.value = valore;
  const conta = () => { const k = quanteParole(t.value); conto.textContent = k ? inParole(k) : ''; }; conta();
  t.addEventListener('input', () => {
    quando(t.value); clearTimeout(tc);
    tc = setTimeout(() => { conta(); const v = P && S.nodi.get(P.id), m = v && pNav.querySelector('[data-sez="' + P.sez + '"] small'); if (m) m.textContent = conteggi(v)[P.sez]; }, 400);
  });
  const y = fermate.get(P.id + P.sez); if (y) requestAnimationFrame(() => { t.scrollTop = y; });
  return el('div', { class: 'p-foglio' }, t, el('div', { class: 'p-piede' }, ...piede, conto));
}
function disegnaCorpo() {
  const n = P && S.nodi.get(P.id); if (!n) return; P.dopo = false;
  let e;
  if (P.scelta) e = sceltaPagina(n);
  else if (P.sez === 'istruzioni') e = foglio(n, istruzioniDi(n), 'Scrivi o incolla qui le istruzioni: chi è, come ragiona, che cosa deve fare e che cosa non deve fare mai. Può essere lungo quanto vuoi.', v => {
    const p = pTesto(n.id); segna([{ path: p, prima: { testo: testi.leggi(p) }, dopo: { testo: v } }], true); testi.scrivi(p, v);
  }, []);
  else if (P.sez === 'compito') e = foglio(n, n.compito, n.tipo === 'persone' ? 'Che cosa decidono. Per esempio: decidono l\'obiettivo e hanno il veto.' : 'In poche parole, che cosa deve fare. L\'inizio si legge anche sulla mappa, sotto al nome.', v => {
    const x = S.nodi.get(n.id); if (!x) return; x.compito = testo(v); ritocca(pNodo(n.id), { compito: x.compito }, 700); disegnaNodo(n.id); if (inOrdine()) ordinaTraPoco();
  }, [bConferma(n.tipo === 'agente' ? 'Elimina questo agente' : 'Elimina queste persone', 'Tocca ancora per eliminare', () => { tornaAllaMappa(); eliminaNodo(n.id); avviso('Eliminato. «Annulla» lo rimette.'); })]);
  else e = listaPagina(n);
  pCorpo.replaceChildren(e); pCorpo.querySelectorAll('.p-lista textarea').forEach(crescita);
}
const crescita = t => { t.style.height = 'auto'; t.style.height = Math.max(50, t.scrollHeight + 2) + 'px'; };
function casellaArco(a, chiave, segna, nome) {           // un testo che appartiene a un collegamento
  const c = el('textarea', { rows: '1', autocomplete: 'off', placeholder: segna, 'aria-label': nome, 'data-di': a.id, maxlength: chiave === 'etichetta' ? '600' : '15000' }); c.value = a[chiave];
  c.addEventListener('input', () => { const x = S.archi.get(a.id); if (!x) return; x[chiave] = c.value; crescita(c); ritocca(pArco(a.id), { [chiave]: c.value }, 700); if (chiave === 'etichetta') { chiediArchi(); if (inOrdine()) ordinaTraPoco(); } });
  c.addEventListener('blur', () => { if (S.sid) manda(pArco(a.id)); });
  return c;
}
function listaPagina(n) {
  const archi = [...S.archi.values()], k = P.sez, loro = n.tipo === 'persone', carte = [], nodo = id => S.nodi.get(id), carta = (...x) => carte.push(el('div', { class: 'carta' }, ...x)), riga = (...x) => el('div', { class: 'carta-t' }, ...x);
  const SEGNA = 'Che cosa gli passa: si legge anche sulla freccia';
  if (k === 'accessi') for (const [a, o] of archi.filter(a => a.tipo === 'accesso' && a.da === n.id && nodo(a.a)).map(a => [a, nodo(a.a)]).sort((p, q) => perNome(p[1], q[1])))
    carta(riga(tessera(o, true), bNome(o), segmento(a), bTogli(a, o)), casellaArco(a, 'nota', 'Che cosa ci fa', 'Che cosa fa ' + nomeDi(n) + ' con ' + nomeDi(o)));
  if (k === 'da') for (const a of archi.filter(a => a.tipo === 'istruzioni' && a.da === n.id && arrivi(a).length).sort((p, q) => perNome(nodo(arrivi(p)[0]), nodo(arrivi(q)[0]))))
    carta(...arrivi(a).map(id => riga(bNome(nodo(id)), bTogli(a, nodo(id), id))), casellaArco(a, 'etichetta', SEGNA, 'Che cosa passa a ' + elencoNomi(arrivi(a).map(nodo))),
      el('button', { class: 'p-link', type: 'button', text: '+ Falla arrivare anche a un altro', onclick: () => { P.scelta = { cosa: 'anche', arco: a.id }; disegnaCorpo(); } }));
  if (k === 'riceve') for (const [a, o] of archi.filter(a => a.tipo === 'istruzioni' && arrivi(a).includes(n.id) && nodo(a.da)).map(a => [a, nodo(a.da)]).sort((p, q) => perNome(p[1], q[1])))
    carta(riga(bNome(o), bTogli(a, o, n.id)), casellaArco(a, 'etichetta', SEGNA, 'Che cosa gli passa ' + nomeDi(o)));
  const [spiega, niente, invito, cosa] = {
    accessi: [loro ? 'Gli strumenti e i dati che possono vedere o modificare.' : 'Gli strumenti con cui agisce e i dati che può vedere o modificare.', 'Ancora nessun accesso.', '+ Aggiungi un accesso', 'accesso'],
    da: [loro ? 'A chi possono dire che cosa fare.' : 'A chi può dire che cosa fare.', 'Per ora a nessuno.', '+ Aggiungi a chi le dà', 'da'],
    riceve: [loro ? 'Chi può dire loro che cosa fare.' : 'Chi può dirgli che cosa fare.', 'Per ora da nessuno.', '+ Aggiungi da chi le riceve', 'riceve'],
  }[k];
  return el('div', { class: 'p-lista' }, el('h2', { class: 'titolo', text: sezioniDi(n)[k] }), el('p', { class: 'sez-d', text: spiega }), ...(carte.length ? carte : [el('p', { class: 'niente', text: niente })]),
    el('button', { class: 'b tratto', type: 'button', text: invito, onclick: () => { P.scelta = { cosa }; disegnaCorpo(); } }));
}
function sceltaPagina(n) {
  const { cosa, arco } = P.scelta, a = arco && S.archi.get(arco); if (arco && !a) { P.scelta = null; return listaPagina(n); }
  const scegli = id => { if (a) aggiungiArrivo(a.id, id); else legaScelta(n, cosa, id); if (P) { P.scelta = null; aggiornaPagina(); } };
  const nuovo = el('input', { type: 'text', id: 'p-nuovo', autocomplete: 'off', placeholder: cosa === 'accesso' ? 'Nome di uno strumento o dato nuovo' : 'Nome di un agente nuovo', 'aria-label': 'Nome del nuovo blocco' });
  const crea = () => {
    const nome = nuovo.value.trim(); if (!nome) return nuovo.focus();
    nuovo.blur(); scegli(creaNodo(cosa === 'accesso' ? 'strumento' : 'agente', postoLibero(n.x + (cosa === 'accesso' ? 240 : 0), n.y + (cosa === 'accesso' ? 0 : cosa === 'riceve' ? -160 : 160)), nome).id);
  };
  nuovo.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); crea(); } });
  return el('div', { class: 'p-lista' }, el('button', { class: 'indietro', type: 'button', text: '← Indietro', onclick: () => { P.scelta = null; disegnaCorpo(); } }), el('h2', { class: 'titolo', text: a ? 'A chi altro arriva questa freccia?' : domanda(n, cosa) }),
    ...candidati(n, cosa, a).map(o => el('button', { class: 'voce', type: 'button', onclick: () => scegli(o.id) }, o.tipo === 'strumento' ? tessera(o, true) : el('span', { class: 'campione ' + o.tipo }), nomeDi(o))),
    el('div', { class: 'p-crea' }, nuovo, el('button', { class: 'b pieno', type: 'button', text: 'Crea', onclick: crea })));
}
pNome.addEventListener('input', () => { const n = P && S.nodi.get(P.id); if (!n) return; n.nome = pNome.value; ritocca(pNodo(n.id), { nome: n.nome }, 700); disegnaNodo(n.id); if (inOrdine()) ordinaTraPoco(); });
pNome.addEventListener('blur', () => { if (P && S.sid) manda(pNodo(P.id)); });
pNome.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); pNome.blur(); } });
$('#b-mappa').addEventListener('click', tornaAllaMappa);
function testoCambiato(path, nuovo) {                    // l'ha scritto un altro, o si è annullato: il cursore resta al suo posto
  if (!P || P.sez !== 'istruzioni' || P.scelta || path !== pTesto(P.id)) return;
  const t = $('#p-testo'), n = S.nodi.get(P.id); if (!t || !n) return;
  nuovo = nuovo || n.istruzioni; if (t.value === nuovo) return;
  const prima = t.value, a = t.selectionStart, b = t.selectionEnd, y = t.scrollTop; t.value = nuovo;
  if (document.activeElement === t) t.setSelectionRange(Testi.sposta(prima, nuovo, a), Testi.sposta(prima, nuovo, b));
  t.scrollTop = y; disegnaNav(n);
}

/* ================= schemi ================= */
function titolo() { const s = S.schemi.get(S.sid); $('#nome-schema').textContent = s ? (s.nome.trim() || 'Schema senza nome') : 'Schemi agentici'; }
function apriSchemi() { $('#schemi').hidden = false; $('#velo').hidden = false; $('#b-schemi').setAttribute('aria-expanded', 'true'); disegnaSchemi(); }
function chiudiSchemi() { $('#schemi').hidden = true; $('#velo').hidden = true; $('#b-schemi').setAttribute('aria-expanded', 'false'); if (S.sid) manda('schemi/' + S.sid); }
function disegnaSchemi(mostraTesto, link) {
  const p = $('#schemi'), lista = schemiOrdinati(), cor = S.schemi.get(S.sid);
  const pezzi = [el('h2', { text: 'Schemi' }), el('p', { class: 'sez-d', text: 'Sono gli stessi per tutti: quello che cambia uno lo vedono anche gli altri.' })];
  if (!lista.length) pezzi.push(el('p', { class: 'niente', text: S.confermato ? 'Ancora nessuno.' : 'Li sto caricando…' }));
  for (const s of lista) pezzi.push(el('button', { class: 'voce' + (s.id === S.sid ? ' attiva' : ''), type: 'button', text: s.nome.trim() || 'Schema senza nome', onclick: () => { chiudiSchemi(); if (s.id !== S.sid) apri(s.id); } }));
  pezzi.push(el('button', { class: 'b tratto', type: 'button', text: '+ Nuovo schema', disabled: !(S.confermato || S.locale), onclick: nuovoSchema }));
  if (cor) {
    const c = el('input', { type: 'text', id: 'c-schema', autocomplete: 'off', 'aria-label': 'Nome di questo schema', placeholder: 'Nome dello schema' });
    c.value = cor.nome;
    c.addEventListener('input', () => { const s = S.schemi.get(S.sid); if (!s) return; s.nome = c.value; ritocca('schemi/' + S.sid, { nome: c.value }, 700); titolo(); });
    pezzi.push(el('div', { class: 'corrente' }, el('h2', { text: 'Lo schema aperto' }), c,
      el('div', { class: 'fila' }, el('button', { class: 'b', type: 'button', text: 'Duplica', onclick: duplicaSchema }), el('button', { class: 'b', type: 'button', text: 'Copia come testo', onclick: copiaTesto })),
      mostraTesto ? el('p', { class: 'sez-d', text: 'Non sono riuscito a copiarlo da solo: selezionalo qui sotto e copialo.' }) : null,
      mostraTesto ? Object.assign(el('textarea', { readonly: true, 'aria-label': 'Lo schema scritto a parole' }), { value: mostraTesto }) : null,
      el('div', { class: 'fila' }, bConferma('Elimina questo schema', 'Tocca ancora per eliminarlo', eliminaSchema))));
  }
  if (db && db.puoInvitare()) pezzi.push(el('div', { class: 'corrente' }, el('h2', { text: 'Fai entrare qualcuno' }),
    el('p', { class: 'sez-d', text: link ? 'Copia questo link e mandalo:' : 'Manda un link: chi lo apre vede e modifica questi stessi schemi, e nient\'altro. Vale 7 giorni.' }),
    link ? Object.assign(el('textarea', { readonly: true, id: 'c-link', 'aria-label': 'Link d\'invito' }), { value: link })
      : el('div', { class: 'fila' }, el('button', { class: 'b', type: 'button', text: 'Manda il link', onclick: mandaInvito }))));
  p.replaceChildren(...pezzi.filter(Boolean));
}
async function mandaInvito(e) {
  const b = e.currentTarget; b.disabled = true;
  let url;
  try { url = await db.invita(); } catch (x) { b.disabled = false; return avviso('Non riesco a creare il link. Riprova tra poco.'); }
  const testo = 'La mappa degli agenti. Apri il link e mettila sul telefono come app. Vale 7 giorni.';
  try { await navigator.share({ title: 'Schemi agentici', text: testo, url }); }
  catch (x) {
    if (x.name !== 'AbortError') {
      try { await navigator.clipboard.writeText(testo + ' ' + url); avviso('Link copiato: incollalo nella chat.'); }
      catch (y) { return disegnaSchemi(null, url); }
    }
  }
  b.disabled = false;
}
function nuovoSchema() {
  const id = nuovoId(), s = { nome: 'Schema nuovo', creato: Date.now() };
  if (S.locale) scriviLocale();
  S.schemi.set(id, nSchema(id, s)); scrivi('schemi/' + id, s, true);
  apri(id); apriSchemi();
  const c = $('#c-schema'); if (c) { c.focus(); c.select(); }
}
async function aGruppi(lista, fn) { for (let i = 0; i < lista.length; i += 4) await Promise.all(lista.slice(i, i + 4).map(fn)); }
async function duplicaSchema() {
  const s = S.schemi.get(S.sid); if (!s) return;
  const id = nuovoId(), dati = { nome: (s.nome.trim() || 'Schema') + ' (copia)', creato: Date.now(), ...(s.auto ? {} : { auto: false }) };
  const nodi = [...S.nodi.values()].map(n => [n.id, corpoNodo(n)]), archi = [...S.archi.values()].map(a => [a.id, corpoArco(a)]);
  const lunghi = [...S.nodi.keys()].map(k => [k, { testo: testi.leggi(pTesto(k)) }]).filter(([, d]) => d.testo);
  chiudiSchemi(); avviso('Copio lo schema…');
  if (db) {
    nuovi.add('schemi/' + id);
    S.schemi.set(id, nSchema(id, dati));
    await scrivi('schemi/' + id, dati, true, true);
    await aGruppi(nodi, ([k, d]) => scrivi('schemi/' + id + '/nodi/' + k, d, false, true));
    await aGruppi(archi, ([k, d]) => scrivi('schemi/' + id + '/archi/' + k, d, false, true));
    await aGruppi(lunghi, ([k, d]) => scrivi('schemi/' + id + '/testi/' + k, d, false, true));
    aperta = null; segna([['', dati], ...lunghi.map(([k, d]) => ['/testi/' + k, d]), ...nodi.map(([k, d]) => ['/nodi/' + k, d]), ...archi.map(([k, d]) => ['/archi/' + k, d])].map(([p, d]) => ({ path: 'schemi/' + id + p, intero: true, prima: null, dopo: d })));
  } else {
    scriviLocale();
    locale.schemi[id] = { ...dati, nodi: Object.fromEntries(nodi), archi: Object.fromEntries(archi) };
    S.schemi.set(id, nSchema(id, dati));
  }
  apri(id); avviso('Copia pronta: stai guardando la copia.');
}
async function eliminaSchema() {
  const sid = S.sid; if (!sid) return;
  chiudiSchemi(); mandaTutto();
  if (db) { aperta = null; segna(['schemi/' + sid, ...db.sotto('schemi/' + sid)].map(path => ({ path, intero: true, prima: path.includes('/testi/') ? { testo: testi.leggi(path) } : ultimo(path), dopo: null })).filter(c => c.prima)); for (const c of fatte[fatte.length - 1].cambi) testi.scarta(c.path); }
  tolti.add('schemi/' + sid); chiudiSchema(); S.schemi.delete(sid);
  if (db) await togli('schemi/' + sid, true); else scriviLocale();   // il database toglie anche i suoi blocchi e le sue linee, in un colpo solo
  dopoSchemi(); avviso('Schema eliminato. «Annulla» lo rimette.');
}
function comeTesto() {
  const s = S.schemi.get(S.sid), nodi = [...S.nodi.values()].sort(perNome), archi = [...S.archi.values()], r = ['SCHEMA: ' + (s ? s.nome : '')];
  const nm = id => nomeDi(S.nodi.get(id));
  const elenco = l => l.length ? l.join('; ') : 'nessuno';
  const legami = n => ({
    acc: archi.filter(a => a.tipo === 'accesso' && a.da === n.id && S.nodi.has(a.a)).map(a => nm(a.a) + ' (' + (a.livello === 'modifica' ? 'può modificare' : 'può solo vedere') + (a.nota.trim() ? ': ' + a.nota.trim().replace(/\s+/g, ' ') : '') + ')'),
    da: archi.filter(a => a.tipo === 'istruzioni' && a.da === n.id && arrivi(a).length).map(a => arrivi(a).map(nm).join(' e ') + (a.etichetta.trim() ? ' (' + a.etichetta.trim().replace(/\s+/g, ' ') + ')' : '')),
    ric: archi.filter(a => a.tipo === 'istruzioni' && arrivi(a).includes(n.id) && S.nodi.has(a.da)).map(a => nm(a.da) + (a.etichetta.trim() ? ' (' + a.etichetta.trim().replace(/\s+/g, ' ') + ')' : '')),
  });
  for (const n of nodi.filter(n => n.tipo === 'persone')) {
    const l = legami(n);
    r.push('', 'PERSONE: ' + nomeDi(n), 'Ruolo: ' + (n.compito.trim() || '(da scrivere)'), 'Accessi: ' + elenco(l.acc), 'Danno istruzioni a: ' + elenco(l.da), 'Ricevono istruzioni da: ' + elenco(l.ric));
  }
  for (const n of nodi.filter(n => n.tipo === 'agente')) {
    const l = legami(n);
    r.push('', 'AGENTE: ' + nomeDi(n), '1. Istruzioni: ' + (istruzioniDi(n).trim() || '(da scrivere)'), '2. Compito: ' + (n.compito.trim() || '(da scrivere)'), '3. Accessi: ' + elenco(l.acc), '4. Dà istruzioni a: ' + elenco(l.da), '5. Riceve istruzioni da: ' + elenco(l.ric));
  }
  const strumenti = nodi.filter(n => n.tipo === 'strumento');
  if (strumenti.length) r.push('', 'STRUMENTI E DATI');
  for (const n of strumenti) {
    const chi = archi.filter(a => a.tipo === 'accesso' && a.a === n.id && S.nodi.has(a.da)).map(a => nm(a.da) + ' (' + (a.livello === 'modifica' ? 'può modificare' : 'può solo vedere') + (a.nota.trim() ? ': ' + a.nota.trim().replace(/\s+/g, ' ') : '') + ')');
    r.push('- ' + nomeDi(n) + (n.nota.trim() ? ': ' + n.nota.trim() : '') + ' | usato da: ' + elenco(chi));
  }
  return r.join('\n');
}
function copiaTesto() {
  const t = comeTesto();
  try { navigator.clipboard.writeText(t).then(() => avviso('Schema copiato come testo.'), () => disegnaSchemi(t)); } catch (e) { disegnaSchemi(t); }
}

/* ================= stato, avvisi, comandi ================= */
function avviso(t) { const a = $('#avviso'); a.textContent = t; a.hidden = false; clearTimeout(avviso.t); avviso.t = setTimeout(() => { a.hidden = true; }, 3400); }
function stato() {
  let t = 'Salvato', c = '';
  if (S.locale) { t = 'Solo su questo dispositivo'; c = 'attento'; }
  else if (S.guasto) { t = 'Dati non raggiungibili'; c = 'attento'; }
  else if (!db) t = S.lento ? 'Collegamento lento…' : 'Carico…';
  else if (testi && testi.fermo()) { t = 'Senza rete: salvato qui'; c = 'attento'; }
  else if (inCorso || attese.size || (testi && testi.sospesi())) t = 'Salvo…';
  else if (erroreSalva) { t = 'Non salvato'; c = 'attento'; }
  else if (!S.confermato) { t = S.lento ? 'Senza rete' : 'Carico…'; if (S.lento) c = 'attento'; }
  else if (S.lento) { t = 'Forse non aggiornato'; c = 'attento'; }
  const e = $('#stato'); e.textContent = t; e.className = 'stato ' + c;
}
function vuoto() {
  const v = $('#vuoto'); let t = '', b = null;
  if (S.guasto && !S.sid) t = 'Non riesco a leggere gli schemi salvati. Ricarica la pagina tra poco.';
  else if (!S.sid && !(S.confermato || S.locale)) t = S.lento ? 'Non riesco ancora a leggere gli schemi salvati. Riprovo da solo.' : 'Carico gli schemi…';
  else if (!S.sid) { t = 'Non c\'è ancora nessuno schema.'; b = el('button', { class: 'b pieno', type: 'button', text: 'Crea il primo schema', onclick: nuovoSchema }); }
  else if (!S.caricati.nodi) t = 'Carico lo schema…';
  else if (!S.nodi.size) t = 'Schema vuoto. Tocca Aggiungi per mettere il primo agente.';
  v.hidden = !t; v.replaceChildren(...(t ? [el('p', { text: t }), b].filter(Boolean) : []));
  document.querySelectorAll('.attrezzi button').forEach(x => { x.disabled = !S.sid; });
}
function chiudiTendina() { $('#menu-aggiungi').hidden = true; $('#b-aggiungi').setAttribute('aria-expanded', 'false'); }

$('#campione-strumento').style.background = COLORI.blu;
$('#campione-strumento').append(icona('dati', 18));
$('#b-schemi').addEventListener('click', () => { if ($('#schemi').hidden) apriSchemi(); else chiudiSchemi(); });
$('#velo').addEventListener('click', chiudiSchemi);
$('#b-aggiungi').addEventListener('click', () => { const m = $('#menu-aggiungi'); m.hidden = !m.hidden; $('#b-aggiungi').setAttribute('aria-expanded', String(!m.hidden)); });
$('#menu-aggiungi').addEventListener('click', e => { const b = e.target.closest('button[data-tipo]'); if (b) aggiungi(b.dataset.tipo); });
$('#b-collega').addEventListener('click', () => {
  chiudiTendina();
  if (S.collega) return finisciCollega();
  if (S.nodi.size < 2) return avviso('Servono almeno due blocchi da collegare.');
  seleziona(null); S.collega = { da: null }; segnaCollega();
});
$('#b-annulla').addEventListener('click', () => annulla(true));
$('#b-rifai').addEventListener('click', () => annulla(false));
$('#b-ordina').addEventListener('click', () => { chiudiTendina(); rimettiInOrdine(); });
$('#b-centra').addEventListener('click', () => { chiudiTendina(); toccato = false; centra(true); });
scheda.addEventListener('focusin', e => { if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) setTimeout(() => { if (document.activeElement === e.target) e.target.scrollIntoView({ block: 'nearest' }); }, 320); });
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && /^[zy]$/i.test(e.key) && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) { e.preventDefault(); return annulla(!(e.shiftKey || /y/i.test(e.key))); }
  if (e.key !== 'Escape') return;
  if (P) {
    const a = document.activeElement; if (a && /^(INPUT|TEXTAREA)$/.test(a.tagName)) return a.blur();
    if (P.scelta) { P.scelta = null; return disegnaCorpo(); }
    return tornaAllaMappa();
  }
  if (!$('#schemi').hidden) chiudiSchemi(); else if (!$('#menu-aggiungi').hidden) chiudiTendina(); else if (S.collega) finisciCollega(); else if (S.scelta) { S.scelta = null; disegnaScheda(); } else if (S.sel) seleziona(null);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) mandaTutto(); });
addEventListener('pagehide', mandaTutto);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(rimisura);
let grande = null;
new ResizeObserver(() => {                               // schermo girato o finestra divisa: subito, senza animazione, tutto lo schema in vista
  const r = piano.getBoundingClientRect(), p = grande; if (!r.width || !r.height) return;
  grande = { w: r.width, h: r.height };
  if (!p || (p.w === r.width && p.h === r.height) || !S.caricati.nodi) return;
  if (p.w !== r.width) { toccato = false; if (gesto && gesto.tipo !== 'nodo') gesto = { tipo: 'niente' }; }
  if (!toccato) centra(false);
  else { cancelAnimationFrame(animazione); S.vista = { k: S.vista.k, x: S.vista.x, y: S.vista.y + (r.height - p.h) / 2 }; applicaVista(); }   // cambia solo l'altezza (tastiera, avviso in alto): resta quello che si guardava
  if (S.sel && S.sel.tipo === 'nodo' && !largo()) mostraNodo(S.sel.id);
}).observe(piano);

/* ================= avvio ================= */
function avvia() {
  applicaVista(); stato(); vuoto(); attendiRete();
  db = window.Deposito;
  testi = Testi.crea(db, { cambiato: testoCambiato, stato, avviso, vivo: p => !!db.vedi(p.replace('/testi/', '/nodi/')) }); testi.riprendi(); stato();
  db.collection('schemi').onSnapshot(suSchemi, guasto);
  db.avvia();
}
avvia();
})();
