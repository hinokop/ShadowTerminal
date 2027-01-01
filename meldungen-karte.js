'use strict';
/* Meldungen auf der Karte (docs/meldungen.md, M3): eigene, abschaltbare Ebene der V2-Karte aus dem lokalen Bestand. Meldungen sind weder Pins noch
   Zonen: nicht im Profil, ohne Dossierbezug, nicht im Export. Der Ort stammt aus der Quelle; einzige Ausnahme ist die
   Ortsmitte einer Blaulichtmeldung auf ausdrücklichen Klick (zeigenOrt). Kein Abruf durch die Karte. */
const MELDUNGEN_KARTE = (function () {
  const MAX = 300, STUFE = { gering: 1, mittel: 2, hoch: 3, extrem: 4 }, ALT = 86400000, NATUR = 3 * 86400000;
  const LEER = { type: 'FeatureCollection', features: [] };
  const THEMEN = [['warnung', 'Amtliche Warnungen (Deutschland)'], ['natur', 'Erdbeben und Katastrophen (weltweit)']];
  const FRISCH = 1800000;   /* Warnquellen werden alle 5 Minuten abgerufen; nach 30 Minuten ohne vollständige Bestätigung gilt ihr Stand als alt */
  let fc = LEER, kennung = '', liste = [], nach = new Map(), gesamt = 0, ohneFlaeche = 0, quellen = [], lesbar = true, dargestellt = true, geladen = 0, nr = 0, rechte = null, generation, wahl = [], ziel = null, gast = null;
  function moeglich() { return typeof KARTE_V2_DEV !== 'undefined' && KARTE_V2_DEV.aktiviert; }
  function an(thema) { return MELDUNGEN.freigegeben() && MELDUNGEN.karte(thema); }
  function offen() { return !!STATE && STATE.ui.modul === 'karte' && !document.body.classList.contains('locked') && !!$('k-v2-map'); }
  function darstellbar(m) { return m.geo.type !== 'Point' || Math.abs(m.geo.coordinates[1]) <= 85.05; }
  function gilt(m, t) { return m.thema !== 'warnung' || (!m.beendet && (!m.bis || m.bis > t)); }
  /* Gewählte Warnquellen mit ihrem Zustand; gestoert: Fehler, unvollständige Liste, nicht erreichbar, nie oder lange nicht vollständig bestätigt */
  function zustaende(stand, t) {
    return MELDUNGEN.QUELLEN.filter(function (q) { return q.thema === 'warnung' && MELDUNGEN.gewaehlt(q.id); }).map(function (q) {
      const x = stand.find(function (y) { return y.id === q.id; }) || {}, da = MELDUNGEN.erreichbar(q.id);
      return { id: q.id, name: q.name, erfolg: x.erfolg || 0, gestoert: !da || !!x.fehler || !x.erfolg || t - x.erfolg > FRISCH };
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
  /* Fassung eines Eintrags einschließlich nachgeholter Fläche und Texte (geoVersion, geoFolge) */
  function stand(m) { return [m.k, m.abruf, m.version, m.geoVersion, m.geoFolge, m.gebiet].join('|'); }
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
      if (g && !(await MELDUNGEN.hole(g.k.slice(4))) && gast === g) gast = null;   /* Frist abgelaufen oder ersetzt */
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
  /* entfernt den Punkt an der Ortsmitte */
  function loslassen() { if (!gast) return; gast = null; setzen(liste, Date.now()); if (offen()) KARTE_V2_DEV.sync(); }
  function schliessen() { if (gast && wahl.includes(gast.k)) loslassen(); wahl = []; anzeigen(); const c = document.querySelector('#k-v2-map canvas'); if (c) c.focus({ preventScroll: true }); }
  function anzeigen() {
    const box = $('k-v2-meldung'), st = $('k-v2-meldungen-stand');
    if (st && st.textContent !== standText()) st.textContent = standText();
    if (st) st.classList.toggle('warn', standWarnt());
    THEMEN.forEach(function (t) { const c = $('k-v2-meldungen-' + t[0]); if (c) { c.checked = an(t[0]); c.disabled = !MELDUNGEN.freigegeben(); } });
    if (!box) return;
    if (ziel && nach.has(ziel)) { wahl = [ziel]; ziel = null; }
    wahl = wahl.filter(function (x) { return nach.has(x) && (nach.get(x).ortsmitte || an(nach.get(x).thema)); });
    if (!wahl.length || VIEW.karte.auswahl || werkzeug()) { wahl = []; box.hidden = true; box.replaceChildren(); delete box.dataset.stand; return; }
    const alt = function (m) { return m.thema === 'warnung' && gestoert(m.quelle); }, s = wahl.map(function (x) { return stand(nach.get(x)) + '|' + alt(nach.get(x)); }).join('\n');
    if (box.dataset.stand === s) return;
    box.dataset.stand = s;
    box.replaceChildren(h('div', { class: 'k-pop-kopf', style: 'cursor:default' }, h('strong', null, wahl.length === 1 ? 'Meldung' : wahl.length + ' Meldungen an dieser Stelle'), h('button', { type: 'button', class: 'link k-pop-x', id: 'k-v2-meldung-zu', 'aria-label': 'Schließen', onclick: schliessen }, '×')),
      h('div', { class: 'k-pop-body' }, wahl.map(function (x) {
        const m = nach.get(x);
        return h('div', { class: 'mld-karte' }, h('p', null, h('b', null, m.titel)),
          h('p', { class: 'dim' }, m.schwere ? h('span', { class: 'label ' + MLD_STUFE[m.schwere] }, m.schwere) : null, ' ' + mldName(m.quelle) + ' · ' + mldKurz(m.zeit) + (m.bis ? ' bis ' + mldKurz(m.bis) : '')),
          m.ortsmitte ? h('p', null, 'Ortsmitte ' + m.ortsmitte + '. Ort laut Meldung, nicht der Einsatzort.') : null, m.gebiet ? h('p', { class: 'dim' }, m.gebiet) : null, alt(m) ? h('p', { class: 'warn' }, 'Quelle ohne aktuellen Stand. Die Warnung kann geändert oder aufgehoben sein.') : null, h('button', { type: 'button', onclick: function () { mldOeffnen(m.ortsmitte ? Object.assign({}, m, { k: m.k.slice(4) }) : m); } }, 'In der Ablage öffnen'), ' ', h('button', { type: 'button', class: 'mld-als-pin', onclick: function () { void mldAlsPin(m.ortsmitte ? m.k.slice(4) : m.k); } }, 'Als Pin übernehmen'));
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
  /* Ein Punkt sicher innerhalb der Fläche: auf halber Höhe des größten Teils die Mitte des breitesten Abschnitts, Löcher ausgenommen */
  function innenpunkt(geo) {
    if (geo.type === 'Point') return [geo.coordinates[1], geo.coordinates[0]];
    let best = null;
    (geo.type === 'Polygon' ? [geo.coordinates] : geo.coordinates).forEach(function (p) {
      const y = p[0].map(function (c) { return c[1]; }), lat = (Math.min.apply(null, y) + Math.max.apply(null, y)) / 2, x = [];
      p.forEach(function (ring) { for (let i = 1; i < ring.length; i++) { const a = ring[i - 1], b = ring[i]; if ((a[1] > lat) !== (b[1] > lat)) x.push(a[0] + (lat - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } });
      x.sort(function (a, b) { return a - b; });
      for (let i = 1; i < x.length; i += 2) if (!best || x[i] - x[i - 1] > best.b) best = { b: x[i] - x[i - 1], ll: [lat, (x[i] + x[i - 1]) / 2] };
    });
    return best && best.ll;
  }
  function zeigen(m) {
    if (!MELDUNGEN.karte(m.thema)) MELDUNGEN.karteSetzen(m.thema, true);
    return hin(m.k, kamera(m.geo));
  }
  /* Blaulichtmeldung auf ausdrücklichen Klick an der Ortsmitte ihrer Ortsmarke zeigen: ein einzelner Punkt, bis das Fenster geschlossen, eine
     andere Meldung gezeigt oder die Meldung entfällt. Nichts davon wird gespeichert. */
  function zeigenOrt(m, ort) {
    pruefen();
    gast = Object.assign({}, m, { k: 'ort|' + m.k, geo: { type: 'Point', coordinates: [ort.ll[1], ort.ll[0]] }, ortsmitte: ort.name + (ort.zusatz ? ' (' + ort.zusatz + ')' : ''), schwere: null });
    setzen(liste, Date.now());
    return hin(gast.k, { lat: ort.ll[0], lon: ort.ll[1], zoom: ORTE.zoom(ort) });
  }
  function hin(k, z) {
    const los = function () {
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
  return { MAX: MAX, daten: daten, laden: laden, darstellung: darstellung, standText: standText, moeglich: moeglich, waehlen: waehlen, anzeigen: anzeigen, schalter: schalter, zeigen: zeigen, zeigenOrt: zeigenOrt, innenpunkt: innenpunkt, loslassen: loslassen, kamera: kamera, _stand: function () { return { fc: fc, gesamt: gesamt, wahl: wahl }; } };
})();
