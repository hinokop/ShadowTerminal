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
    'Zertifikat oder Verschlüsselung abgewiesen': 'TLS handshake failed', 'Zertifikat abgewiesen': 'certificate rejected', 'Zertifikat nicht prüfbar, Aussteller auf diesem Rechner unbekannt': 'certificate issuer unknown on this machine', 'Adresse des Servers abgewiesen': 'server address rejected', 'Weiterleitung abgewiesen': 'redirect rejected', 'Weiterleitung zu einem anderen Server abgewiesen': 'redirect rejected',
    'Zu viele Weiterleitungen': 'too many redirects', 'Zu viele Abrufe zugleich': 'too many requests', 'nur mit lokaler Brücke': 'local bridge required', 'Speichern fehlgeschlagen': 'storage error', 'Speicher nicht verfügbar': 'storage error',
    'läuft in einem anderen Fenster': 'update already running in another window', 'keine Sitzung': 'no session',
    'widerrufen': 'cancelled', 'abgewählt': 'source not selected', 'veraltet': 'outdated response', 'Zeitangabe ungültig': 'invalid timestamp', 'Warnliste unvollständig': 'incomplete warning list' };
  function englisch(t) { const m = /^Server meldet (\d{3})$/.exec(t); return m ? 'HTTP ' + m[1] : FEHLER[t] || 'failed'; }
  function kurz(id) { return id.toLowerCase(); }
  function pfad(q) { return ORDNER.get(q.thema) + '/' + kurz(q.id); }
  /* Zeit und 48 Bit der Kennung: derselbe Name für dieselbe Meldung, unabhängig vom übrigen Bestand */
  function name(m) {
    let n = 5381, k = 52711;
    for (let i = 0; i < m.id.length; i++) { const c = m.id.charCodeAt(i); n = (Math.imul(n, 33) ^ c) >>> 0; k = (Math.imul(k, 65599) + c) >>> 0; }
    return new Date(m.zeit).toISOString().replace(/^(\d+)-(\d\d)-(\d\d)T(\d\d):(\d\d).*$/, '$1$2$3T$4$5Z') + '-' + n.toString(16).padStart(8, '0') + (k & 65535).toString(16).padStart(4, '0');
  }
  const ZUSTAND = { '': '', gilt: 'active', unbestaetigt: 'unconfirmed', abgelaufen: 'expired', beendet: 'ended' };   /* Regel: MELDUNGEN.zustand */
  function text(m, stand, zu) {
    const z = ['Title:     ' + m.titel, 'Source:    ' + MELDUNGEN.quelle(m.quelle).vermerk, 'Published: ' + (m.veroeffentlicht ? fmtZ(m.veroeffentlicht) : 'not stated'), 'Fetched:   ' + fmtZ(m.abruf)];
    if (m.schwere) z.push('Level:     ' + STUFE[m.schwere]);
    if (zu) z.push('State:     ' + zu);
    if (m.bis) z.push('Until:     ' + fmtZ(m.bis));
    if (m.beendet) z.push('Ended:     ' + fmtZ(m.beendet));
    else if (m.thema === 'warnung') { const s = stand.get(m.quelle); z.push('Confirmed: ' + (s && s.erfolg ? fmtZ(s.erfolg) : 'no') + (s && s.fehler ? ' (' + englisch(s.fehler) + ')' : '')); }   /* letzte vollständige Bestätigung durch die Quelle */
    { const x = MELDUNGEN.medium(m); if (x) z.push('Media:     ' + x.art + (x.hinweis ? ' (provider page)' : '')); }   /* nur die Art; abgespielt wird in der Ablage */
    if (m.gebiet) z.push('Area:      ' + m.gebiet);
    if (m.geo && m.geo.type === 'Point') z.push('Location:  ' + m.geo.coordinates[1] + ', ' + m.geo.coordinates[0]);
    if (m.link) z.push('Link:      ' + m.link);
    return z.concat([m.text || m.anriss, m.hinweis].filter(Boolean).flatMap(function (x) { return ['', x]; })).join('\n') + '\n';
  }
  /* Momentaufnahme für Befehle über viele Dateien (grep -r): ein Lesevorgang der Datenbank. Sie gilt nur für genau den Stempel, mit dem sie
     begonnen hat (Freigabe, Auswahl, Entzug, Leeren, jede Änderung des Bestands, auch aus einem anderen Fenster), höchstens 60 s und nie über
     den Ablauf oder die Bestätigungsfrist einer Warnung hinaus, auch nicht bei fortlaufenden Änderungen. Was während des Lesens ungültig wird, gelangt nicht in die Ausgabe. Umrisse bleiben draußen. */
  let bild = null, laden = null;
  document.addEventListener('meldungen', function () { bild = null; });
  function bruecke() { return MELDUNGEN.QUELLEN.filter(function (q) { return MELDUNGEN.erreichbar(q.id); }).length; }
  function befristet(b) { const t = Date.now(); return t >= b.zeit && t - b.zeit < 60000 && t < b.bis && b.bruecke === bruecke(); }
  function frisch(b) { return !!b && b.stempel === MELDUNGEN.stempel() && befristet(b); }
  async function lesen() {
    const b = { stempel: MELDUNGEN.stempel(), rechte: MELDUNGEN.rechte(), zeit: Date.now(), bis: Infinity, bruecke: bruecke(), baum: new Map() };
    if (!MELDUNGEN.freigegeben()) return b;
    MELDUNGEN.QUELLEN.forEach(function (q) { if (MELDUNGEN.gewaehlt(q.id)) b.baum.set(pfad(q), { quelle: q, dateien: new Map() }); });
    const zst = await MELDUNGEN.stand(), stand = new Map(zst.map(function (x) { return [x.id, x]; })), liste = await MELDUNGEN.liste({ gewaehlt: true, ohneUmriss: true, max: Infinity });
    if (MELDUNGEN.rechte() !== b.rechte) return null;   /* Auswahl, Stand und Liste gehören nicht zusammen */
    for (const m of liste) {
      const d = b.baum.get(pfad(MELDUNGEN.quelle(m.quelle))).dateien, basis = name(m), zu = ZUSTAND[MELDUNGEN.zustand(m, zst, b.zeit)];
      let n = basis, i = 2;
      while (d.has(n)) n = basis + '-' + i++;
      if (!m.beendet && m.bis > b.zeit) b.bis = Math.min(b.bis, m.bis);
      if (zu === 'active') b.bis = Math.min(b.bis, stand.get(m.quelle).erfolg + MELDUNGEN.FRISCH + 1);
      const marke = [m.schwere ? STUFE[m.schwere] : '', zu === 'active' ? '' : zu].filter(Boolean).join(', ');
      d.set(n, { text: text(m, stand, zu), zeit: m.zeit, zeile: n + '  ' + (marke ? '[' + marke + '] ' : '') + m.titel });
    }
    b.baum.forEach(function (k) {
      const e = Array.from(k.dateien.values());
      k.dateien.set('index', { text: e.map(function (x) { return x.zeile + '\n'; }).join(''), zeit: e.length ? e[0].zeit : 0 });
    });
    return b;
  }
  async function aufnahme() {
    for (let i = 0; i < 6; i++) {
      if (frisch(bild)) return bild;
      const s = MELDUNGEN.stempel();
      if (!laden || laden.stempel !== s) { const l = { stempel: s }; l.ende = lesen().finally(function () { if (laden === l) laden = null; }); laden = l; }
      const b = await laden.ende;
      if (b && frisch(b)) { bild = b; return b; }
      /* Ein laufender Abruf ändert den Bestand fortlaufend: Der letzte Versuch gilt dann als Stand seines Beginns, aber nie nach Entzug, Abwahl oder Leeren und nie über seine Frist */
      if (b && i === 5 && MELDUNGEN.rechte() === b.rechte && befristet(b)) return b;
    }
    throw Error('kein ruhiger Stand');
  }
  const bytes = function (t) { return new TextEncoder().encode(t).length; };
  async function knoten(seg) {
    let b;
    try { b = await aufnahme(); } catch (e) { return { fehler: 'EIO' }; }
    const baum = b.baum, ordner = function (n) { return { name: n, dir: true, bytes: 4096, mtime: Math.floor(b.zeit / 1000), modus: 0o555 }; }, datei = function (n, d) { return { name: n, dir: false, bytes: bytes(d.text), mtime: Math.floor((d.zeit || b.zeit) / 1000), modus: 0o444 }; };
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
  const AUS = 'feeds: disabled (enable in Profil > Meldungen)';
  async function status() {
    const s = new Map((await MELDUNGEN.stand()).map(function (x) { return [x.id, x]; }));
    if (!MELDUNGEN.freigegeben()) { terminalAusgabe(AUS); return 1; }
    const gew = MELDUNGEN.QUELLEN.filter(function (q) { return MELDUNGEN.gewaehlt(q.id); }).sort(function (a, b) { return pfad(a) < pfad(b) ? -1 : 1; });
    terminalAusgabe([breit('SOURCE') + breit('LAST SUCCESS') + 'STATE'].concat(gew.map(function (q) {
      const x = s.get(q.id);
      return breit(pfad(q)) + breit(x && x.erfolg ? fmtZ(x.erfolg) : '-') + (!MELDUNGEN.erreichbar(q.id) ? 'local bridge required' : !x ? 'never fetched' : x.fehler ? englisch(x.fehler) : q.thema === 'warnung' && Date.now() - x.erfolg > MELDUNGEN.FRISCH ? 'not confirmed recently' : 'ok');
    })));
    return 0;
  }
  async function update(args) {
    const genannt = args.map(quelle), falsch = args.filter(function (_, i) { return !genannt[i]; }), alle = !args.length;
    if (falsch.length) { terminalAusgabe(falsch.map(function (x) { return 'feeds: ' + x + ': unknown source'; })); return 1; }
    /* feste Zielmenge: Gemeldet wird jede dieser Quellen und keine andere, auch wenn bereits ein fremder Abruf läuft */
    const q = alle ? MELDUNGEN.QUELLEN.filter(function (x) { return MELDUNGEN.gewaehlt(x.id); }) : Array.from(new Set(genannt)), fern = q.filter(function (x) { return !MELDUNGEN.erreichbar(x.id); }), ziel = q.filter(function (x) { return !fern.includes(x); });
    const aus = q.filter(function (x) { return !MELDUNGEN.gewaehlt(x.id); });
    if (aus.length) { terminalAusgabe(aus.map(function (x) { return 'feeds: ' + pfad(x) + ': source not selected'; })); return 1; }
    const t = TERMINAL_ZUSTAND, version = t.version, kette = t.kette;
    if (!ziel.length) { terminalAusgabe(alle ? 'feeds: no reachable source (local bridge required)' : fern.map(function (x) { return 'feeds: ' + pfad(x) + ': local bridge required'; })); return 1; }
    if (MELDUNGEN.laeuft()) terminalAusgabe('feeds: update already in progress, waiting');
    const r = await MELDUNGEN.aktualisieren({ erzwingen: true, quellen: ziel.map(function (x) { return x.id; }) });
    if (t.version !== version || (kette && kette.abgebrochen)) return 130;   /* ^C oder clear: Der Lauf endet im Hintergrund */
    if (r.fehler) { terminalAusgabe('feeds: ' + englisch(r.fehler)); return 1; }
    if (!MELDUNGEN.freigegeben()) { terminalAusgabe(AUS); return 1; }
    /* ohne Ergebnis: während des Abrufs abgewählt oder widerrufen */
    const e = ziel.map(function (x) { return r.ergebnisse.find(function (y) { return y.quelle === x.id; }) || { quelle: x.id, fehler: MELDUNGEN.gewaehlt(x.id) ? 'widerrufen' : 'abgewählt' }; })
      .concat(alle ? [] : fern.map(function (x) { return { quelle: x.id, fehler: 'nur mit lokaler Brücke' }; })), schlecht = e.filter(function (x) { return x.fehler; });
    const zahl = function (k) { return e.reduce(function (n, x) { return n + (x[k] || 0); }, 0); };
    terminalAusgabe(schlecht.map(function (x) { return 'feeds: ' + pfad(MELDUNGEN.quelle(x.quelle)) + ': ' + englisch(x.fehler); }).concat(
      (e.length - schlecht.length) + ' of ' + e.length + (e.length === 1 ? ' source' : ' sources') + ' updated, ' + zahl('neu') + ' new, ' + zahl('geaendert') + ' changed'));
    if (alle && fern.length) terminalAusgabe('feeds: ' + fern.length + (fern.length === 1 ? ' source requires' : ' sources require') + ' the local bridge');
    return schlecht.length ? 1 : 0;
  }
  async function befehl(args) {
    if (!['status', 'update'].includes(args[0]) || (args[0] === 'status' && args.length > 1) || args.some(function (x) { return x[0] === '-'; })) return terminalUsage('feeds status | feeds update [source]...');
    if (!MELDUNGEN.freigegeben()) { terminalAusgabe(AUS); return 1; }
    try { return args[0] === 'status' ? await status() : await update(args.slice(1)); } catch (e) { terminalAusgabe('feeds: storage error'); return 1; }
  }
  return { ANBIETER: ANBIETER, befehl: befehl, name: name, englisch: englisch, _FEHLER: FEHLER };
})();
