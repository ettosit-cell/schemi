// I testi lunghi (le istruzioni degli agenti): non si perde niente, nemmeno senza rete o scrivendo in due.
//   Ogni testo che si sta scrivendo è una «bozza»: resta anche sul dispositivo finché il database non l'ha presa.
//   Chi manda dice da quale versione è partito; se intanto un altro ha scritto, i due testi si uniscono e si rimanda.
//   Testi.unisci(base, mio, suo) → {testo, doppio}   doppio: nello stesso punto c'erano due versioni e si tengono tutte e due
(() => {
  'use strict';

  /* ---- unire due testi partiti dallo stesso ---- */
  function differenze(a, b) {                            // dove b è diverso da a: [{i0, i1, j0, j1}]
    let p = 0, q = 0; while (p < a.length && p < b.length && a[p] === b[p]) p++;
    while (q < a.length - p && q < b.length - p && a[a.length - 1 - q] === b[b.length - 1 - q]) q++;
    const n = a.length - p - q, m = b.length - p - q; if (!n && !m) return [];
    if (!n || !m || n * m > 4e6) return [{ i0: p, i1: p + n, j0: p, j1: p + m }];
    const w = m + 1, t = new Uint32Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i * w + j] = a[p + i] === b[p + j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
    const out = []; let i = 0, j = 0, h = null;
    const chiudi = () => { if (h) { h.i1 = p + i; h.j1 = p + j; out.push(h); h = null; } };
    while (i < n || j < m) {
      if (i < n && j < m && a[p + i] === b[p + j]) { chiudi(); i++; j++; continue; }
      if (!h) h = { i0: p + i, j0: p + j };
      if (j >= m || (i < n && t[(i + 1) * w + j] >= t[i * w + j + 1])) i++; else j++;
    }
    chiudi(); return out;
  }
  const righe = t => t.match(/[^\n]*\n|[^\n]+$/g) || [], parole = t => t.match(/\s+|[^\s]+/g) || [];
  function tre(a, b, c, fini) {                          // a: la base; b: il mio; c: il suo
    const H = [differenze(a, b), differenze(a, c)], testi = [b, c], k = [0, 0]; let i = 0, out = '', doppio = false;
    while (k[0] < H[0].length || k[1] < H[1].length) {
      const lo = Math.min(...[0, 1].map(s => (H[s][k[s]] ? H[s][k[s]].i0 : Infinity))); let hi = lo; const presi = [[], []];
      out += a.slice(i, lo).join('');
      for (let ancora = true; ancora;) {
        ancora = false;
        for (const s of [0, 1]) { const h = H[s][k[s]]; if (h && (h.i0 < hi || h.i0 === lo)) { presi[s].push(h); hi = Math.max(hi, h.i1); k[s]++; ancora = true; } }
      }
      const pezzo = s => { let x = lo, r = []; for (const h of presi[s]) { r = r.concat(a.slice(x, h.i0), testi[s].slice(h.j0, h.j1)); x = h.i1; } return r.concat(a.slice(x, hi)); };
      const mio = pezzo(0), suo = pezzo(1);
      if (!presi[1].length || mio.join('') === suo.join('')) out += mio.join('');
      else if (!presi[0].length) out += suo.join('');
      else if (!fini) { const r = tre(parole(a.slice(lo, hi).join('')), parole(mio.join('')), parole(suo.join('')), true); out += r.testo; doppio = doppio || r.doppio; }
      else { const x = mio.join(''), y = suo.join(''); out += x + (x && y && !/\s$/.test(x) && !/^\s/.test(y) ? ' ' : '') + y; doppio = doppio || !!(x.trim() && y.trim()); }
      i = hi;
    }
    return { testo: out + a.slice(i).join(''), doppio };
  }
  function unisci(base, mio, suo) {
    if (mio === suo || suo === base) return { testo: mio, doppio: false };
    if (mio === base) return { testo: suo, doppio: false };
    return tre(righe(base), righe(mio), righe(suo), false);
  }
  // Dove finisce il cursore quando il testo intorno cambia.
  function sposta(prima, dopo, pos) {
    let p = 0; const m = Math.min(prima.length, dopo.length); while (p < m && prima[p] === dopo[p]) p++;
    if (pos <= p) return pos;
    let q = 0; while (q < m - p && prima[prima.length - 1 - q] === dopo[dopo.length - 1 - q]) q++;
    return pos >= prima.length - q ? pos + dopo.length - prima.length : Math.min(pos, dopo.length - q);
  }

  /* ---- le bozze ---- */
  const SEGNO = 'schemi.bozza.';
  function crea(db, { cambiato, stato, avviso, vivo }) { // cambiato(percorso, testo): il testo da mostrare non è più quello di prima
    const bozze = new Map(); let fermo = false;
    const nelDb = p => { const d = db.vedi(p); return d && typeof d.testo === 'string' ? d.testo : null; };
    const leggi = p => (bozze.has(p) ? bozze.get(p).testo : nelDb(p) || '');
    function fissa(p) { const b = bozze.get(p); if (!b) return; clearTimeout(b.tf); b.tf = 0; try { localStorage.setItem(SEGNO + p, JSON.stringify({ testo: b.testo, base: b.base })); } catch { /* memoria piena: resta quello che c'è nel database */ } }
    function chiudi(p) { const b = bozze.get(p); if (!b) return; clearTimeout(b.t); clearTimeout(b.tf); bozze.delete(p); try { localStorage.removeItem(SEGNO + p); } catch { /* niente */ } stato(); }
    function programma(p, ms) { const b = bozze.get(p); if (!b) return; clearTimeout(b.t); b.t = setTimeout(() => manda(p), ms); }
    function scrivi(p, testo) {
      let b = bozze.get(p); if (!b) bozze.set(p, b = { base: nelDb(p) || '', da: Date.now(), t: 0, tf: 0, volo: null });
      b.testo = testo; if (!b.tf) b.tf = setTimeout(() => fissa(p), 400);
      programma(p, Math.max(0, Math.min(1200 + Math.min(3000, testo.length / 20), 12000 - (Date.now() - b.da)))); stato();   // quando ci si ferma un attimo, e comunque ogni dodici secondi
    }
    function riunisci(p, suo) {
      const b = bozze.get(p), r = unisci(b.base, b.testo, suo), prima = b.testo; b.base = suo; b.testo = r.testo; fissa(p);
      if (r.testo !== prima) cambiato(p, r.testo);
      if (r.doppio) avviso('Avete scritto nello stesso punto: ho tenuto tutte e due le versioni.');
    }
    function manda(p) {
      const b = bozze.get(p); if (!b) return Promise.resolve(true); if (b.volo) return b.volo;
      clearTimeout(b.t);
      b.volo = (async () => {
        if (!db.fresco()) { programma(p, 1500); return false; }
        for (let giri = 0; giri < 8; giri++) {
          if (!vivo(p)) { chiudi(p); return true; }      // l'agente non c'è più
          const suo = nelDb(p); if (suo !== null && suo !== b.base) riunisci(p, suo);
          const t = b.testo; if (t === b.base && (suo !== null || !t)) { chiudi(p); return true; }
          try { await db.scriviTesto(p, t); }
          catch (e) {
            if (e.code === 'conflitto') continue;
            fermo = e.code === 'unavailable'; programma(p, fermo ? 5000 : 30000);
            if (!fermo) avviso(e.code === 'revoked' ? 'Questo dispositivo non è più dentro: il testo resta qui.' : 'Il testo non è ancora salvato per gli altri: resta su questo dispositivo e riprovo.');
            stato(); return false;
          }
          fermo = false; b.base = t; b.da = Date.now();
          if (b.testo === t) { chiudi(p); return true; }
          fissa(p);                                      // intanto si è scritto ancora
        }
        programma(p, 1500); return true;
      })().finally(() => { b.volo = null; });
      return b.volo;
    }
    function arrivato(p) {                               // il database ha un testo nuovo per questo percorso
      const b = bozze.get(p), suo = nelDb(p);
      if (!b) return cambiato(p, suo || '');
      if (!b.volo && suo !== null && suo !== b.base) riunisci(p, suo);
    }
    function riprendi() {                                // le bozze rimaste sul dispositivo dall'altra volta
      const l = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(SEGNO)) l.push(k); } } catch { return; }
      for (const k of l) { const p = k.slice(SEGNO.length); if (bozze.has(p)) continue; try { const d = JSON.parse(localStorage.getItem(k)); if (typeof d.testo === 'string' && typeof d.base === 'string') { bozze.set(p, { testo: d.testo, base: d.base, da: Date.now(), t: 0, tf: 0, volo: null }); programma(p, 800); } } catch { /* rovinata: si lascia */ } }
    }
    addEventListener('online', () => { for (const p of bozze.keys()) programma(p, 300); });
    return { leggi, scrivi, manda, arrivato, riprendi, scarta: chiudi, sospesi: () => bozze.size > 0, fermo: () => fermo && bozze.size > 0, fissaTutto: () => { for (const p of bozze.keys()) fissa(p); }, mandaTutto: () => Promise.all([...bozze.keys()].map(manda)) };
  }

  const api = { unisci, sposta, crea };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.Testi = api;
})();
