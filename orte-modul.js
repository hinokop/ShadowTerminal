'use strict';
/* Ortsverzeichnis Deutschland (docs/meldungen.md, Abschnitt Ortsverzeichnis): Suche nach Orten für die Karte und die Ortsmarke einer
   Blaulichtmeldung. Klassisches Skript nach orte-de.js. Rein lokal, kein Abruf. Ein Ort wird nie geraten: Mehrdeutiges bleibt ohne Ergebnis. */
const ORTE = (function () {
  const LAENDER = { BW: 'Baden-Württemberg', BY: 'Bayern', BE: 'Berlin', BB: 'Brandenburg', HB: 'Bremen', HH: 'Hamburg', HE: 'Hessen', MV: 'Mecklenburg-Vorpommern', NI: 'Niedersachsen', NW: 'Nordrhein-Westfalen', RP: 'Rheinland-Pfalz', SL: 'Saarland', SN: 'Sachsen', ST: 'Sachsen-Anhalt', SH: 'Schleswig-Holstein', TH: 'Thüringen' };
  let liste = null, nach = null;
  function norm(t) {
    return String(t || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\bst\.? /g, 'sankt ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  /* "ae", "oe", "ue" wie ä, ö, ü schreiben dürfen; auf beiden Seiten gleich angewandt */
  function grob(n) { return n.replace(/([aou])e/g, '$1'); }
  function laden() {   /* erst bei der ersten Benutzung */
    if (liste) return liste;
    nach = new Map();
    liste = ORTE_DE.text.split('\n').map(function (z) {
      const f = z.split('|'), k = ORTE_DE.kreise[Number(f[2])], o = { name: f[0], land: f[1], kreis: k.replace('*', ''), frei: k.endsWith('*'), art: f[6], ll: [Number(f[3]) / 1000, Number(f[4]) / 1000], ew: Number(f[5] || 0) * 100, n: norm(f[0]) };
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
  const ohneKreis = function (k) { return norm(k).replace(/^(?:landkreis|lk|kreis) | (?:land)?kreis$/g, ''); };
  const nenntKreis = function (t) { return /kreis|^LK\b/i.test(t); };
  /* Genau ein Ort in den genannten Ländern, sonst null; kein Vorrang für größere Orte. kreis: muss genau der (Land-)Kreis des Orts sein.
     Kurzform ("Landau", "Frankfurt"): nur wenn kein Ort so heißt, genau einer so beginnt und danach ein neues Wort folgt. */
  function eindeutig(name, laender, kreis) {
    laden();
    const n = norm(name);
    if (n.length < 2) return null;
    const im = function (o) { return laender.includes(o.land); };
    const waehle = function (l) { if (kreis) l = l.filter(function (o) { return !o.frei && ohneKreis(o.kreis) === ohneKreis(kreis); }); return l.length === 1 ? l[0] : null; };
    const genau = (nach.get(n) || []).filter(im), lang = liste.filter(function (o) { return im(o) && o.n.startsWith(n + ' '); });
    if (!genau.length) return n.length < 4 ? null : waehle(lang);
    const o = waehle(genau);
    /* "Neustadt" kann auch die Kurzform eines größeren Orts sein ("Neustadt am Rübenberge") */
    return o && !kreis && lang.some(function (x) { return x.ew > o.ew; }) ? null : o;
  }
  /* Belegter Ortsteil: eigener Eintrag "Ort Teil", oder Ort und Teil liegen in derselben kreisfreien Stadt, die so heißt wie der Ort, und der
     Teil ist dort amtlich geführt oder bei GeoNames als Teil eines Orts. Nähe allein belegt nichts. */
  function ortsteil(ort, teil) {
    const n = norm(teil), im = function (o) { return o.land === ort.land && o !== ort; };
    const eigen = (nach.get(ort.n + ' ' + n) || []).filter(im);
    const l = eigen.length ? eigen : !ort.frei || norm(ort.kreis) !== ort.n ? [] : (nach.get(n) || []).filter(function (o) { return im(o) && o.frei && o.kreis === ort.kreis && o.art !== 'n' && km(o.ll, ort.ll) <= 25; });
    return l.length === 1 ? l[0] : null;
  }
  const BERLIN = new Set(['Mitte', 'Friedrichshain-Kreuzberg', 'Pankow', 'Charlottenburg-Wilmersdorf', 'Spandau', 'Steglitz-Zehlendorf', 'Tempelhof-Schöneberg', 'Neukölln', 'Treptow-Köpenick', 'Marzahn-Hellersdorf', 'Lichtenberg', 'Reinickendorf'].map(norm));
  /* Flussname als Unterscheidung ("Birkenfeld/Nahe", "Hattersheim am Main"): kein zweiter Ort. Flüsse, die zugleich eine Gegend bezeichnen
     (Lippe), fehlen; heißt im Land auch ein Ort so (Fulda in Hessen), gilt der Name nicht als Fluss. */
  const FLUSS = new Set(['Ahr', 'Aller', 'Blies', 'Donau', 'Eder', 'Eider', 'Elbe', 'Ems', 'Fulda', 'Glan', 'Havel', 'Ilm', 'Inn', 'Isar', 'Kinzig', 'Lahn', 'Lech', 'Leine', 'Main', 'Mosel', 'Mulde', 'Naab', 'Nahe', 'Neckar', 'Neiße', 'Nidda', 'Oder', 'Oker', 'Peene', 'Regen', 'Rhein', 'Ruhr', 'Saale', 'Saar', 'Sieg', 'Spree', 'Trave', 'Unstrut', 'Warnow', 'Werra', 'Weser', 'Wied'].map(norm));
  /* Ort mit unterscheidendem Zusatz: der amtliche Name mit genau diesem Zusatz ("Sohland an der Spree"), sonst der im Land eindeutige Ort neben
     einem Flussnamen. Alles andere, auch zwei Orte ("Kiel / Plön"), ergibt null. */
  function mitZusatz(name, teil, laender) {
    const n = norm(name), z = norm(teil), im = function (o) { return laender.includes(o.land); };
    if (!n || !z) return null;
    const voll = ['', 'an der ', 'am ', 'an dem ', 'im ', 'in der '].flatMap(function (w) { return nach.get(n + ' ' + w + z) || []; }).filter(im);
    if (voll.length) return voll.length === 1 ? voll[0] : null;
    return FLUSS.has(z) && !(nach.get(z) || []).some(im) ? eindeutig(name, laender) : null;
  }
  /* Ortsmarke am Anfang einer Pressemeldung: "Ort (ots)". Jeder Zusatz muss verstanden sein und passen, sonst null: Kreis ("Gotha - Landkreis
     Gotha", "Arnstadt (Ilm-Kreis)"), Straße ("Ludwigshafen - L523"), belegter Ortsteil ("Berlin - Pankow"), ausdrücklich "OT" (dann gilt der
     Ort). Regionen, Strecken, Aufzählungen und zwei Orte ergeben null. */
  function ausMarke(text, laender) {
    const m = /^\s*(.{2,80}?)\s*\(ots\)/.exec(String(text || ''));
    if (!m || !laender || !laender.length) return null;
    let t = m[1].replace(/^(?:PD|PI|PP|POL|FW|BPOL|HBF|Hbf|Hauptbahnhof|Polizei|Feuerwehr)\s+(?=\S)/, '').trim(), kreis = '';
    if (/[,;&]|\/.*\/|\s(?:I|und|bis)\s/.test(t) || /^(?:Kreis|Landkreis|LK|Bahnstrecke|Bundesautobahn|Autobahn|BAB|Region)\b|kreis$/i.test(t)) return null;
    laden();
    if ((nach.get(norm(t)) || []).some(function (o) { return laender.includes(o.land); })) return ergebnis(eindeutig(t, laender));
    /* "Stadt Aurich", "Gemeinde Wadgassen": nur die Art des Orts; Orte, die selbst so heißen, sind schon gefunden */
    t = t.replace(/^(?:Stadt|Hansestadt|Kreisstadt|Universitätsstadt|Gemeinde)\s+(?=\S)/, '');
    const fluss = /^([^\/]+?)\s*\/\s*([^\/]+)$/.exec(t) || /^(.+?)\s+(?:an der|am)\s+(\S+)$/.exec(t) || /^([^()]+?)\s*\(([^()]+)\)$/.exec(t);
    if (t.includes('/')) return fluss ? ergebnis(mitZusatz(fluss[1], fluss[2], laender)) : null;
    if (fluss && !nenntKreis(fluss[2])) return ergebnis(mitZusatz(fluss[1], fluss[2], laender));
    const klammer = /^(.*\S)\s*\(([^()]*)\)$/.exec(t);
    if (klammer) { if (!nenntKreis(klammer[2])) return null; t = klammer[1]; kreis = klammer[2]; }
    const ot = /^(.+?)\s+(?:OT|Ortsteil)\s+\S/.exec(t);
    if (ot) return ergebnis(eindeutig(ot[1], laender, kreis));
    const teile = t.split(/\s+-\s+/);
    if (teile.length > 2 || (teile.length === 2 && kreis)) return null;
    if (teile.length === 2) {
      if (nenntKreis(teile[1])) return ergebnis(eindeutig(teile[0], laender, teile[1]));
      const ort = eindeutig(teile[0], laender);
      if (!ort) return null;
      if (/^(?:BAB|A|B|L|K)\s?\d{1,4}$/.test(teile[1]) || (ort.land === 'BE' && ort.n === 'berlin' && BERLIN.has(norm(teile[1])) && !ortsteil(ort, teile[1]))) return ergebnis(ort);
      return ergebnis(ortsteil(ort, teile[1]), ort);
    }
    const b = /^([^-]{3,})-(.{3,})$/.exec(t);
    if (b) { const ort = eindeutig(b[1], laender, kreis); return ort ? ergebnis(ortsteil(ort, b[2]), ort) : null; }
    return ergebnis(eindeutig(t, laender, kreis));
  }
  function ergebnis(o, haupt) { return o && { name: haupt && !o.n.startsWith(haupt.n) ? haupt.name + '-' + o.name : o.name, zusatz: zusatz(o), ll: o.ll.slice(), ew: o.ew }; }
  function zoom(o) { return o.ew >= 500000 ? 11 : o.ew >= 100000 ? 12 : o.ew >= 20000 ? 13 : 14; }
  return { LAENDER: LAENDER, VERMERK: 'Ortsverzeichnis: GeoNames, CC BY 4.0', suche: suche, ausMarke: ausMarke, zusatz: zusatz, zoom: zoom, norm: norm, anzahl: function () { return laden().length; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ORTE;
