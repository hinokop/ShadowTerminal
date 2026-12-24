'use strict';
/* Meldungen auf der Karte (docs/meldungen.md, M3): eigene, abschaltbare Ebene der V2-Karte aus dem lokalen Bestand. Meldungen sind weder Pins noch
   Zonen: nicht im Profil, ohne Dossierbezug, nicht im Export. Der Ort stammt ausschließlich aus der Quelle. Kein Abruf durch die Karte. */
const MELDUNGEN_KARTE = (function () {
  const MAX = 300, STUFE = { gering: 1, mittel: 2, hoch: 3, extrem: 4 }, ALT = 86400000, NATUR = 3 * 86400000;
  const LEER = { type: 'FeatureCollection', features: [] };
  const THEMEN = [['warnung', 'Amtliche Warnungen (Deutschland)'], ['natur', 'Erdbeben und Katastrophen (weltweit)']];
  let fc = LEER, kennung = '', nach = new Map(), gesamt = 0, stand = null, geladen = 0, nr = 0, wahl = [], ziel = null;
  function moeglich() { return typeof KARTE_V2_DEV !== 'undefined' && KARTE_V2_DEV.aktiviert; }
  function an(thema) { return MELDUNGEN.freigegeben() && MELDUNGEN.karte(thema); }
  function offen() { return !!STATE && STATE.ui.modul === 'karte' && !document.body.classList.contains('locked') && !!$('k-v2-map'); }
  function darstellbar(m) { return m.geo.type !== 'Point' || Math.abs(m.geo.coordinates[1]) <= 85.05; }
  async function laden() {
    const n = ++nr, t = Date.now();
    geladen = t;
    let l = [], s = [];
    try {
      const teile = [];
      if (an('warnung')) teile.push(MELDUNGEN.liste({ thema: 'warnung', aktiv: true, gewaehlt: true, ort: true, max: 5000 }));
      if (an('natur')) teile.push(MELDUNGEN.liste({ thema: 'natur', seit: t - NATUR, gewaehlt: true, ort: true, max: 5000 }));
      if (teile.length) { l = [].concat.apply([], await Promise.all(teile)); s = await MELDUNGEN.stand(); }
    } catch (e) { l = []; }
    if (n !== nr) return;
    l = l.filter(darstellbar).sort(function (a, b) { return (a.thema === 'natur') - (b.thema === 'natur') || (STUFE[b.schwere] || 0) - (STUFE[a.schwere] || 0) || b.zeit - a.zeit; });
    gesamt = l.length; l = l.slice(0, MAX);
    /* Stand der Warnungen ist der älteste letzte Erfolg der gewählten Warnquellen, nicht der neueste */
    const w = MELDUNGEN.QUELLEN.filter(function (q) { return q.thema === 'warnung' && MELDUNGEN.gewaehlt(q.id); }).map(function (q) { const x = s.find(function (y) { return y.id === q.id; }); return x && x.erfolg || 0; });
    stand = an('warnung') && w.length ? Math.min.apply(null, w) : null;
    const neu = l.map(function (m) { return [m.k, m.abruf, m.version, m.geoVersion, t - m.zeit > ALT ? 1 : 0].join('|'); }).join('\n');
    nach = new Map(l.map(function (m) { return [m.k, m]; }));
    if (neu !== kennung) {   /* dasselbe Objekt behalten, solange sich nichts ändert: Der Renderer erkennt daran unveränderte Daten */
      kennung = neu;
      fc = l.length ? { type: 'FeatureCollection', features: l.slice().reverse().map(function (m) { return { type: 'Feature', properties: { k: m.k, s: STUFE[m.schwere] || 0, alt: m.thema === 'natur' && t - m.zeit > ALT }, geometry: m.geo }; }) } : LEER;
    }
    if (offen()) KARTE_V2_DEV.sync();
  }
  function daten() {
    if (Date.now() - geladen > 60000) void laden();
    return an('warnung') || an('natur') ? fc : LEER;
  }
  function werkzeug() { const K = VIEW.karte; return !!(K.pick || K.pinSetzen || K.zoneSetzen || K.zugriffSetzen || K.messen || K.formEditor || karteMessungAktiv()); }
  /* Treffer unter dem Klick; leere Auswahl schließt das Fenster */
  function waehlen(k) { wahl = werkzeug() ? [] : k.filter(function (x) { return nach.has(x); }); }
  function schliessen() { wahl = []; anzeigen(); const c = document.querySelector('#k-v2-map canvas'); if (c) c.focus({ preventScroll: true }); }
  function anzeigen() {
    const box = $('k-v2-meldung'), st = $('k-v2-meldungen-stand');
    if (st && st.textContent !== standText()) st.textContent = standText();
    THEMEN.forEach(function (t) { const c = $('k-v2-meldungen-' + t[0]); if (c) { c.checked = an(t[0]); c.disabled = !MELDUNGEN.freigegeben(); } });
    if (!box) return;
    if (ziel && nach.has(ziel)) { wahl = [ziel]; ziel = null; }
    wahl = wahl.filter(function (x) { return nach.has(x) && an(nach.get(x).thema); });
    if (!wahl.length || VIEW.karte.auswahl || werkzeug()) { wahl = []; box.hidden = true; box.replaceChildren(); delete box.dataset.stand; return; }
    const s = wahl.map(function (x) { return x + '|' + nach.get(x).abruf; }).join('\n');
    if (box.dataset.stand === s) return;
    box.dataset.stand = s;
    box.replaceChildren(h('div', { class: 'k-pop-kopf', style: 'cursor:default' }, h('strong', null, wahl.length === 1 ? 'Meldung' : wahl.length + ' Meldungen an dieser Stelle'), h('button', { type: 'button', class: 'link k-pop-x', id: 'k-v2-meldung-zu', 'aria-label': 'Schließen', onclick: schliessen }, '×')),
      h('div', { class: 'k-pop-body' }, wahl.map(function (x) {
        const m = nach.get(x);
        return h('div', { class: 'mld-karte' }, h('p', null, h('b', null, m.titel)),
          h('p', { class: 'dim' }, m.schwere ? h('span', { class: 'label ' + MLD_STUFE[m.schwere] }, m.schwere) : null, ' ' + mldName(m.quelle) + ' · ' + mldKurz(m.zeit) + (m.bis ? ' bis ' + mldKurz(m.bis) : '')),
          m.gebiet ? h('p', { class: 'dim' }, m.gebiet) : null, h('button', { type: 'button', onclick: function () { mldOeffnen(m); } }, 'In der Ablage öffnen'));
      })));
    box.hidden = false; box.scrollTop = 0;
  }
  function standText() {
    if (!MELDUNGEN.freigegeben()) return 'Abruf ist ausgeschaltet (Profil, Reiter „Meldungen“).';
    if (!an('warnung') && !an('natur')) return '';
    return (gesamt > MAX ? MAX + ' von ' + gesamt + ' Meldungen dargestellt, höchste Stufe zuerst. ' : '') + (stand === null ? '' : stand ? 'Warnungen vom ' + mldKurz(stand) + (Date.now() - stand > 1800000 ? '; sie können inzwischen geändert oder aufgehoben sein.' : '') : 'Warnungen noch nicht vollständig abgerufen.');
  }
  function schalter() {
    return h('div', { role: 'group', 'aria-label': 'Meldungen', style: 'margin:6px 0;' }, THEMEN.map(function (t) {
      return h('label', { style: 'display:flex;gap:8px;align-items:center;min-height:24px;' }, h('input', { type: 'checkbox', id: 'k-v2-meldungen-' + t[0], checked: an(t[0]), disabled: !MELDUNGEN.freigegeben(), onchange: function (ev) { MELDUNGEN.karteSetzen(t[0], ev.target.checked); void laden(); } }), h('span', null, t[1]));
    }), h('small', { style: 'display:block' }, 'Farbe nach Angabe der Quelle: rot extrem, gelb hoch, blau mittel, grau gering oder ohne Stufe. Blasse Punkte sind älter als 24 Stunden.'), h('small', { id: 'k-v2-meldungen-stand', style: 'display:block' }, standText()));
  }
  /* Rahmen einer Fläche oder Umgebung eines Punkts als Kameraziel */
  function kamera(geo) {
    if (geo.type === 'Point') return { lat: geo.coordinates[1], lon: geo.coordinates[0], zoom: 6.5 };
    let w = 180, o = -180, s = 90, n = -90;
    geo.coordinates.forEach(function (p) { p[0].forEach(function (c) { w = Math.min(w, c[0]); o = Math.max(o, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); }); });
    return { lat: (s + n) / 2, lon: (w + o) / 2, zoom: Math.max(4, Math.min(13, Math.log2(360 / Math.max(o - w, (n - s) * 2.4, 0.01)) + 0.8)) };
  }
  function zeigen(m) {
    if (!MELDUNGEN.karte(m.thema)) MELDUNGEN.karteSetzen(m.thema, true);
    const z = kamera(m.geo);
    ziel = m.k; geladen = 0;
    const los = function () {
      Object.assign(VIEW.karte, { reiter: 'karte', pick: null, init: true, lat: z.lat, lon: z.lon, zoom: z.zoom, auswahl: null, popupVersatz: null });
      renderModule(); return true;
    };
    if (PROFIL.v === 3) return v3ModulDanach('karte', function () { return true; }, los);
    dispatch({ type: 'NAVIGATION', modul: 'karte' }); los();
  }
  document.addEventListener('meldungen', function () { geladen = 0; if (offen()) void laden(); });
  setInterval(function () { if (offen() && document.visibilityState === 'visible' && Date.now() - geladen > 60000) void laden(); }, 15000);   /* abgelaufene Warnungen verschwinden */
  return { MAX: MAX, daten: daten, laden: laden, moeglich: moeglich, waehlen: waehlen, anzeigen: anzeigen, schalter: schalter, zeigen: zeigen, kamera: kamera, _stand: function () { return { fc: fc, gesamt: gesamt, wahl: wahl }; } };
})();
