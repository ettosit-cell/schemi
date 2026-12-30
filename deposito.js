// Il deposito degli schemi: la chiave di questo dispositivo, le chiamate al database e una copia sul dispositivo.
// Ad app.js si presenta così: collection(percorso).onSnapshot(fn) e doc(percorso).set / update / delete.
// Ogni scrittura si vede subito qui e parte verso il database; ogni pochi secondi si chiede «che cosa è cambiato?»,
// così quello che scrive un altro dispositivo (o Claude dal computer) compare da solo.
(() => {
  'use strict';
  const CFG = window.CONFIG, $ = id => document.getElementById(id);
  const leggi = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const scrivi = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* si va avanti senza */ } };
  const casuale = n => btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(n)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const impronta = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, '0')).join('');
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  const mela = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  // Un link d'invito fa entrare senza codice, solo negli schemi. Su iPhone e iPad l'icona sulla schermata Home ha una
  // memoria sua: deve ripartire da questo stesso link, invito compreso, quindi lì si toglie il manifest e il link resta com'è.
  let invito = (location.hash.match(/^#invito=([A-Za-z0-9_-]{20,40})$/) || [])[1] || null, puoInvitare = false;
  if (invito && mela && !navigator.standalone) document.querySelector('link[rel="manifest"]')?.remove();

  // La chiave è la stessa dell'app dei video: un dispositivo già dentro lì è dentro anche qui. Non esce mai dal dispositivo.
  let chiave = leggi('wilgo.chiave');
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(chiave || '')) { chiave = casuale(32); scrivi('wilgo.chiave', chiave); }

  async function chiama(nome, corpo) {
    const testo = JSON.stringify(corpo);
    let r;
    try {
      r = await fetch(`${CFG.url}/rest/v1/rpc/${nome}`, { method: 'POST', cache: 'no-store', keepalive: testo.length < 60000,
        headers: { apikey: CFG.chiavePubblica, 'Content-Type': 'application/json' }, body: testo });
    } catch { throw Object.assign(new Error('senza rete'), { code: 'unavailable' }); }
    if (!r.ok) {
      const s = r.status;
      throw Object.assign(new Error('risposta ' + s), { status: s, code: s === 401 || s === 403 ? 'revoked' : s === 409 ? 'conflitto' : s === 429 ? 'quota_exceeded' : s >= 500 ? 'unavailable' : 'invalid_argument' });
    }
    return r.json();
  }

  /* ---- i documenti, come li ha visti questo dispositivo ---- */
  const docs = new Map();      // percorso → { racc, dati, g: giro del database, sporco: cambiato qui e non ancora confermato, snap }
  const ascolti = new Map();   // raccolta → chi la sta guardando
  const inVolo = new Map();    // percorso → scritture partite e non ancora tornate
  const mioGiro = new Map();   // percorso → giro della mia ultima scrittura confermata
  const sporche = new Set();   // raccolte da ridare a chi guarda
  let giro = 0, fresco = false, copia = false, daCapo = false, guasti = 0, fuori = false;
  let tEmetti = 0, tCopia = 0, tBatti = 0, tChiedi = 0, leggendo = null, ultimoTocco = Date.now();

  function metti(p, dati, g, sporco) {
    const i = p.lastIndexOf('/'), o = { racc: p.slice(0, i), dati, g: g || 0, sporco: !!sporco };
    o.snap = { id: p.slice(i + 1), data: () => ({ ...o.dati }) };
    docs.set(p, o); sporche.add(o.racc);
  }
  function leva(p) { const o = docs.get(p); if (o) { docs.delete(p); sporche.add(o.racc); } }
  function istantanea(r) {
    const l = [];
    for (const o of docs.values()) if (o.racc === r) l.push(o.snap);
    return { docs: l, metadata: { fromCache: !fresco } };
  }
  function emetti(tutte) {
    clearTimeout(tEmetti); tEmetti = 0;
    const quali = tutte ? [...ascolti.keys()] : [...sporche].filter(r => ascolti.has(r));
    sporche.clear();
    for (const r of quali) {
      const s = istantanea(r);
      for (const a of [...ascolti.get(r) || []]) { try { a.next(s); } catch (e) { console.error(e); } }
    }
    if (fresco) { clearTimeout(tCopia); tCopia = setTimeout(salvaCopia, 800); }
  }
  const pianifica = () => { if (!tEmetti) tEmetti = setTimeout(() => emetti(false), 0); };
  function salvaCopia() {
    const l = [...docs].filter(([, o]) => !o.sporco).map(([p, o]) => [p, o.dati, o.g]), tutto = JSON.stringify(l);
    scrivi('schemi.copia', tutto.length < 4e6 ? tutto : JSON.stringify(l.filter(([p]) => !p.includes('/testi/'))));   // la memoria del dispositivo è piccola: se non ci sta tutto, almeno la mappa
  }
  function leggiCopia() {
    try {
      const l = JSON.parse(leggi('schemi.copia') || 'null');
      if (!Array.isArray(l) || !l.length) return false;
      for (const [p, d, g] of l) if (typeof p === 'string' && d && typeof d === 'object') metti(p, d, g);
      return true;
    } catch { return false; }
  }

  /* ---- leggere: tutto la prima volta, poi solo quello che è cambiato ---- */
  function leggiGiro() {
    if (!leggendo) leggendo = unGiro().finally(() => { leggendo = null; });
    return leggendo;
  }
  async function unGiro() {
    const dopo = daCapo || !fresco ? 0 : giro, serie = guasti;
    let r;
    try { r = await chiama('schemi_leggi', { p_chiave: chiave, p_dopo: dopo }); }
    catch (e) { if (e.status === 403 || e.status === 401) porta(true); return; }
    if (dopo && r.giro < dopo) { daCapo = true; return; }
    if (!dopo) {                 // lettura completa: quello che nel database non c'è più si toglie anche qui
      if (serie === guasti) daCapo = false;
      const visti = new Set(r.docs.map(x => x.p));
      for (const k of [...docs.keys()]) if (!visti.has(k) && !inVolo.has(k) && !((mioGiro.get(k) || 0) > r.giro)) leva(k);
    }
    let saltato = Infinity;
    for (const x of r.docs) {
      if (inVolo.has(x.p)) { saltato = Math.min(saltato, x.g); continue; }   // qui c'è una modifica in viaggio: si rilegge dopo
      const o = docs.get(x.p);
      if (x.t) { if (o) leva(x.p); continue; }
      if (x.g < (mioGiro.get(x.p) || 0)) continue;          // risposta più vecchia della mia ultima scrittura
      if (!o || o.g !== x.g || (!dopo && o.sporco)) metti(x.p, x.d, x.g);
    }
    giro = Math.min(r.giro, saltato - 1);
    if (dopo && r.docs.length) ultimoTocco = Date.now();     // qualcuno ci sta lavorando: si resta svegli
    const primo = !fresco; fresco = true;
    porta(false);
    if (location.hash && (!mela || navigator.standalone)) history.replaceState(null, '', location.pathname);
    if (primo) chiama('schemi_invita', { p_chiave: chiave }).then(si => { puoInvitare = !!si; }, () => {});
    emetti(primo);
  }
  async function batti() {
    clearTimeout(tBatti);
    if (document.hidden || fuori) return;
    await leggiGiro();
    if (!fuori) tBatti = setTimeout(batti, Date.now() - ultimoTocco < 300000 ? 2500 : 10000);
  }

  /* ---- scrivere: subito qui, poi al database (se la rete cade riprova per una ventina di secondi) ---- */
  async function scrittura(ps, ops, qui) {
    for (const p of ps) inVolo.set(p, (inVolo.get(p) || 0) + 1);
    qui(); pianifica();
    try {
      for (let giri = 0; ; giri++) {
        try {
          const g = Number(await chiama('schemi_scrivi', { p_chiave: chiave, p_ops: ops })) || 0;
          // se dall'ultima lettura ho scritto solo io, quello che c'è qui è già quello del database: non serve riprenderlo
          const soloIo = g - ps.length === giro && ps.every(p => inVolo.get(p) === 1); if (soloIo) giro = g;
          for (const p of ps) {
            const mia = g - ps.length + 1 + ps.lastIndexOf(p); mioGiro.set(p, Math.max(mioGiro.get(p) || 0, mia));
            const o = docs.get(p);
            if (o && inVolo.get(p) === 1) { o.g = soloIo ? mia : -1; o.sporco = false; }   // -1: al prossimo giro si riprende com'è nel database, con dentro anche i ritocchi degli altri
          }
          return;
        } catch (e) {
          if (e.code === 'unavailable' && giri < 4) { await pausa([1000, 2500, 5000, 10000][giri]); continue; }
          guasti++; daCapo = true;                           // quello che si vede qui non è più quello salvato: si rilegge tutto
          if (e.status === 403 || e.status === 401) porta(true); else setTimeout(batti, 1500);
          throw Object.assign(e, { code: e.code === 'unavailable' ? 'offline' : e.code });
        }
      }
    } finally {
      for (const p of ps) { const n = inVolo.get(p) - 1; if (n > 0) inVolo.set(p, n); else inVolo.delete(p); }
    }
  }
  const insieme = async lista => {                           // [[percorso, ritocchi], …] in una scrittura sola
    for (let i = 0; i < lista.length; i += 200) {
      const l = lista.slice(i, i + 200);
      await scrittura(l.map(x => x[0]), l.map(([p, d]) => ({ op: 'update', path: p, data: d })), () => { for (const [p, d] of l) { const o = docs.get(p); if (o) metti(p, { ...o.dati, ...d }, o.g, true); } });
    }
  };
  const tutto = async ops => {                               // scritture di ogni tipo in un colpo solo: le usa «Annulla»
    for (let i = 0; i < ops.length; i += 200) {
      const l = ops.slice(i, i + 200);
      await scrittura(l.map(o => o.path), l, () => {
        for (const o of l) {
          const v = docs.get(o.path);
          if (o.op === 'set') metti(o.path, { ...o.data }, v?.g, true);
          else if (o.op === 'update') { if (v) metti(o.path, { ...v.dati, ...o.data }, v.g, true); }
          else { leva(o.path); for (const k of [...docs.keys()]) if (k.startsWith(o.path + '/')) leva(k); }
        }
      });
    }
  };
  // Un testo lungo: si scrive solo se nel database c'è ancora la versione da cui si è partiti; se no «conflitto», e chi chiama unisce e riprova.
  async function scriviTesto(p, testo) {
    if (docs.has(p) && (docs.get(p).g < 0 || docs.get(p).sporco)) await leggiGiro();
    const atteso = Math.max(0, docs.get(p)?.g ?? 0);
    inVolo.set(p, (inVolo.get(p) || 0) + 1);
    try {
      const g = Number(await chiama('schemi_scrivi', { p_chiave: chiave, p_ops: [{ op: 'set', path: p, data: { testo }, atteso }] })) || 0;
      mioGiro.set(p, g); metti(p, { testo }, g); if (g - 1 === giro) giro = g;
      pianifica();
    } catch (e) {
      if (e.status === 401 || e.status === 403) porta(true);
      if (e.code === 'conflitto') { inVolo.delete(p); await leggiGiro(); inVolo.set(p, 1); }
      throw e;
    } finally { const n = (inVolo.get(p) || 1) - 1; if (n > 0) inVolo.set(p, n); else inVolo.delete(p); }
  }
  const vedi = p => { const o = docs.get(p); return o ? { ...o.dati } : null; };
  const sotto = p => [...docs.keys()].filter(k => k.startsWith(p + '/'));
  const doc = p => ({
    set: dati => scrittura([p], [{ op: 'set', path: p, data: dati }], () => metti(p, { ...dati }, docs.get(p)?.g, true)),
    update: patch => insieme([[p, patch]]),
    delete: () => scrittura([p], [{ op: 'delete', path: p }], () => { leva(p); for (const k of [...docs.keys()]) if (k.startsWith(p + '/')) leva(k); }),
  });
  const collection = r => ({
    onSnapshot(next) {
      const a = { next };
      if (!ascolti.has(r)) ascolti.set(r, new Set());
      ascolti.get(r).add(a);
      if (fresco || copia) setTimeout(() => { if (ascolti.get(r)?.has(a)) next(istantanea(r)); }, 0);
      return () => { ascolti.get(r)?.delete(a); };
    },
  });

  /* ---- la porta: un dispositivo nuovo mostra un codice, e chi è già dentro lo fa entrare ---- */
  function porta(chiusa) {
    if (chiusa === fuori) return;
    fuori = chiusa; $('porta').hidden = !chiusa;
    if (!chiusa) { clearTimeout(tChiedi); return; }
    clearTimeout(tBatti);
    for (const k of [...docs.keys()]) leva(k);                // un dispositivo che non è più dentro non tiene niente
    scrivi('schemi.copia', null); copia = false; fresco = false; giro = 0;
    emetti(true); chiedi();
  }
  async function chiedi() {
    clearTimeout(tChiedi);
    if (!fuori) return;
    try {
      if (invito) {
        const t = invito; invito = null;
        let ok;
        try { ok = await chiama('schemi_accetta', { p_invito: t, p_impronta: await impronta(chiave) }); }
        catch (e) { invito = t; throw e; }
        if (!ok) $('porta-testo').textContent = 'Questo invito è scaduto: fattene mandare un altro, oppure manda questo codice a chi ti ha invitato.';
      }
      await leggiGiro();                                     // appena qualcuno lo fa entrare, si apre da solo
      if (!fuori) return batti();
      const r = await chiama('wilgo_dash_chiedi', { p_impronta: await impronta(chiave) });
      if (r.stato === 'dentro') { tChiedi = setTimeout(chiedi, 3000); return; }
      $('codice').textContent = r.codice.slice(0, 3) + ' ' + r.codice.slice(3); $('porta-errore').textContent = '';
      tChiedi = setTimeout(chiedi, 3000);
    } catch { $('porta-errore').textContent = 'Non riesco a collegarmi. Riprovo tra poco.'; tChiedi = setTimeout(chiedi, 10000); }
  }

  ['pointerdown', 'keydown'].forEach(n => addEventListener(n, () => { ultimoTocco = Date.now(); }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (fuori) chiedi(); else batti(); } });
  addEventListener('online', () => { if (fuori) chiedi(); else batti(); });

  /* ---- come si installa: solo a chi la sta guardando dal browser ---- */
  const app = navigator.standalone || matchMedia('(display-mode: standalone)').matches, avvisoApp = $('installa');
  let proposta = null;
  function istruzioni(t) {
    if (app || leggi('schemi.senza-istruzioni')) return;
    avvisoApp.hidden = false; avvisoApp.querySelector('p').textContent = t; avvisoApp.querySelector('.si').hidden = !proposta;
    dispatchEvent(new Event('resize'));
  }
  const nascondi = () => { avvisoApp.hidden = true; dispatchEvent(new Event('resize')); };
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); proposta = e; istruzioni('Mettila sul dispositivo come app: si apre dalla sua icona.'); });
  addEventListener('appinstalled', nascondi);
  avvisoApp.querySelector('.si').onclick = () => { proposta?.prompt(); nascondi(); };
  avvisoApp.querySelector('.no').onclick = () => { nascondi(); scrivi('schemi.senza-istruzioni', '1'); };
  if (mela) istruzioni('Per averla come app: tocca Condividi, poi «Aggiungi alla schermata Home».');
  if ('serviceWorker' in navigator && location.pathname.startsWith('/schemi/')) navigator.serviceWorker.register('sw.js').catch(() => {});

  // Crea un link nuovo: il segreto nasce qui e al database arriva solo la sua impronta.
  async function invita() {
    const segreto = casuale(20);
    await chiama('schemi_invita', { p_chiave: chiave, p_impronta: await impronta(segreto) });
    return `${location.origin}${location.pathname}#invito=${segreto}`;
  }

  window.Deposito = { collection, doc, insieme, tutto, vedi, sotto, scriviTesto, fresco: () => fresco && !fuori, invita, puoInvitare: () => puoInvitare, avvia() { copia = leggiCopia(); if (copia) emetti(true); batti(); } };
})();
