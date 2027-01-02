'use strict';
/* Meldungen auf der Karte (docs/meldungen.md, M3): eigene, abschaltbare Ebene der V2-Karte aus dem lokalen Bestand. Meldungen sind weder Pins noch
   Zonen: nicht im Profil, ohne Dossierbezug, nicht im Export. Der Ort stammt aus der Quelle; einzige Ausnahme ist die
   Ortsmitte einer Blaulichtmeldung auf ausdrücklichen Klick (zeigenOrt). Kein Abruf durch die Karte. */
const MELDUNGEN_KARTE = (function () {
  const MAX = 300, STUFE = { gering: 1, mittel: 2, hoch: 3, extrem: 4 }, ALT = 86400000, NATUR = 3 * 86400000;
  const LEER = { type: 'FeatureCollection', features: [] };
  const THEMEN = [['warnung', 'Amtliche Warnungen (Deutschland)'], ['natur', 'Erdbeben und Katastrophen (weltweit)']];
  let fc = LEER, kennung = '', liste = [], nach = new Map(), gesamt = 0, ohneFlaeche = 0, quellen = [], lesbar = true, dargestellt = true, geladen = 0, nr = 0, rechte = null, generation, wahl = [], ziel = null, gast = null;
  function moeglich() { return typeof KARTE_V2_DEV !== 'undefined' && KARTE_V2_DEV.aktiviert; }
  function an(thema) { return MELDUNGEN.freigegeben() && MELDUNGEN.karte(thema); }
  function offen() { return !!STATE && STATE.ui.modul === 'karte' && !document.body.classList.contains('locked') && !!$('k-v2-map'); }
  function darstellbar(m) { return m.geo.type !== 'Point' || Math.abs(m.geo.coordinates[1]) <= 85.05; }
  function gilt(m, t) { return m.thema !== 'warnung' || (!m.beendet && (!m.bis || m.bis > t)); }
  /* Gewählte Warnquellen mit ihrem Zustand (MELDUNGEN.gestoert) */
  function zustaende(stand, t) {
    return MELDUNGEN.QUELLEN.filter(function (q) { return q.thema === 'warnung' && MELDUNGEN.gewaehlt(q.id); }).map(function (q) {
      const x = stand.find(function (y) { return y.id === q.id; }) || {};
      return { id: q.id, name: q.name, erfolg: x.erfolg || 0, gestoert: MELDUNGEN.gestoert(q.id, stand, t) };
    });
  }
  function gestoert(id) { const q = quellen.find(function (x) { return x.id === id; }); return !!q && q.gestoert; }
  /* Darstellung aus der Liste bilden. Dasselbe Objekt bleibt, solange sich nichts ändert: Der Renderer erkennt daran unveränderte Daten. */
  function setzen(l, t) {
    liste = l;
    if (gast) l = l.concat(gast);
    nach = new Map(l.map(function (m) { return [m.k, m]; }));
    const blass = function (m) { return m.ortsmitte ? false : m.thema === 'natur' ? t - m.zeit > ALT : gestoert(m.quelle); };
    const neu = l.map(function (m) { return stand(m) + '|' + blass(m); }).join('\n');
    if (neu === kennung) return;
    kennung = neu;
    fc = l.length ? { type: 'FeatureCollection', features: l.slice().reverse().sort(function (a, b) { return !!a.ortsmitte - !!b.ortsmitte; }).map(function (m) { return { type: 'Feature', properties: { k: m.k, s: STUFE[m.schwere] || 0, alt: blass(m) }, geometry: m.geo }; }) } : LEER;
  }
  const stand = MELDUNGEN.fassung;
  /* Sofort und ohne Lesen: Entzug und Leeren räumen alles, Abwahl, Schalter und Ablauf das Betroffene. Ein begonnenes Lesen zählt danach nicht mehr. */
  function pruefen() {
    const t = Date.now(), r = MELDUNGEN.rechte(), neu = r !== rechte;
    if (!neu && liste.every(function (m) { return gilt(m, t); })) return;
    if (neu) { rechte = r; nr++; geladen = 0; }
    const weg = generation !== MELDUNGEN.generation();
    generation = MELDUNGEN.generation();
    if (gast && (weg || !MELDUNGEN.freigegeben() || !MELDUNGEN.gewaehlt(gast.quelle))) gast = null;
    setzen(weg ? [] : liste.filter(function (m) { return an(m.thema) && MELDUNGEN.gewaehlt(m.quelle) && gilt(m, t); }), t);
  }
  async function laden() {
    pruefen();
    const n = ++nr, t = Date.now(), r = rechte;
    geladen = t;
    let l = [], s = [], gut = true;
    try {
      const teile = [];
      /* ganzer Bestand, damit die Kürzung nach Stufe nie eine ältere schwere Warnung übersieht; ohne Fläche wird gezählt */
      if (an('warnung')) teile.push(MELDUNGEN.liste({ thema: 'warnung', aktiv: true, gewaehlt: true, max: Infinity }));
      if (an('natur')) teile.push(MELDUNGEN.liste({ thema: 'natur', seit: t - NATUR, gewaehlt: true, ort: true, max: Infinity }));
      if (teile.length) { l = [].concat.apply([], await Promise.all(teile)); s = await MELDUNGEN.stand(); }
      const g = gast;
      if (g) { const a = await MELDUNGEN.hole(g.k.slice(4)); if (gast === g && (!a || MELDUNGEN.fassung(a) !== g.fassung)) gast = null; }   /* entfallen oder neue Fassung: nie alte Lage unter neuem Text */
    } catch (e) { l = []; gut = false; }
    if (n !== nr) return;
    if (MELDUNGEN.rechte() !== r) return laden();
    lesbar = gut; quellen = an('warnung') && gut ? zustaende(s, t) : [];
    ohneFlaeche = l.filter(function (m) { return !m.geo; }).length;
    l = l.filter(function (m) { return m.geo && darstellbar(m); }).sort(function (a, b) { return (a.thema === 'natur') - (b.thema === 'natur') || (STUFE[b.schwere] || 0) - (STUFE[a.schwere] || 0) || b.zeit - a.zeit; });
    gesamt = l.length;
    setzen(l.slice(0, MAX), t);
    if (offen()) KARTE_V2_DEV.sync();
  }
  function daten() {
    pruefen();
    if (Date.now() - geladen > 60000) void laden();
    return fc;
  }
  /* Rückmeldung des Renderers: false, wenn er die Ebene nicht darstellen konnte */
  function darstellung(gut) { if (dargestellt === gut) return; dargestellt = gut; if (offen()) anzeigen(); }
  function werkzeug() { const K = VIEW.karte; return !!(K.pick || K.pinSetzen || K.zoneSetzen || K.zugriffSetzen || K.messen || K.formEditor || karteMessungAktiv()); }
  /* Treffer unter dem Klick; leere Auswahl schließt das Fenster */
  function waehlen(k) { wahl = werkzeug() ? [] : k.filter(function (x) { return nach.has(x); }); }
  function schliessen() { wahl = []; anzeigen(); const c = document.querySelector('#k-v2-map canvas'); if (c) c.focus({ preventScroll: true }); }
  function anzeigen() {
    const box = $('k-v2-meldung'), st = $('k-v2-meldungen-stand');
    if (st && st.textContent !== standText()) st.textContent = standText();
    if (st) st.classList.toggle('warn', standWarnt());
    THEMEN.forEach(function (t) { const c = $('k-v2-meldungen-' + t[0]); if (c) { c.checked = an(t[0]); c.disabled = !MELDUNGEN.freigegeben(); } });
    if (!box) return;
    if (ziel && nach.has(ziel)) { wahl = [ziel]; ziel = null; }
    wahl = wahl.filter(function (x) { return nach.has(x) && (nach.get(x).ortsmitte || an(nach.get(x).thema)); });
    if (VIEW.karte.auswahl || werkzeug()) wahl = [];
    /* Der Punkt an der Ortsmitte gehört zu seinem Fenster: Schließen, leerer Klick, eigenes Objekt, Werkzeug oder andere Meldung entfernen beide */
    if (gast && !wahl.includes(gast.k)) { gast = null; setzen(liste, Date.now()); if (offen()) KARTE_V2_DEV.sync(); return anzeigen(); }
    if (!wahl.length) { box.hidden = true; box.replaceChildren(); delete box.dataset.stand; return; }
    const alt = function (m) { return m.thema === 'warnung' && gestoert(m.quelle); }, s = wahl.map(function (x) { return stand(nach.get(x)) + '|' + alt(nach.get(x)); }).join('\n');
    if (box.dataset.stand === s) return;
    box.dataset.stand = s;
    box.replaceChildren(h('div', { class: 'k-pop-kopf', style: 'cursor:default' }, h('strong', null, wahl.length === 1 ? 'Meldung' : wahl.length + ' Meldungen an dieser Stelle'), h('button', { type: 'button', class: 'link k-pop-x', id: 'k-v2-meldung-zu', 'aria-label': 'Schließen', onclick: schliessen }, '×')),
      h('div', { class: 'k-pop-body' }, wahl.map(function (x) {
        const m = nach.get(x);
        return h('div', { class: 'mld-karte' }, h('p', null, h('b', null, m.titel)),
          h('p', { class: 'dim' }, m.schwere ? h('span', { class: 'label ' + MLD_STUFE[m.schwere] }, m.schwere) : null, ' ' + mldName(m.quelle) + ' · ' + mldKurz(m.zeit) + (m.bis ? ' bis ' + mldKurz(m.bis) : '')),
          m.ortsmitte ? h('p', null, 'Ortsmitte ' + m.ortsmitte + '. Ort laut Meldung, nicht der Einsatzort. ', h('small', { class: 'dim' }, ORTE.VERMERK)) : null, m.gebiet ? h('p', { class: 'dim' }, m.gebiet) : null, alt(m) ? h('p', { class: 'warn' }, 'Quelle ohne aktuellen Stand. Die Warnung kann geändert oder aufgehoben sein.') : null, h('button', { type: 'button', onclick: function () { mldOeffnen(m.vorlage || m); } }, 'In der Ablage öffnen'), ' ', h('button', { type: 'button', class: 'mld-als-pin', onclick: function () { void mldAlsPin(m.vorlage || m); } }, 'Als Pin übernehmen'));
      })));
    box.hidden = false; box.scrollTop = 0;
  }
  function standText() {
    if (!MELDUNGEN.freigegeben()) return 'Abruf ist ausgeschaltet (Profil, Reiter „Meldungen“).';
    if (!an('warnung') && !an('natur')) return '';
    const z = [];
    if (!lesbar) z.push('Der Zwischenspeicher ist nicht lesbar; es werden keine Meldungen dargestellt.');
    if (!dargestellt) z.push((an('warnung') ? 'Warnkartenebene' : 'Meldungsebene') + ' nicht darstellbar; die Meldungen stehen in der Ablage.');
    const aus = quellen.filter(function (q) { return q.gestoert; }), alle = quellen.map(function (q) { return q.erfolg; });
    if (aus.length) {
      z.push('Warnungen ohne aktuellen Stand: ' + aus.slice(0, 3).map(function (q) { return q.name + (q.erfolg ? ' (zuletzt vollständig ' + mldKurz(q.erfolg) + ')' : ' (noch nie vollständig)'); }).join(', ') + (aus.length > 3 ? ' und weitere' : '') + '. Dargestelltes kann geändert oder aufgehoben sein, Neues kann fehlen.');
    } else if (alle.length) z.push('Warnungen zuletzt vollständig bestätigt: ' + mldKurz(Math.min.apply(null, alle)) + '.');   /* die älteste Bestätigung, nicht die neueste */
    else if (an('warnung') && lesbar && geladen) z.push('Keine Warnquelle ausgewählt.');
    if (gesamt > MAX) z.push(MAX + ' von ' + gesamt + ' Meldungen dargestellt, höchste Stufe zuerst.');
    if (ohneFlaeche) z.push('Geltende Warnungen ohne Fläche: ' + ohneFlaeche + ', siehe Ablage.');
    return z.join(' ');
  }
  function standWarnt() { return MELDUNGEN.freigegeben() && (!lesbar || !dargestellt || quellen.some(function (q) { return q.gestoert; })) && (an('warnung') || an('natur')); }
  function schalter() {
    return h('div', { role: 'group', 'aria-label': 'Meldungen', style: 'margin:6px 0;' }, THEMEN.map(function (t) {
      return h('label', { style: 'display:flex;gap:8px;align-items:center;min-height:24px;' }, h('input', { type: 'checkbox', id: 'k-v2-meldungen-' + t[0], checked: an(t[0]), disabled: !MELDUNGEN.freigegeben(), onchange: function (ev) { MELDUNGEN.karteSetzen(t[0], ev.target.checked); } }), h('span', null, t[1]));
    }), h('small', { style: 'display:block' }, 'Farbe nach Angabe der Quelle: rot extrem, gelb hoch, blau mittel, grau gering oder ohne Stufe. Blasse Punkte sind älter als 24 Stunden, blasse Flächen stammen von einer Quelle ohne aktuellen Stand.'), h('small', { id: 'k-v2-meldungen-stand', class: standWarnt() ? 'warn' : null, style: 'display:block' }, standText()));
  }
  /* Rahmen einer Fläche oder Umgebung eines Punkts als Kameraziel */
  function kamera(geo) {
    if (geo.type === 'Point') return { lat: geo.coordinates[1], lon: geo.coordinates[0], zoom: 6.5 };
    let w = 180, o = -180, s = 90, n = -90;
    geo.coordinates.forEach(function (p) { p[0].forEach(function (c) { w = Math.min(w, c[0]); o = Math.max(o, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); }); });
    return { lat: (s + n) / 2, lon: (w + o) / 2, zoom: Math.max(4, Math.min(13, Math.log2(360 / Math.max(o - w, (n - s) * 2.4, 0.01)) + 0.8)) };
  }
  /* Liegt ll in dieser Teilfläche: nach beiden gängigen Regeln innerhalb des Außenrings, in keinem Loch und auf keinem Rand */
  function inFlaeche(ll, ringe) {
    const y = ll[0], x = ll[1];
    return ringe.every(function (ring, nr) {
      let gerade = true, windung = 0, rand = false;
      for (let i = 1; i < ring.length; i++) {
        const a = ring[i - 1], b = ring[i], kreuz = (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1]), lang = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (lang > 0 && Math.abs(kreuz) / lang < 1e-9 && x >= Math.min(a[0], b[0]) - 1e-9 && x <= Math.max(a[0], b[0]) + 1e-9 && y >= Math.min(a[1], b[1]) - 1e-9 && y <= Math.max(a[1], b[1]) + 1e-9) rand = true;
        if ((a[1] > y) !== (b[1] > y) && x < a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])) gerade = !gerade;
        if (a[1] <= y ? b[1] > y && kreuz > 0 : b[1] <= y && kreuz < 0) windung += a[1] <= y ? 1 : -1;
      }
      return !rand && (nr ? gerade && !windung : !gerade && !!windung);
    });
  }
  /* Ein Punkt der Fläche für einen Pin: Mitte des breitesten Abschnitts auf halber Höhe, sonst auf anderen Höhen. Entscheidend ist die Prüfung
     des fertig gerundeten Punkts gegen die Originalfläche (inFlaeche); besteht keiner, gibt es keinen. */
  function innenpunkt(geo) {
    const rund = function (v) { return Math.round(v * 1e6) / 1e6; };
    if (geo.type === 'Point') return [rund(geo.coordinates[1]), rund(geo.coordinates[0])];
    const wahlen = [];
    (geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates).forEach(function (p) {
      const y = p[0].map(function (c) { return c[1]; }), s = Math.min.apply(null, y), n = Math.max.apply(null, y);
      [.5, .25, .75, .125, .375, .625, .875].forEach(function (f, stufe) {
        const lat = s + (n - s) * f, x = [];
        p.forEach(function (ring) { for (let i = 1; i < ring.length; i++) { const a = ring[i - 1], b = ring[i]; if ((a[1] > lat) !== (b[1] > lat)) x.push(a[0] + (lat - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } });
        x.sort(function (a, b) { return a - b; });
        for (let i = 1; i < x.length; i++) if (x[i] > x[i - 1]) wahlen.push({ stufe: stufe, b: x[i] - x[i - 1], ll: [rund(lat), rund((x[i] + x[i - 1]) / 2)], p: p });
      });
    });
    wahlen.sort(function (a, b) { return a.stufe - b.stufe || b.b - a.b; });
    const w = wahlen.find(function (x) { return inFlaeche(x.ll, x.p); });
    return w ? w.ll : null;
  }
  function zeigen(m) {
    if (!MELDUNGEN.karte(m.thema)) MELDUNGEN.karteSetzen(m.thema, true);
    return hin(m.k, kamera(m.geo));
  }
  /* Blaulichtmeldung auf ausdrücklichen Klick an der Ortsmitte ihrer Ortsmarke zeigen: ein einzelner Punkt, der mit
     seinem Fenster verschwindet, mit der Meldung entfällt und nirgends gespeichert wird. Gezeigt wird nur die angeklickte, noch vorhandene Fassung. */
  async function zeigenOrt(m, ort) {
    const a = await mldAktuell(m);
    if (!a) return false;
    const r = MELDUNGEN.rechte(), neu = Object.assign({}, m, { k: 'ort|' + m.k, geo: { type: 'Point', coordinates: [ort.ll[1], ort.ll[0]] }, ortsmitte: ort.name + (ort.zusatz ? ' (' + ort.zusatz + ')' : ''), schwere: null, fassung: MELDUNGEN.fassung(a), vorlage: m });
    return hin(neu.k, { lat: ort.ll[0], lon: ort.ll[1], zoom: ORTE.zoom(ort) }, function () {
      if (MELDUNGEN.rechte() !== r) return false;   /* Entzug, Abwahl oder Leeren während des Modulwechsels */
      pruefen(); gast = neu; setzen(liste, Date.now()); return true;
    });
  }
  function hin(k, z, vorher) {
    const los = function () {
      if (vorher && !vorher()) return false;
      ziel = k; geladen = 0;   /* erst hier: Der Modulwechsel zeichnet die Karte noch mit der bisherigen Auswahl, und die geht vor */
      Object.assign(VIEW.karte, { reiter: 'karte', pick: null, init: true, lat: z.lat, lon: z.lon, zoom: z.zoom, auswahl: null, popupVersatz: null });
      karteBezugSetzen(null);   /* die Lage-Box zeigt die Kartenmitte, nicht das zuvor gewählte Objekt */
      renderModule(); return true;
    };
    if (PROFIL.v === 3) return v3ModulDanach('karte', function () { return true; }, los);
    dispatch({ type: 'NAVIGATION', modul: 'karte' }); los();
  }
  document.addEventListener('meldungen', function () { pruefen(); geladen = 0; if (offen()) { KARTE_V2_DEV.sync(); void laden(); } });
  setInterval(function () { if (!offen() || document.visibilityState !== 'visible') return; const alt = fc; pruefen(); if (fc !== alt) KARTE_V2_DEV.sync(); if (Date.now() - geladen > 60000) void laden(); }, 15000);   /* abgelaufene Warnungen verschwinden */
  return { MAX: MAX, daten: daten, laden: laden, darstellung: darstellung, standText: standText, moeglich: moeglich, waehlen: waehlen, anzeigen: anzeigen, schalter: schalter, zeigen: zeigen, zeigenOrt: zeigenOrt, innenpunkt: innenpunkt, kamera: kamera, _stand: function () { return { fc: fc, gesamt: gesamt, wahl: wahl }; } };
})();
