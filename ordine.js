// L'ordine dello schema: dove va ogni blocco e che strada fa ogni linea. Solo conti, niente pagina.
//   Ordine.disponi(nodi, archi)  → Map id → {x, y}     mette i blocchi in file e colonne, partendo solo dai collegamenti
//   Ordine.traccia(nodi, archi)  → Map id → {punti, etichetta}   linee fatte solo di tratti verticali e orizzontali;
//                                  etichetta: {righe, x, y, ancora, r}  la scritta già mandata a capo e il rettangolo che occupa
// nodi: {id, tipo, w, h, tw, th, ty, x, y}; tw/th/ty = misure e posto della tessera colorata di uno strumento.
// archi: {id, tipo, da, a, etichetta, fascio}; quelli con lo stesso fascio sono una freccia sola che parte insieme e poi si divide.
// Chi comanda sta sopra a chi riceve; strumenti e dati stanno in colonna di lato, oppure sotto a chi li usa.
// Stessi collegamenti = stesso disegno su ogni dispositivo: niente numeri a caso.
(() => {
  'use strict';
  const M = 13, SEP = 10, STACCO = 5;                  // distanza linea-blocco, tra linee parallele, tra la punta e il blocco
  const PASSO_T = 122, LARGO_T = 108;                  // strumenti affiancati
  const media = l => l.reduce((s, v) => s + v, 0) / l.length;
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const perId = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

  /* ---- le scritte: larghezza stimata uguale su ogni dispositivo, un po' abbondante, e a capo tra le parole ---- */
  const RIGA = 13.5;
  const lettera = c => ("iljI.,:;'’|!".includes(c) ? 3.2 : c === ' ' ? 3.3 : 'ftr()-"«»'.includes(c) ? 4.6 : 'mwMW@%'.includes(c) ? 10.2 : c >= 'A' && c <= 'Z' ? 7.8 : 6.5);
  const largo = t => { let w = 0; for (const c of t) w += lettera(c); return w; };
  function spezza(testo, max) {
    const righe = [];
    for (const pezzo of testo.trim().split(/\s*\n\s*/)) {
      let r = '';
      for (let p of pezzo.split(/\s+/)) {
        if (r && largo(r + ' ' + p) <= max) { r += ' ' + p; continue; }
        if (r) righe.push(r);
        while (largo(p) > max && p.length > 1) { let n = p.length - 1; while (n > 1 && largo(p.slice(0, n)) > max) n--; righe.push(p.slice(0, n)); p = p.slice(n); }
        r = p;
      }
      if (r) righe.push(r);
    }
    return righe;
  }
  function aCapo(testo, max) {                          // il minor numero di righe che sta in max, poi righe di lunghezza simile
    max = Math.max(max, Math.min(150, ...[Math.max(0, ...testo.split(/\s+/).map(largo))]));
    let righe = spezza(testo, max);
    if (righe.length > 1) for (let m = max - 6; m > max * .45; m -= 6) { const l = spezza(testo, m); if (l.length > righe.length || l.some(r => largo(r) > m)) break; righe = l; }
    return { righe, w: Math.max(...righe.map(largo)) + 4, h: righe.length * RIGA };
  }

  // Posti il più vicino possibile a quelli desiderati, nello stesso ordine e con almeno sep[i] tra i e i+1.
  function posa(des, sep, pesi) {
    const off = [0]; for (let i = 1; i < des.length; i++) off[i] = off[i - 1] + sep[i - 1];
    const b = [];
    des.forEach((d, i) => {
      const w = pesi ? pesi[i] : 1; b.push({ s: (d - off[i]) * w, w, n: 1 });
      while (b.length > 1 && b[b.length - 2].s / b[b.length - 2].w > b[b.length - 1].s / b[b.length - 1].w) { const u = b.pop(), v = b[b.length - 1]; v.s += u.s; v.w += u.w; v.n += u.n; }
    });
    const out = []; for (const g of b) for (let k = 0; k < g.n; k++) out.push(g.s / g.w + off[out.length]);
    return out;
  }

  /* ================= dove va ogni blocco ================= */
  function gruppo(ns, as, lati) {
    const N = new Map(ns.map(n => [n.id, n])), pos = new Map();
    const ag = ns.filter(n => n.tipo !== 'strumento').map(n => n.id).sort(perId), st = ns.filter(n => n.tipo === 'strumento').map(n => n.id).sort(perId);
    const istr = as.filter(a => a.tipo === 'istruzioni').sort((a, b) => perId(a.a, b.a) || perId(a.id, b.id));
    const persona = u => N.get(u).tipo === 'persone';

    // 1. chi viene prima di chi: le frecce che tornano indietro (le correzioni) non contano per l'altezza
    const giu = new Map(ag.map(u => [u, []])), entra = new Map(ag.map(u => [u, 0])), sotto = new Map(ag.map(u => [u, []])), sopra = new Map(ag.map(u => [u, []]));
    for (const a of istr) if (!giu.get(a.da).includes(a.a)) { giu.get(a.da).push(a.a); entra.set(a.a, entra.get(a.a) + 1); }
    const stato = new Map(), visita = [];
    const scendi = u => {
      stato.set(u, 1); visita.push(u);
      for (const v of giu.get(u)) { if (stato.get(v) === 1) continue; sotto.get(u).push(v); sopra.get(v).push(u); if (!stato.has(v)) scendi(v); }
      stato.set(u, 2);
    };
    const inizi = ag.filter(u => !entra.get(u)).sort((a, b) => persona(b) - persona(a) || perId(a, b));
    for (const u of inizi) if (!stato.has(u)) scendi(u);
    // chi resta sta in un giro senza inizio: in cima va chi raggiunge tutti in meno passi e con meno frecce all'indietro
    const quantoAlto = u => {
      const passi = new Map([[u, 0]]), coda = [u]; let indietro = 0; const su = new Set(), visti = new Set();
      for (const x of coda) for (const v of giu.get(x)) if (!passi.has(v)) { passi.set(v, passi.get(x) + 1); coda.push(v); }
      const vai = x => { visti.add(x); su.add(x); for (const v of giu.get(x)) { if (su.has(v)) indietro++; else if (!visti.has(v)) vai(v); } su.delete(x); }; vai(u);
      return (ag.length - passi.size) * 100 + Math.max(...passi.values()) + indietro - (persona(u) ? 1000 : 0);
    };
    for (;;) {
      const resta = ag.filter(u => !stato.has(u)); if (!resta.length) break;
      const v = new Map(resta.map(u => [u, quantoAlto(u)])); scendi(resta.sort((a, b) => v.get(a) - v.get(b) || perId(a, b))[0]);
    }
    const liv = new Map(), livello = u => { if (!liv.has(u)) liv.set(u, sopra.get(u).length ? 1 + Math.max(...sopra.get(u).map(livello)) : 0); return liv.get(u); };
    ag.forEach(livello);

    // 2. chi dà istruzioni senza riceverne sta di fianco a chi le riceve (se sopra c'è già qualcuno), altrimenti appena sopra
    const fianco = new Map(), solitario = u => !persona(u) && !sopra.get(u).length && sotto.get(u).length > 0;
    for (const u of ag) {
      if (sopra.get(u).length || !sotto.get(u).length) continue;
      const c = [...sotto.get(u)].sort((a, b) => liv.get(a) - liv.get(b) || perId(a, b))[0], r = liv.get(c);
      const gia = [...fianco.values()].filter(f => f.di === c).length, soli = ag.filter(v => liv.get(v) === r && !fianco.has(v)).length === 1;
      if (solitario(u) && gia < 2 && soli && sopra.get(c).some(p => p !== u && !solitario(p))) { fianco.set(u, { di: c, lato: gia ? 1 : -1 }); liv.set(u, r); }
      else liv.set(u, r - 1);
    }
    const usati = [...new Set(liv.values())].sort((a, b) => a - b);
    const riga = new Map([...liv].map(([u, r]) => [u, usati.indexOf(r)])), righe = usati.map(() => []);
    for (const u of visita) if (!fianco.has(u)) righe[riga.get(u)].push(u);

    // 3. nella fila, ognuno vicino a chi lo comanda e a chi comanda
    const indice = new Map(), numera = () => righe.forEach(l => l.forEach((u, i) => indice.set(u, i - (l.length - 1) / 2)));
    numera();
    for (let g = 0; g < 6; g++) {
      const vicini = g % 2 ? sotto : sopra;
      for (const l of righe) {
        const v = new Map(l.map(u => { const k = vicini.get(u).filter(x => indice.has(x)); return [u, k.length ? media(k.map(x => indice.get(x))) : indice.get(u)]; }));
        const prima = new Map(l.map((u, i) => [u, i])); l.sort((a, b) => v.get(a) - v.get(b) || prima.get(a) - prima.get(b));
      }
      numera();
    }

    // 4. strumenti e dati: in colonna di lato, oppure sotto a chi li usa se ha dei colleghi accanto e nessuno sotto
    const usa = new Map(st.map(t => [t, [...new Set(as.filter(a => a.tipo === 'accesso' && a.a === t).map(a => a.da))]]));
    const posto = new Map(), foglia = u => !sotto.get(u).length;
    const latoDi = u => { if (fianco.has(u)) return fianco.get(u).lato; const l = righe[riga.get(u)]; return l.length === 1 ? 0 : l[0] === u ? -1 : l[l.length - 1] === u ? 1 : 0; };
    for (const t of st) {
      const us = usa.get(t), u = us[0], r = riga.get(u), l = righe[r];
      const insieme = us.every(v => riga.get(v) === r && !fianco.has(v) && foglia(v));
      if (insieme && l.length >= 2) posto.set(t, 'sotto');
      else if (us.length === 1 && l.length > 2 && !latoDi(u) && !fianco.has(u)) posto.set(t, 'accanto');
      else { const s = us.reduce((x, v) => x + latoDi(v), 0); posto.set(t, s < 0 || (s === 0 && us.length === 1 && lati && !fianco.has(u) && ![...fianco.values()].some(f => f.di === u && f.lato < 0)) ? -1 : 1); }
    }

    // 5. le colonne: distanza tra i colleghi, poi ognuno al centro di chi comanda
    const est = new Map(ag.map(u => {
      const n = N.get(u), s = st.filter(t => posto.get(t) === 'sotto' && usa.get(t).length === 1 && usa.get(t)[0] === u).length, acc = st.filter(t => posto.get(t) === 'accanto' && usa.get(t)[0] === u).length;
      const m = Math.max(n.w / 2, Math.min(3, s) * PASSO_T / 2);
      return [u, { s: m, d: Math.max(m, acc ? n.w / 2 + 40 + Math.ceil(acc / 3) * PASSO_T : 0) }];
    }));
    const X = new Map(ag.map(u => [u, 0])), nota = (a, b) => Math.max(0, ...istr.filter(e => (e.da === a && e.a === b) || (e.da === b && e.a === a)).map(e => { const t = (e.etichetta || '').trim(); return t ? aCapo(t, t.length > 75 ? 200 : 150).w : 0; }));
    const sep = l => l.slice(1).map((u, i) => est.get(l[i]).d + est.get(u).s + 58);
    const sistema = (l, des, pesi) => posa(des, sep(l), pesi).forEach((x, i) => X.set(l[i], x));
    righe.forEach(l => sistema(l, l.map((u, i) => i * 230 - (l.length - 1) * 115)));
    for (let g = 0; g < 16; g++) {
      const vic = g % 2 ? sotto : sopra, ordine = g % 2 ? [...righe].reverse() : righe;
      for (const l of ordine) {
        const k = l.map(u => vic.get(u).filter(v => !fianco.has(v)));
        sistema(l, l.map((u, i) => k[i].length ? media(k[i].map(v => X.get(v))) : X.get(u)), k.map(x => x.length ? 1 : .05));
      }
    }
    const x0 = righe[0].length ? media(righe[0].map(u => X.get(u))) : 0;
    for (const u of ag) X.set(u, Math.round(X.get(u) - x0));
    for (const [u, f] of fianco) {
      const c = f.di, gap = Math.max(64, nota(u, c) + 34);
      X.set(u, X.get(c) + f.lato * Math.round((f.lato < 0 ? est.get(c).s + est.get(u).d : est.get(c).d + est.get(u).s) + gap));
    }

    // 6. le file: altezza del più alto, più la fascia degli strumenti che stanno sotto
    const Y = new Map(), diLato = st.filter(t => posto.get(t) === 1 || posto.get(t) === -1), serve = Math.max(diLato.reduce((x, t) => x + N.get(t).h + 14, 0) / 2, 0);
    const aria = righe.length > 1 ? lim((serve - ag.reduce((x, u) => fianco.has(u) ? x : x + 140 / righe[riga.get(u)].length, 0)) / (righe.length - 1), 0, 120) : 0; let y = 0;
    const tutti = righe.map((l, r) => ag.filter(u => riga.get(u) === r));
    righe.forEach((l, r) => {
      const h = Math.max(56, ...tutti[r].map(u => N.get(u).h)), acc = Math.max(0, ...l.map(u => Math.min(3, st.filter(t => posto.get(t) === 'accanto' && usa.get(t)[0] === u).length)));
      const H = Math.max(h, acc * 96 - 10);
      for (const u of tutti[r]) Y.set(u, y + H / 2);
      y += H;
      const fascia = st.filter(t => posto.get(t) === 'sotto' && riga.get(usa.get(t)[0]) === r);
      if (fascia.length) {
        const conta = new Map(), piani = [[], []];
        for (const t of fascia) { const k = usa.get(t).join(), n = conta.get(k) || 0; conta.set(k, n + 1); const p = Math.floor(n / 3); (piani[p] = piani[p] || []).push(t); }
        const larga = Math.max(...fascia.map(t => N.get(t).h));
        y += 26 + Math.min(40, 5 * as.filter(a => fascia.includes(a.a)).length);
        for (const p of piani) if (p && p.length) {
          const des = p.map(t => media(usa.get(t).map(u => X.get(u)))), ord = p.map((t, i) => i).sort((a, b) => des[a] - des[b] || perId(p[a], p[b]));
          posa(ord.map(i => des[i]), ord.slice(1).map(() => PASSO_T)).forEach((x, k) => pos.set(p[ord[k]], { x: Math.round(x), y: Math.round(y + N.get(p[ord[k]]).h / 2) }));
          y += larga + 30;
        }
        y -= 30;
      }
      const piu = Math.max(l.length, (righe[r + 1] || []).length) > 1;
      const scritte = istr.filter(e => { const p = riga.get(e.da), q = riga.get(e.a); return Math.min(p, q) === r && Math.abs(p - q) === 1 && !fianco.has(e.da) && !fianco.has(e.a) && (e.etichetta || '').trim(); }).map(e => aCapo(e.etichetta.trim(), 150).h + 24);
      y += Math.max(60 + (piu ? 26 : 0) + aria, ...scritte);
    });
    for (const u of ag) pos.set(u, { x: X.get(u), y: Math.round(Y.get(u)) });
    for (const u of ag) {
      const l = st.filter(t => posto.get(t) === 'accanto' && usa.get(t)[0] === u);
      l.forEach((t, i) => { const c = Math.floor(i / 3), k = i % 3, m = Math.min(3, l.length - c * 3); pos.set(t, { x: X.get(u) + N.get(u).w / 2 + 40 + LARGO_T / 2 + c * PASSO_T, y: Math.round(Y.get(u) - (N.get(t).ty || 0) + (k - (m - 1) / 2) * 96) }); });
    }

    // 7. le colonne di lato: ogni strumento all'altezza di chi lo usa; se una colonna è troppo piena, i suoi passano dall'altra parte
    const colonna = lato => {
      const l = st.filter(t => posto.get(t) === lato).map(t => ({ t, d: media(usa.get(t).map(u => Y.get(u))), n: usa.get(t).length })).sort((a, b) => a.d - b.d || a.n - b.n || perId(a.t, b.t));
      const ys = posa(l.map(o => o.d), l.slice(1).map((o, i) => { const a = N.get(l[i].t), b = N.get(o.t); return (a.h / 2 + a.ty) * -1 + a.h + b.h / 2 + b.ty + 14; }), l.map(o => o.n === 1 ? 3 : 1));
      l.forEach((o, i) => { o.y = ys[i]; o.via = Math.abs(ys[i] - o.d); });
      return l;
    };
    for (let g = 0; g < st.length; g++) {
      const d = colonna(1), s = colonna(-1), pieno = Math.max(0, ...d.map(o => o.via));
      if (pieno < 120 || s.length >= d.length - 1) break;
      const o = d.filter(o => o.n === 1 && !fianco.has(usa.get(o.t)[0]) && latoDi(usa.get(o.t)[0]) <= 0).sort((a, b) => b.via - a.via || perId(a.t, b.t))[0];
      if (!o) break;
      posto.set(o.t, -1);
    }
    for (const lato of [-1, 1]) {
      const l = colonna(lato); if (!l.length) continue;
      const y1 = l[0].y - 70, y2 = l[l.length - 1].y + 70, storte = as.filter(a => a.tipo === 'accesso' && l.some(o => o.t === a.a && Math.abs(o.y - Y.get(a.da)) > 20)).length;
      let b = 0;
      for (const n of ns) { const p = pos.get(n.id); if (!p || l.some(o => o.t === n.id) || p.y + n.h / 2 < y1 || p.y - n.h / 2 > y2) continue; b = Math.max(b, lato * p.x + n.w / 2); }
      for (const o of l) { const n = N.get(o.t); pos.set(o.t, { x: Math.round(lato * (b + 34 + Math.min(70, SEP * storte) + n.w / 2)), y: Math.round(o.y - n.ty) }); }
    }
    return pos;
  }

  function disponi(nodi, archi) {
    const N = new Map(nodi.map(n => [n.id, { ty: 0, ...n }])), as = archi.filter(a => N.has(a.da) && N.has(a.a) && a.da !== a.a), fuori = new Map();
    const capo = new Map(nodi.map(n => [n.id, n.id])), trova = u => { while (capo.get(u) !== u) u = capo.get(u); return u; };
    for (const a of as) { const p = trova(a.da), q = trova(a.a); if (p !== q) capo.set(p < q ? q : p, p < q ? p : q); }
    const gruppi = new Map(); for (const n of [...N.values()].sort((a, b) => perId(a.id, b.id))) { const c = trova(n.id); if (!gruppi.has(c)) gruppi.set(c, []); gruppi.get(c).push(n); }
    const soli = [], blocchi = [];
    for (const ns of gruppi.values()) {
      if (ns.length === 1) { soli.push(ns[0]); continue; }
      const suoi = new Set(ns.map(n => n.id)), al = as.filter(a => suoi.has(a.da));
      let best = null;
      for (const lati of [false, true]) {                // due disposizioni degli strumenti: vince quella con meno curve e meno incroci
        const pos = gruppo(ns, al, lati), v = voto(ns.map(n => ({ ...n, ...pos.get(n.id) })), al);
        if (!best || v < best.v - 1) best = { v, pos };
      }
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const n of ns) { const p = best.pos.get(n.id); x1 = Math.min(x1, p.x - n.w / 2); x2 = Math.max(x2, p.x + n.w / 2); y1 = Math.min(y1, p.y - n.h / 2); y2 = Math.max(y2, p.y + n.h / 2); }
      blocchi.push({ ns, pos: best.pos, x1, y1, w: x2 - x1, h: y2 - y1 });
    }
    // i gruppi staccati uno sotto l'altro, i più grandi per primi; quelli piccoli si affiancano; i blocchi senza linee in fondo
    blocchi.sort((a, b) => b.ns.length - a.ns.length || perId(a.ns[0].id, b.ns[0].id));
    const largo = Math.max(560, ...blocchi.map(b => b.w)), file = [];
    for (const b of blocchi) { const f = file[file.length - 1]; if (f && f.w + 90 + b.w <= largo && b !== blocchi[1]) { f.l.push(b); f.w += 90 + b.w; f.h = Math.max(f.h, b.h); } else file.push({ l: [b], w: b.w, h: b.h }); }
    let y = 0; const cx = blocchi.length ? blocchi[0].x1 + blocchi[0].w / 2 : 0;
    file.forEach((f, i) => {
      let x = i ? cx - f.w / 2 : blocchi[0].x1;
      for (const b of f.l) { for (const n of b.ns) { const p = b.pos.get(n.id); fuori.set(n.id, { x: Math.round(p.x - b.x1 + x), y: Math.round(p.y - b.y1 + y) }); } x += b.w + 90; }
      y += f.h + 84;
    });
    const perFila = Math.max(1, Math.floor((largo + 40) / 212));
    for (let i = 0; i < soli.length; i += perFila) {
      const l = soli.slice(i, i + perFila), w = l.length * 212 - 40, h = Math.max(...l.map(n => n.h));
      l.forEach((n, k) => fuori.set(n.id, { x: Math.round(cx - w / 2 + 86 + k * 212), y: Math.round(y + h / 2) }));
      y += h + 40;
    }
    return fuori;
  }

  /* ================= che strada fa ogni linea ================= */
  const cassa = n => ({ l: n.x - n.w / 2, r: n.x + n.w / 2, t: n.y - n.h / 2, b: n.y + n.h / 2 });
  const corpo = n => n.tipo === 'strumento' ? { l: n.x - n.tw / 2, r: n.x + n.tw / 2, t: n.y + n.ty - n.th / 2, b: n.y + n.ty + n.th / 2 } : cassa(n);
  // Le quattro uscite di un blocco: asse della linea che esce, verso, dove tocca, e il tratto di lato dove può attaccarsi.
  function lati(n) {
    const R = cassa(n), C = corpo(n), a = n.tipo === 'strumento' ? 7 : 11, cx = n.x, cy = (C.t + C.b) / 2;
    return [
      { h: true, v: 1, tocca: C.r + STACCO, fuori: R.r + M, min: C.t + a, max: C.b - a, centro: cy },
      { h: true, v: -1, tocca: C.l - STACCO, fuori: R.l - M, min: C.t + a, max: C.b - a, centro: cy },
      { h: false, v: 1, tocca: R.b + STACCO, fuori: R.b + M, min: C.l + a, max: C.r - a, centro: cx },
      { h: false, v: -1, tocca: C.t - STACCO, fuori: R.t - M, min: C.l + a, max: C.r - a, centro: cx },
    ];
  }

  function strade(nodi, archi) {
    const N = new Map(nodi.map(n => [n.id, n])), R = nodi.map(n => ({ id: n.id, ...cassa(n) })), L = new Map(nodi.map(n => [n.id, lati(n)])), out = new Map();
    const unici = l => [...new Set(l.map(Math.round))].sort((a, b) => a - b);
    const xs = unici(nodi.flatMap(n => [n.x, n.x - n.w / 2 - M, n.x + n.w / 2 + M])), ys = unici(nodi.flatMap(n => { const c = corpo(n); return [(c.t + c.b) / 2, n.y - n.h / 2 - M, n.y + n.h / 2 + M]; }));
    const nx = xs.length, ny = ys.length, dove = (l, v) => l.indexOf(Math.round(v));
    const chiuso = new Uint8Array(nx * ny);
    for (const r of R) for (let i = 0; i < nx; i++) if (xs[i] > r.l - M + 1 && xs[i] < r.r + M - 1) for (let j = 0; j < ny; j++) if (ys[j] > r.t - M + 1 && ys[j] < r.b + M - 1) chiuso[i * ny + j] = 1;
    const usoH = new Uint8Array(nx * ny), usoV = new Uint8Array(nx * ny);     // tratti già presi: da (i,j) verso destra / verso il basso
    const costo = new Float64Array(nx * ny * 2), giro = new Int32Array(nx * ny * 2), padre = new Int32Array(nx * ny * 2); let ora = 0;

    const libero = (a, b, c, d, no) => !R.some(r => !no.includes(r.id) && r.l - 6 < c && r.r + 6 > a && r.t - 6 < d && r.b + 6 > b);
    const inFila = new Map(); for (const a of archi) { const A = N.get(a.da), B = N.get(a.a); if (a.tipo === 'istruzioni' && A && B && Math.abs(A.x - B.x) < 24 && A.y < B.y) inFila.set(B.id, A.id); }
    const quante = new Map(nodi.filter(n => n.tipo === 'strumento').map(n => [n.id, archi.filter(a => a.a === n.id).length]));
    function dritta(A, B, istr) {                        // se i due blocchi si guardano, una linea sola
      let best = null;
      for (const p of L.get(A.id)) for (const q of L.get(B.id)) {
        if (p.h !== q.h || p.v === q.v || (q.tocca - p.tocca) * p.v < 14 || (istr && !p.h && Math.abs(A.x - B.x) > 24)) continue;
        const lo = Math.max(p.min, q.min), hi = Math.min(p.max, q.max); if (hi < lo || (hi - lo < 10 && (quante.get(A.id) > 1 || quante.get(B.id) > 1) && !istr)) continue;   // troppo stretto per uno strumento usato da più agenti: non ci passerebbe nessun'altra linea
        const c = lim(A.tipo === 'strumento' ? p.centro : B.tipo === 'strumento' ? q.centro : (p.centro + q.centro) / 2, lo, hi), a = Math.min(p.tocca, q.tocca), b = Math.max(p.tocca, q.tocca);
        if (!(p.h ? libero(a, c, b, c, [A.id, B.id]) : libero(c, a, c, b, [A.id, B.id]))) continue;
        if (!best || b - a < best.n) best = { n: b - a, p, q, pt: p.h ? [[p.tocca, c], [q.tocca, c]] : [[c, p.tocca], [c, q.tocca]] };
      }
      return best;
    }
    function cerca(A, B, a, lato, miei) {                // lato e miei: per i rami di una freccia che si divide (da dove esce, e i tratti già suoi)
      ora++;
      const heap = [], su = (k, f) => { let i = heap.length; heap.push([f, k]); while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
      const giu = () => { const r = heap[0], u = heap.pop(); if (heap.length) { heap[0] = u; let i = 0; for (;;) { let m = i; const s = 2 * i + 1; if (s < heap.length && heap[s][0] < heap[m][0]) m = s; if (s + 1 < heap.length && heap[s + 1][0] < heap[m][0]) m = s + 1; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return r; };
      const pref = (n, l, altro) => {                   // istruzioni: da sotto a sopra; accessi: di fianco
        if (a.tipo === 'istruzioni') {                   // in giù: esce da sotto ed entra da sopra (di lato se sopra c'è già la freccia di un altro); in su: di lato
          const su = !l.h && l.v < 0, giu = !l.h && l.v > 0;
          if (B.y - A.y > (A.h + B.h) / 2 + 10) return n === A ? (giu ? 0 : l.h ? 130 : 200) : su ? (inFila.has(B.id) && inFila.get(B.id) !== A.id ? 60 : 0) : l.h ? (inFila.has(B.id) ? 14 : 160) : 200;
          if (A.y - B.y > (A.h + B.h) / 2 + 10) return l.h ? 8 : (n === A ? su : giu) ? 45 : 70;
          return l.h ? 0 : 40;
        }
        const sotto = Math.abs(altro.y - n.y) > (altro.h + n.h) / 2 + 20 && Math.abs(altro.x - n.x) < 280;
        return l.h ? 0 : n.tipo === 'strumento' ? (sotto ? 0 : 12) : sotto ? 4 : 34;
      };
      const porte = (n, altro) => {
        const l = [];
        for (const s of L.get(n.id)) {
          const fisso = s.h ? dove(xs, s.fuori) : dove(ys, s.fuori), lista = s.h ? ys : xs; if (fisso < 0) continue;
          if (lato && n === A && s !== lato) continue;
          const unica = lato && n === A ? lista.reduce((m, v) => (Math.abs(v - s.centro) < Math.abs(m - s.centro) ? v : m), Infinity) : null;
          for (let k = 0; k < lista.length; k++) if (lista[k] >= s.min && lista[k] <= s.max && (unica === null || lista[k] === unica)) { const v = s.h ? fisso * ny + k : k * ny + fisso; if (!chiuso[v]) l.push({ v, s, c: Math.abs(s.fuori - s.tocca) + Math.abs(lista[k] - s.centro) * (a.tipo === 'istruzioni' ? 4 : .7) + pref(n, s, altro) }); }
        }
        return l;
      };
      const arrivi = new Map(), par = new Map();
      for (const p of porte(B, A)) { const k = p.v * 2 + (p.s.h ? 0 : 1); if (!arrivi.has(k) || arrivi.get(k).c > p.c) arrivi.set(k, p); }
      const bx = B.x, by = B.y, stima = v => (miei ? .3 : 1) * (Math.max(0, Math.abs(xs[(v / ny) | 0] - bx) - B.w / 2 - M) + Math.max(0, Math.abs(ys[v % ny] - by) - B.h / 2 - M));
      const prova = (k, c, da) => { if (giro[k] === ora && costo[k] <= c) return; giro[k] = ora; costo[k] = c; padre[k] = da; su(k, c + stima(k >> 1)); };
      for (const p of porte(A, B)) { const k = p.v * 2 + (p.s.h ? 0 : 1); if (giro[k] !== ora || costo[k] > p.c) { par.set(k, p); prova(k, p.c, -1); } }
      let fine = null;
      while (heap.length) {
        const [f, k] = giu(); if (fine && f >= fine.c) break;
        const c = costo[k], v = k >> 1, d = k & 1, i = (v / ny) | 0, j = v % ny; if (f > c + stima(v) + 1e-6) continue;
        const inizio = padre[k] === -1 ? par.get(k) : null;
        const e = arrivi.get(k); if (e && (!fine || c + e.c < fine.c)) fine = { c: c + e.c, k, e };
        for (const [ii, jj, dd] of [[i + 1, j, 0], [i - 1, j, 0], [i, j + 1, 1], [i, j - 1, 1]]) {
          if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
          const w = ii * ny + jj; if (chiuso[w]) continue;
          if (inizio) { const s = inizio.s, verso = s.h ? (dd === 0 ? ii - i : 0) : (dd === 1 ? jj - j : 0); if (verso === -s.v) continue; }   // non si torna dentro il blocco
          const len = dd ? Math.abs(ys[jj] - ys[j]) : Math.abs(xs[ii] - xs[i]), t = dd ? i * ny + Math.min(j, jj) : Math.min(i, ii) * ny + j;
          const presi = dd ? usoV[t] : usoH[t], mio = miei && miei.has(t * 2 + dd), incrocia = dd ? (i && usoH[v - ny] && usoH[v] ? 1 : 0) : (j && usoV[v - 1] && usoV[v] ? 1 : 0);
          prova(w * 2 + dd, c + len * (mio ? .3 : 1 + Math.min(.5, presi * .12)) + (dd !== d ? 46 : 0) + incrocia * 16, k);
        }
      }
      if (!fine) return null;
      const via = []; let k = fine.k; for (;;) { via.push(k >> 1); if (padre[k] === -1) break; k = padre[k]; }
      via.reverse();
      const inizio = par.get(k), pt = via.map(v => [xs[(v / ny) | 0], ys[v % ny]]);
      const usa = segna => { for (let z = 1; z < via.length; z++) { const p = Math.min(via[z - 1], via[z]), o = Math.abs(via[z] - via[z - 1]) >= ny; segna(p, o); } };
      if (!lato) usa((p, o) => { if (o) usoH[p]++; else usoV[p]++; });
      pt.unshift(inizio.s.h ? [inizio.s.tocca, pt[0][1]] : [pt[0][0], inizio.s.tocca]);
      const u = pt[pt.length - 1]; pt.push(fine.e.s.h ? [fine.e.s.tocca, u[1]] : [u[0], fine.e.s.tocca]);
      return { p: inizio.s, q: fine.e.s, pt, usa, c: fine.c };
    }
    function ramifica(l) {                               // una freccia che arriva a più blocchi: esce da un punto solo, fa più strada possibile insieme e poi si divide
      let best = null;
      for (const lato of L.get(l[0].A.id)) {
        const miei = new Set(), rami = []; let c = 0;
        for (const o of l) { const t = cerca(o.A, o.B, o.a, lato, miei); if (!t) break; c += t.c; t.usa((p, o) => miei.add(p * 2 + (o ? 0 : 1))); rami.push(t); }
        if (rami.length === l.length && (!best || c < best.c)) best = { c, rami };
      }
      if (!best) return false;
      best.rami.forEach((t, i) => { t.usa((p, o) => { if (o) usoH[p]++; else usoV[p]++; }); t.pt = pulisci(t.pt); out.set(l[i].a.id, t); });
      return true;
    }

    const ordine = archi.filter(a => N.has(a.da) && N.has(a.a) && a.da !== a.a).map(a => { const A = N.get(a.da), B = N.get(a.a); return { a, A, B, d: Math.abs(A.x - B.x) + Math.abs(A.y - B.y) }; })
      .sort((x, y) => (x.a.tipo === 'istruzioni' ? 0 : 1) - (y.a.tipo === 'istruzioni' ? 0 : 1) || x.d - y.d || perId(x.a.id, y.a.id));
    const fasci = new Set();
    for (const o of ordine) {
      if (o.a.fascio) {
        if (fasci.has(o.a.fascio) && out.has(o.a.id)) continue;
        const l = ordine.filter(x => x.a.fascio === o.a.fascio); if (!fasci.has(o.a.fascio) && l.length > 1) { fasci.add(o.a.fascio); if (ramifica(l)) continue; }
      }
      const t = dritta(o.A, o.B, o.a.tipo === 'istruzioni') || cerca(o.A, o.B, o.a);
      if (t) { t.pt = pulisci(t.pt); out.set(o.a.id, t); continue; }
      const p = L.get(o.A.id)[o.B.x >= o.A.x ? 0 : 1], q = L.get(o.B.id)[o.B.y >= o.A.y ? 3 : 2];      // blocchi attaccati: un gomito e basta
      out.set(o.a.id, { p, q, pt: [[p.tocca, p.centro], [q.centro, p.centro], [q.centro, q.tocca]] });
    }
    return { out, R, N };
  }
  function pulisci(pt) {
    const r = [];
    for (const p of pt) {
      const n = r.length; if (n && Math.abs(r[n - 1][0] - p[0]) < .5 && Math.abs(r[n - 1][1] - p[1]) < .5) continue;
      if (n > 1 && ((Math.abs(r[n - 1][0] - p[0]) < .5 && Math.abs(r[n - 2][0] - p[0]) < .5) || (Math.abs(r[n - 1][1] - p[1]) < .5 && Math.abs(r[n - 2][1] - p[1]) < .5))) r[n - 1] = p; else r.push(p);
    }
    return r;
  }

  // Un voto a una disposizione: più basso è meglio (curve, incroci, strada).
  function voto(nodi, archi) {
    const { out } = strade(nodi, archi), seg = []; let v = 0;
    for (const [id, { pt }] of out) { v += (pt.length - 2) * 14; for (let i = 1; i < pt.length; i++) { const [a, b] = [pt[i - 1], pt[i]]; v += (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1])) * .05; seg.push({ id, h: Math.abs(a[1] - b[1]) < .5, a: [Math.min(a[0], b[0]), Math.min(a[1], b[1])], b: [Math.max(a[0], b[0]), Math.max(a[1], b[1])] }); } }
    for (const s of seg) if (s.h) for (const t of seg) if (!t.h && t.id !== s.id && t.a[0] > s.a[0] + 1 && t.a[0] < s.b[0] - 1 && s.a[1] > t.a[1] + 1 && s.a[1] < t.b[1] - 1) v += 22;
    return v;
  }

  function traccia(nodi, archi) {
    nodi = nodi.map(n => ({ ty: 0, tw: n.w, th: n.h, ...n }));
    const { out, R } = strade(nodi, archi), di = new Map(archi.map(a => [a.id, a])), ramo = a => (a.tipo !== 'istruzioni' ? null : a.fascio ? 'f ' + a.fascio : a.da + ' ' + (a.etichetta || '').trim()),   // si uniscono solo i rami della stessa freccia, o frecce che dicono la stessa cosa
      vie = [...out].map(([id, o]) => ({ id, ...o, ramo: ramo(di.get(id)) }));
    // ogni linea diventa una fila di tratti: asse, coordinata, e l'intervallo in cui si può spostare senza toccare niente
    for (const w of vie) w.seg = w.pt.slice(1).map((b, i) => { const a = w.pt[i], h = Math.abs(a[1] - b[1]) < .5; return { w, i, h, c: h ? a[1] : a[0] }; });
    const capoDi = (s, fin) => { const { w, i } = s, p = w.pt[i], q = w.pt[i + 1], k = s.h ? 0 : 1; return fin ? Math.max(p[k], q[k]) : Math.min(p[k], q[k]); };
    const vicino = (s, fin) => { const { w, i } = s, k = s.h ? 0 : 1, inAvanti = (w.pt[i + 1][k] > w.pt[i][k]) === fin; return { n: w.seg[inAvanti ? i + 1 : i - 1], verso: inAvanti ? 1 : -1 }; };
    // tra due tratti sulla stessa riga, chi sta prima: si guarda da che parte girano alla fine, così non si incrociano
    function chiPrima(a, b, fin, fondo) {
      const ea = capoDi(a, fin), eb = capoDi(b, fin), va = vicino(a, fin), vb = vicino(b, fin), k = a.h ? 1 : 0;
      const gira = (s, v) => { if (!v.n) return 0; const i = v.verso > 0 ? s.i + 1 : s.i, o = v.verso > 0 ? s.i + 2 : s.i - 1; return Math.sign(s.w.pt[o][k] - s.w.pt[i][k]); };
      const ga = gira(a, va), gb = gira(b, vb);
      if (Math.abs(ea - eb) > .5) { const primaA = fin ? ea < eb : ea > eb; return primaA ? ga : -gb; }
      if (ga !== gb) return Math.sign(ga - gb);
      if (!ga || !fondo) return 0;
      const avanti = ga > 0, r = chiPrima(va.n, vb.n, avanti, fondo - 1);
      return r * (fin ? 1 : -1) * (ga < 0 ? 1 : -1);
    }
    for (const h of [false, true, false, true]) {
      const seg = vie.flatMap(w => w.seg.filter(s => s.h === h));
      for (const s of seg) {
        const { w, i } = s, primo = i === 0, ultimo = i === w.seg.length - 1; s.a = capoDi(s, false); s.b = capoDi(s, true); s.ora = h ? w.pt[i][1] : w.pt[i][0];
        s.lo = -Infinity; s.hi = Infinity; s.porta = primo || ultimo;
        if (primo) { s.lo = Math.max(s.lo, w.p.min); s.hi = Math.min(s.hi, w.p.max); }
        if (ultimo) { s.lo = Math.max(s.lo, w.q.min); s.hi = Math.min(s.hi, w.q.max); }
        s.vuole = s.ora;
        if (!s.porta) {
          for (const r of R) {
            const [r1, r2, q1, q2] = h ? [r.l, r.r, r.t, r.b] : [r.t, r.b, r.l, r.r]; if (r1 - 4 > s.b || r2 + 4 < s.a) continue;
            if (q2 <= s.ora) s.lo = Math.max(s.lo, q2 + 9); else if (q1 >= s.ora) s.hi = Math.min(s.hi, q1 - 9);
          }
          if (s.hi - s.lo < 190) s.vuole = (s.lo + s.hi) / 2; else s.vuole = lim(s.ora, s.lo + 15, s.hi - 15);   // non attaccata ai blocchi: lì arrivano le punte delle altre frecce
        }
        if (s.lo > s.hi) s.lo = s.hi = (s.lo + s.hi) / 2;
        s.x = lim(s.vuole, s.lo, s.hi);
      }
      const tronco = new Map(seg.map(s => [s, s])), capo = s => { while (tronco.get(s) !== s) s = tronco.get(s); return s; };
      for (let i = 0; i < seg.length; i++) for (let j = i + 1; j < seg.length; j++) {
        const a = seg[i], b = seg[j]; if (a.w === b.w || !a.w.ramo || a.w.ramo !== b.w.ramo || Math.abs(a.c - b.c) > (a.i === 1 && b.i === 1 && !a.porta && !b.porta ? 120 : .5) || a.a > b.b + 1 || b.a > a.b + 1) continue;
        const p = capo(a), q = capo(b); if (p === q || Math.max(p.lo, q.lo) > Math.min(p.hi, q.hi)) continue;
        tronco.set(q, p); p.lo = Math.max(p.lo, q.lo); p.hi = Math.min(p.hi, q.hi); p.vuole = (p.vuole + q.vuole) / 2; p.x = lim(p.vuole, p.lo, p.hi);
      }
      const voti = new Map(), numero = new Map(seg.map((s, i) => [s, i])), porteQui = new Map(), porteDi = s => [s.i === 0 ? s.w.p : null, s.i === s.w.seg.length - 1 ? s.w.q : null].filter(Boolean);
      for (const s of seg) for (const l of porteDi(s)) { if (!porteQui.has(l)) porteQui.set(l, new Set()); porteQui.get(l).add(capo(s)); }
      for (let i = 0; i < seg.length; i++) for (let j = i + 1; j < seg.length; j++) {
        const a = seg[i], b = seg[j]; if (a.w === b.w || capo(a) === capo(b)) continue;
        const aria = a.porta || b.porta ? 6 : 40; if (a.a > b.b + aria || b.a > a.b + aria) continue;
        let d = Math.abs(a.c - b.c) > 1 ? Math.sign(a.c - b.c) : 0;
        if (!d) { const f = chiPrima(a, b, true, 6), g = chiPrima(a, b, false, 6); d = Math.sign(f + g) || f || g || perId(a.w.id, b.w.id) * .01; }
        const ea = di.get(a.w.id), eb = di.get(b.w.id), gemelle = ea.tipo === 'istruzioni' && eb.tipo === 'istruzioni' && ea.da === eb.a && ea.a === eb.da;
        let s = gemelle ? 22 : SEP;                      // andata e ritorno tra gli stessi due: più staccate, per toccarle e scriverci
for (const l of porteDi(a)) if (porteDi(b).includes(l)) s = Math.min(s, (l.max - l.min) / Math.max(1, porteQui.get(l).size - 1));   // quante ce ne stanno su quel lato del blocco
        // più linee unite in un tronco: chi sta prima lo decidono tutte insieme, se no si tirano da due parti
        const p = capo(a), q = capo(b), dritto = numero.get(p) < numero.get(q), k = dritto ? numero.get(p) + ' ' + numero.get(q) : numero.get(q) + ' ' + numero.get(p), v = voti.get(k) || { p: dritto ? p : q, q: dritto ? q : p, d: 0, s: 3 };
        v.d += dritto ? d : -d; v.s = Math.max(v.s, s); voti.set(k, v);
      }
      const coppie = [...voti.values()].map(v => (v.d > 0 ? [v.q, v.p, v.s] : [v.p, v.q, v.s])).map(([p, q, s]) => [p, q, Math.max(3, Math.min(s, q.hi - p.lo))]);
      for (let g = 0; g < 80; g++) {
        let mosso = false;
        for (const [a, b, s] of coppie) {
          const m = s - (b.x - a.x); if (m < .05) continue; mosso = true;
          let da = Math.min(m / 2, a.x - a.lo), db = Math.min(m / 2, b.hi - b.x);
          if (da < m / 2) db = Math.min(m - da, b.hi - b.x); else if (db < m / 2) da = Math.min(m - db, a.x - a.lo);
          a.x -= Math.max(0, da); b.x += Math.max(0, db);
        }
        if (!mosso) break;
      }
      const k = h ? 1 : 0; for (const s of seg) { const x = capo(s).x; s.w.pt[s.i][k] = x; s.w.pt[s.i + 1][k] = x; }
    }
    // le scritte: accanto al tratto dove non coprono niente; se la freccia è corta vanno a capo
    const tratti = vie.flatMap(w => w.pt.slice(1).map((b, i) => { const a = w.pt[i]; return { id: w.id, i: i + 1, l: Math.min(a[0], b[0]), r: Math.max(a[0], b[0]), t: Math.min(a[1], b[1]), b: Math.max(a[1], b[1]) }; }));
    const messe = [], ris = new Map(), A = di, tocca = (p, q, m) => Math.max(0, Math.min(p.r, q.r + m) - Math.max(p.l, q.l - m)) * Math.max(0, Math.min(p.b, q.b + m) - Math.max(p.t, q.t - m));
    for (const w of vie) {
      const testo = A.get(w.id).tipo === 'istruzioni' && (!A.get(w.id).fascio || A.get(w.id).fascio === w.id) ? (A.get(w.id).etichetta || '').trim() : ''; let e = null;
      if (testo) {
        let best = null; const rami = A.get(w.id).fascio ? vie.filter(v => A.get(v.id).fascio === A.get(w.id).fascio) : [w];
        const passa = (v, x, y) => v.pt.some((q, n) => { const p = v.pt[n - 1]; return p && x > Math.min(p[0], q[0]) - 1 && x < Math.max(p[0], q[0]) + 1 && y > Math.min(p[1], q[1]) - 1 && y < Math.max(p[1], q[1]) + 1; });
        const cerca = stacchi => {
          for (const w of rami) for (let i = 1; i < w.pt.length; i++) {
            const a = w.pt[i - 1], b = w.pt[i], o = Math.abs(a[1] - b[1]) < .5, len = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]), forme = new Map();
            for (const m of o ? [Math.min(len - 10, 260), 170, 130, 100, 76] : [170, 130, 100, 76]) if (m >= 50) { const f = aCapo(testo, m), k = f.righe.join('\n'); if (!forme.has(k)) forme.set(k, f); }
            for (const f of forme.values()) for (const t of [.5, .35, .65, .2, .8]) for (const s of [1, -1]) for (const d of stacchi) {
              const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t;
              const r = o ? { l: x - f.w / 2, r: x + f.w / 2, t: s > 0 ? y - 4 - d - f.h : y + 4 + d, b: s > 0 ? y - 4 - d : y + 4 + d + f.h } : { l: s > 0 ? x + 7 + d : x - 7 - d - f.w, r: s > 0 ? x + 7 + d + f.w : x - 7 - d, t: y - f.h / 2, b: y + f.h / 2 };
              let c = Math.abs(t - .5) * 8 + (s > 0 ? 0 : 3) + (o ? 0 : 2) + (len < 16 ? 30 : 0) - Math.min(8, len / 40) - (i === w.pt.length - 1 ? 2 : 0) + (f.righe.length - 1) * 2.5 + d * .6;
              if (rami.length > 1 && !rami.every(v => passa(v, x, y))) c += 16;   // meglio sul pezzo in comune: la scritta vale per tutti i rami
              c += o ? (f.w + 8 > len ? 24 + (f.w + 8 - len) * .3 : 0) : Math.max(0, f.h - len) * .4;
              for (const q of R) { const z = tocca(r, q, 2); if (z) c += 60 + z * .8; }
              for (const q of messe) { const z = tocca(r, q, 3); if (z) c += 40 + z * .8; }
              for (const q of tratti) if (q.id !== w.id || q.i !== i) c += tocca(r, q, 2) * .35;
              if (!best || c < best.c - 1e-6) best = { c, r, x: o ? x : s > 0 ? r.l : r.r, ancora: o ? 'middle' : s > 0 ? 'start' : 'end', righe: f.righe };
            }
          }
        };
        cerca([0]); if (best.c > 50) cerca([14, 28, 44, 62, 84]);   // troppo stretto lì accanto: un po' più in là
        messe.push(best.r); e = { x: best.x, y: best.r.t + 10.5, ancora: best.ancora, righe: best.righe, r: best.r };
      }
      ris.set(w.id, { punti: pulisci(w.pt), etichetta: e });
    }
    return ris;
  }

  const api = { disponi, traccia, RIGA };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else window.Ordine = api;
})();
