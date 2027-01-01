'use strict';
/* Ortsverzeichnis Deutschland (docs/meldungen.md, Abschnitt Ortsverzeichnis): Suche nach Orten für die Karte und die Ortsmarke einer
   Blaulichtmeldung. Klassisches Skript nach orte-de.js. Rein lokal, kein Abruf. Ein Ort wird nie geraten: Mehrdeutiges bleibt ohne Ergebnis. */
const ORTE = (function () {
  const LAENDER = { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' };
  let liste = null, nach = null, kreise = null;
  function norm(t) {
    return String(t || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\bst\.? /g, 'sankt ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  /* "ae", "oe", "ue" wie ä, ö, ü schreiben dürfen; auf beiden Seiten gleich angewandt */
  function grob(n) { return n.replace(/([aou])e/g, '$1'); }
  function laden() {   /* erst bei der ersten Benutzung */
    if (liste) return liste;
    nach = new Map(); kreise = new Set(ORTE_DE.kreise.map(norm));
    liste = ORTE_DE.text.split('\n').map(function (z) {
      const f = z.split('|'), o = { name: f[0], land: f[1], kreis: ORTE_DE.kreise[Number(f[2])], ll: [Number(f[3]) / 1000, Number(f[4]) / 1000], ew: Number(f[5] || 0) * 100, n: norm(f[0]) };
      o.g = grob(o.n);
      if (nach.has(o.n)) nach.get(o.n).push(o); else nach.set(o.n, [o]);
      return o;
    });
    return liste;
  }
  function km(a, b) { return Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos(a[0] * Math.PI / 180)); }
  function zusatz(o) { return [o.kreis && norm(o.kreis) !== o.n ? o.kreis : '', LAENDER[o.land]].filter(function (x, i, l) { return x && l.indexOf(x) === i; }).join(', '); }
  /* Suche der Karte: Namensanfang vor Wortanfang, darin größere Orte zuerst; der ganze Name zählt zehnfach, mindestens wie 50.000 Einwohner. "Neustadt Pfalz" oder "Neuhof Hessen": weitere
     Wörter dürfen in Kreis oder Land stehen. */
  function suche(text, max) {
    const n = norm(text), g = grob(n);
    if (n.replace(/ /g, '').length < 2) return [];
    const w = g.split(' '), stufen = [[], [], [], []];
    laden().forEach(function (o) {
      const s = o.g === g ? 0 : o.g.startsWith(g) ? 1 : (' ' + o.g).includes(' ' + g) ? 2 : w.length > 1 && o.g.startsWith(w[0]) && w.slice(1).every(function (x) { return (' ' + o.g + ' ' + grob(norm(o.kreis + ' ' + LAENDER[o.land]))).includes(' ' + x); }) ? 3 : -1;
      if (s >= 0) stufen[s].push(o);
    });
    const wert = function (o) { return o.g === g ? Math.max(o.ew, 5000) * 10 : o.ew; };
    stufen[1] = stufen[0].concat(stufen[1]).sort(function (a, b) { return wert(b) - wert(a); });
    return stufen[1].concat(stufen[2], stufen[3]).slice(0, max || 10);
  }
  /* Genau ein Ort in den genannten Ländern, sonst null. Kurzform ("Landau", "Frankfurt"): nur wenn genau ein Ort so beginnt und der nächste
     Buchstabe ein neues Wort ist. Mehrere Gleichnamige: nur mit Kreisangabe, oder wenn einer eine Stadt ab 20.000 Einwohnern ist und
     mindestens zehnmal so groß wie jeder andere. */
  function eindeutig(name, laender, kreis) {
    laden();
    const n = norm(name);
    if (n.length < 2) return null;
    const im = function (o) { return laender.includes(o.land); }, k = kreis ? norm(kreis).replace(/^(landkreis|lk|kreis) | kreis$/g, '') : '';
    const waehle = function (l) {
      if (k) { const x = l.filter(function (o) { return norm(o.kreis).includes(k); }); if (x.length) l = x; }
      if (l.length < 2) return l[0] || null;
      const s = l.slice().sort(function (a, b) { return b.ew - a.ew; });
      return s[0].ew >= 20000 && s.slice(1).every(function (o) { return o.ew * 10 <= s[0].ew; }) ? s[0] : null;
    };
    const genau = (nach.get(n) || []).filter(im);
    if (genau.length) return waehle(genau);
    return n.length < 4 ? null : waehle(liste.filter(function (o) { return im(o) && o.n.startsWith(n + ' '); }));
  }
  /* Ortsmarke am Anfang einer Pressemeldung: "Ort (ots)". Ergebnis nur bei genau einem benannten Ort; Regionen, Kreise, Strecken und
     Aufzählungen ergeben null. "Ort - Teil" und "Ort OT Teil" führen zum Ortsteil, wenn er eindeutig nahe beim Ort liegt, sonst zum Ort. */
  function ausMarke(text, laender) {
    const m = /^\s*(.{2,80}?)\s*\(ots\)/.exec(String(text || ''));
    if (!m || !laender || !laender.length) return null;
    let t = m[1].replace(/^(?:PD|PI|PP|POL|FW|BPOL|HBF|Hbf|Hauptbahnhof|Polizei|Feuerwehr)\s+(?=\S)/, '').trim(), kreis = '';
    if (/[\/,;&]|\s(?:I|und|bis)\s/.test(t) || /^(?:Kreis|Landkreis|LK|Bahnstrecke|Bundesautobahn|Autobahn|BAB|Region)\b|kreis$/i.test(t)) return null;
    const ganz = eindeutig(t, laender);
    if (ganz && norm(ganz.name) === norm(t)) return ergebnis(ganz);
    t = t.replace(/\s*\(([^)]*)\)\s*$/, function (_, x) { kreis = x; return ''; });
    const teile = t.split(/\s+-\s+|\s+(?:OT|Ortsteil)\s+/);
    if (teile.length > 2) return null;
    let teil = teile[1] || '';
    if (/kreis/i.test(teil)) { kreis = teil; teil = ''; }
    let ort = eindeutig(teile[0], laender, kreis);
    if (!ort) { const b = /^([^-]{3,})-(.{3,})$/.exec(teile[0]); if (b && !kreise.has(norm(teile[0]))) { ort = eindeutig(b[1], laender, kreis); teil = b[2]; } }   /* "Limburg-Weilburg" ist ein Kreis */
    if (!ort) return null;
    if (teil) {
      const n = norm(teil), nah = function (o) { return o.land === ort.land && km(o.ll, ort.ll) <= 20; };
      const l = (nach.get(norm(ort.name) + ' ' + n) || []).concat(nach.get(n) || []).filter(nah);
      if (l.length === 1) return ergebnis(l[0], ort);
    }
    return ergebnis(ort);
  }
  function ergebnis(o, haupt) { return { name: haupt && !norm(o.name).startsWith(norm(haupt.name)) ? haupt.name + '-' + o.name : o.name, zusatz: zusatz(o), ll: o.ll.slice(), ew: o.ew }; }
  function zoom(o) { return o.ew >= 500000 ? 11 : o.ew >= 100000 ? 12 : o.ew >= 20000 ? 13 : 14; }
  return { LAENDER: LAENDER, VERMERK: 'Ortsverzeichnis: GeoNames, CC BY 4.0', suche: suche, ausMarke: ausMarke, zusatz: zusatz, zoom: zoom, norm: norm, anzahl: function () { return laden().length; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ORTE;
