'use strict';
/* /feeds und Befehl feeds (docs/meldungen.md, M4). Klassisches Skript vor profil-modul.js; MELDUNGEN wird erst zur Laufzeit benutzt.
   Schreibgeschützter Baum /feeds/<topic>/<source>/{index,<Zeit>-<Kennung>} aus dem lokalen Bestand der ausgewählten Quellen. Lesen löst nie
   einen Abruf aus; das tut nur "feeds update". Die Inhalte sind öffentlich: Umleitung und cp sind erlaubt (anders als bei /intel, E6). */
const FEEDS = (function () {
  const THEMEN = { warnings: 'warnung', hazards: 'natur', emergency: 'blaulicht', regional: 'regional', news: 'nachrichten', world: 'welt', cyber: 'cyber', research: 'recherche' };
  const ORDNER = new Map(Object.entries(THEMEN).map(function (e) { return [e[1], e[0]]; }));
  const STUFE = { gering: 'minor', mittel: 'moderate', hoch: 'severe', extrem: 'extreme' };
  /* Fehlertexte von Brücke und Modul sind deutsch, das Terminal ist englisch; Unbekanntes wird nicht geraten */
  const FEHLER = { 'Zeitüberschreitung': 'timed out', 'Keine Verbindung': 'no connection', 'Server nicht gefunden': 'host not found', 'Übertragung abgebrochen': 'transfer interrupted', 'Antwort zu groß': 'response too large', 'Antwort ist kein Feed': 'not a feed',
    'kein RSS oder Atom': 'not a feed', 'XML fehlerhaft': 'malformed XML', 'Dokumenttyp abgewiesen': 'document type rejected', 'Aufbau unbekannt': 'unknown format', 'Inhalt nicht lesbar': 'unreadable content', 'Kodierung nicht unterstützt': 'unsupported encoding',
    'Zertifikat oder Verschlüsselung abgewiesen': 'TLS verification failed', 'Adresse des Servers abgewiesen': 'server address rejected', 'Weiterleitung abgewiesen': 'redirect rejected', 'Weiterleitung zu einem anderen Server abgewiesen': 'redirect rejected',
    'Zu viele Weiterleitungen': 'too many redirects', 'Zu viele Abrufe zugleich': 'too many requests', 'nur mit lokaler Brücke': 'local bridge required', 'Speichern fehlgeschlagen': 'storage error', 'Speicher nicht verfügbar': 'storage error',
    'läuft in einem anderen Fenster': 'update already running in another window', 'keine Sitzung': 'no session',
    'widerrufen': 'cancelled', 'Warnliste unvollständig': 'incomplete warning list' };
  function englisch(t) { const m = /^Server meldet (\d{3})$/.exec(t); return m ? 'HTTP ' + m[1] : FEHLER[t] || 'failed'; }
  function kurz(id) { return id.toLowerCase(); }
  function pfad(q) { return ORDNER.get(q.thema) + '/' + kurz(q.id); }
  function name(m) {
    let n = 5381;
    for (let i = 0; i < m.id.length; i++) n = (Math.imul(n, 33) ^ m.id.charCodeAt(i)) >>> 0;
    return new Date(m.zeit).toISOString().replace(/^(\d+)-(\d\d)-(\d\d)T(\d\d):(\d\d).*$/, '$1$2$3T$4$5Z') + '-' + n.toString(16).padStart(8, '0');
  }
  function text(m, stand) {
    const z = ['Title:     ' + m.titel, 'Source:    ' + MELDUNGEN.quelle(m.quelle).vermerk, 'Published: ' + (m.veroeffentlicht ? fmtZ(m.veroeffentlicht) : 'not stated'), 'Fetched:   ' + fmtZ(m.abruf)];
    if (m.schwere) z.push('Level:     ' + STUFE[m.schwere]);
    if (m.bis) z.push('Until:     ' + fmtZ(m.bis));
    if (m.beendet) z.push('Ended:     ' + fmtZ(m.beendet));
    else if (m.thema === 'warnung') { const s = stand.get(m.quelle); z.push('Confirmed: ' + (s && s.erfolg ? fmtZ(s.erfolg) : 'no') + (s && s.fehler ? ' (' + englisch(s.fehler) + ')' : '')); }   /* letzte vollständige Bestätigung durch die Quelle */
    if (m.gebiet) z.push('Area:      ' + m.gebiet);
    if (m.geo && m.geo.type === 'Point') z.push('Location:  ' + m.geo.coordinates[1] + ', ' + m.geo.coordinates[0]);
    if (m.link) z.push('Link:      ' + m.link);
    return z.concat([m.text || m.anriss, m.hinweis].filter(Boolean).flatMap(function (x) { return ['', x]; })).join('\n') + '\n';
  }
  /* Momentaufnahme für Befehle über viele Dateien (grep -r): ein Lesevorgang der Datenbank, höchstens 60 s alt, verworfen bei neuem
     Bestand oder geänderter Auswahl. Umrisse bleiben draußen. */
  let bild = null, seit = 0, art = '', laden = null;
  function auswahl() { return MELDUNGEN.freigegeben() + '|' + MELDUNGEN.QUELLEN.filter(function (q) { return MELDUNGEN.gewaehlt(q.id); }).map(function (q) { return q.id; }).join(); }
  document.addEventListener('meldungen', function () { bild = null; laden = null; });
  function aufnahme() {
    const a = auswahl();
    if (a !== art || Date.now() - seit > 60000) { bild = null; laden = null; }
    if (bild) return Promise.resolve(bild);
    if (laden) return laden;
    art = a; seit = Date.now();
    const l = laden = Promise.resolve().then(async function () {
      const baum = new Map();
      if (MELDUNGEN.freigegeben()) {
        MELDUNGEN.QUELLEN.forEach(function (q) { if (MELDUNGEN.gewaehlt(q.id)) baum.set(pfad(q), { quelle: q, dateien: new Map() }); });
        const stand = new Map((await MELDUNGEN.stand()).map(function (x) { return [x.id, x]; }));
        for (const m of await MELDUNGEN.liste({ gewaehlt: true, max: Infinity })) {
          const d = baum.get(pfad(MELDUNGEN.quelle(m.quelle))).dateien, basis = name(m);
          let n = basis, i = 2;
          while (d.has(n)) n = basis + '-' + i++;
          const inhalt = text(m, stand);
          d.set(n, { text: inhalt, zeit: m.zeit, zeile: n + '  ' + ((m.schwere ? '[' + STUFE[m.schwere] + (m.beendet ? ', ended' : '') + '] ' : m.beendet ? '[ended] ' : '') + m.titel) });
        }
        baum.forEach(function (k) {
          const e = Array.from(k.dateien.values());
          k.dateien.set('index', { text: e.map(function (x) { return x.zeile + '\n'; }).join(''), zeit: e.length ? e[0].zeit : 0 });
        });
      }
      if (laden === l) bild = baum;
      return baum;
    });
    l.catch(function () { if (laden === l) laden = null; });
    return l;
  }
  const bytes = function (t) { return new TextEncoder().encode(t).length; };
  const ordner = function (n) { return { name: n, dir: true, bytes: 4096, mtime: Math.floor(seit / 1000), modus: 0o555 }; };
  const datei = function (n, d) { return { name: n, dir: false, bytes: bytes(d.text), mtime: Math.floor((d.zeit || seit) / 1000), modus: 0o444 }; };
  async function knoten(seg) {
    let baum;
    try { baum = await aufnahme(); } catch (e) { return { fehler: 'EIO' }; }
    const t = seg.slice(1);
    if (t.length > 3 || (t.length && !Object.prototype.hasOwnProperty.call(THEMEN, t[0]))) return { fehler: 'ENOENT' };
    if (!t.length) return { e: ordner('feeds'), kinder: function () { return Object.keys(THEMEN).filter(function (x) { return Array.from(baum.keys()).some(function (p) { return p.startsWith(x + '/'); }); }).map(ordner); } };
    if (t.length === 1) {
      const k = Array.from(baum.keys()).filter(function (p) { return p.startsWith(t[0] + '/'); });
      return k.length ? { e: ordner(t[0]), kinder: function () { return k.map(function (p) { return ordner(p.split('/')[1]); }); } } : { fehler: 'ENOENT' };
    }
    const q = baum.get(t[0] + '/' + t[1]);
    if (!q) return { fehler: 'ENOENT' };
    if (t.length === 2) return { e: ordner(t[1]), kinder: function () { return Array.from(q.dateien, function (d) { return datei(d[0], d[1]); }); } };
    const d = q.dateien.get(t[2]);
    return d ? { e: datei(t[2], d), text: d.text } : { fehler: 'ENOENT' };
  }
  const ANBIETER = {
    name: 'feeds', schreibFehler: 'EROFS',
    stat: async function (seg) { const k = await knoten(seg); return k.fehler ? k : { adapter: 'feeds', typ: k.e.dir ? 'dir' : 'file', bytes: k.e.bytes, mtime: k.e.mtime, eintrag: k.e }; },
    readdir: async function (seg) { const k = await knoten(seg); return k.fehler ? k : k.kinder ? { eintraege: k.kinder() } : { fehler: 'ENOTDIR' }; },
    readFile: async function (seg) { const k = await knoten(seg); return k.fehler ? k : k.kinder ? { fehler: 'EISDIR' } : { text: k.text }; }
  };

  /* ---------- Befehl feeds ---------- */
  function quelle(x) {
    const n = String(x).toLowerCase().replace(/^\/?feeds\//, '').replace(/\/$/, ''), k = n.includes('/') ? n : null;
    return MELDUNGEN.QUELLEN.find(function (q) { return k ? pfad(q) === k : kurz(q.id) === n; }) || null;
  }
  const breit = function (t) { return t.padEnd(28); };
  async function status() {
    const s = new Map((await MELDUNGEN.stand()).map(function (x) { return [x.id, x]; }));
    const gew = MELDUNGEN.QUELLEN.filter(function (q) { return MELDUNGEN.gewaehlt(q.id); }).sort(function (a, b) { return pfad(a) < pfad(b) ? -1 : 1; });
    terminalAusgabe([breit('SOURCE') + breit('LAST SUCCESS') + 'STATE'].concat(gew.map(function (q) {
      const x = s.get(q.id);
      return breit(pfad(q)) + breit(x && x.erfolg ? fmtZ(x.erfolg) : '-') + (!MELDUNGEN.erreichbar(q.id) ? 'local bridge required' : !x ? 'never fetched' : x.fehler ? englisch(x.fehler) : 'ok');
    })));
    return 0;
  }
  async function update(args) {
    const q = args.map(quelle), falsch = args.filter(function (_, i) { return !q[i]; });
    if (falsch.length) { terminalAusgabe(falsch.map(function (x) { return 'feeds: ' + x + ': unknown source'; })); return 1; }
    const aus = q.filter(function (x) { return !MELDUNGEN.gewaehlt(x.id); });
    if (aus.length) { terminalAusgabe(aus.map(function (x) { return 'feeds: ' + pfad(x) + ': source not selected'; })); return 1; }
    const t = TERMINAL_ZUSTAND, version = t.version, kette = t.kette, lief = MELDUNGEN.laeuft();
    if (lief) terminalAusgabe('feeds: update already in progress, waiting');
    const r = await MELDUNGEN.aktualisieren({ erzwingen: true, quellen: q.length ? q.map(function (x) { return x.id; }) : undefined });
    if (t.version !== version || (kette && kette.abgebrochen)) return 130;   /* ^C oder clear: Der Lauf endet im Hintergrund */
    if (r.fehler) { terminalAusgabe('feeds: ' + englisch(r.fehler)); return 1; }
    const e = r.ergebnisse.filter(function (x) { return lief || !q.length || q.some(function (y) { return y.id === x.quelle; }); }), schlecht = e.filter(function (x) { return x.fehler; });
    if (!e.length) { terminalAusgabe('feeds: no reachable source (local bridge required)'); return 1; }
    const zahl = function (k) { return e.reduce(function (n, x) { return n + (x[k] || 0); }, 0); };
    terminalAusgabe(schlecht.map(function (x) { return 'feeds: ' + pfad(MELDUNGEN.quelle(x.quelle)) + ': ' + englisch(x.fehler); }).concat(
      (e.length - schlecht.length) + ' of ' + e.length + (e.length === 1 ? ' source' : ' sources') + ' updated, ' + zahl('neu') + ' new, ' + zahl('geaendert') + ' changed'));
    return schlecht.length ? 1 : 0;
  }
  async function befehl(args) {
    if (!['status', 'update'].includes(args[0]) || (args[0] === 'status' && args.length > 1) || args.some(function (x) { return x[0] === '-'; })) return terminalUsage('feeds status | feeds update [source]...');
    if (!MELDUNGEN.freigegeben()) { terminalAusgabe('feeds: disabled (enable in Profil > Meldungen)'); return 1; }
    try { return args[0] === 'status' ? await status() : await update(args.slice(1)); } catch (e) { terminalAusgabe('feeds: storage error'); return 1; }
  }
  return { ANBIETER: ANBIETER, befehl: befehl, name: name, englisch: englisch, _FEHLER: FEHLER };
})();
