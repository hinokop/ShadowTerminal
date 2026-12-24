'use strict';
/* Meldungen (docs/meldungen.md): Abruf, Lesen und Zwischenspeicher der Quellen aus meldungen-quellen.js; Oberfläche: meldungen-ansicht.js.
   Ohne ausdrückliche Freigabe (freigabeSetzen) findet kein Abruf statt und es entsteht keine Datenbank.
   Grundsätze: Meldungen sind fremde, nicht vertrauenswürdige Texte und werden nur als Text übernommen, nie als HTML; kein Volltext, keine Bilder.
   Ein Ort stammt ausschließlich aus der Quelle, nie aus dem Text. Der Bestand ist ein Zwischenspeicher in eigener IndexedDB: nicht im Profil,
   nicht im Fallpaket, jederzeit neu beschaffbar. */
const MELDUNGEN = (function () {
  const DBNAME = 'fieldterminal.meldungen', EINSTELLUNG = DBNAME + '.freigabe', SPERRE = 'shadow-terminal.' + EINSTELLUNG;
  /* Beide Namen stehen in den Listen bekannter Speicherorte (profil-bild-start.js, profil-nutzlast-inventar.js); Unbekanntes hält die
     Speicherumstellung und die Bereinigung des Profils an. */
  const GRENZE = { quelle: 200, gesamt: 8000, tage: 14, takt: 15, bytes: 1048576, titel: 300, anriss: 500, punkte: 20000, details: 60, gebiet: 300, warntext: 3000, hinweis: 1500, protokoll: 500, parallel: 3 };
  const MIN = 60000, TAG = 86400000;
  const QUELLEN = MELDUNGEN_QUELLEN.map(function (q) { return Object.freeze(Object.assign({ takt: GRENZE.takt, tage: GRENZE.tage, vermerk: q.name, rechte: 'ungeprüft' }, q)); });
  const NACH_ID = new Map(QUELLEN.map(function (q) { return [q.id, q]; }));
  class MeldungFehler extends Error {}
  const fehler = function (text) { return new MeldungFehler(text); };
  let jetzt = function () { return Date.now(); };

  /* ---------- Text, Zeit, Ort ---------- */
  function kuerzen(s, n) {
    s = String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim();   /* auch Zeichen, die die Leserichtung umkehren */
    if (s.length <= n) return s;
    const schnitt = s.slice(0, n - 1), wort = schnitt.lastIndexOf(' ');
    return schnitt.slice(0, wort > n * 0.7 ? wort : n - 1).replace(/[\ud800-\udbff]$/, '') + '…';
  }
  /* HTML zu Text in einem Dokument ohne Skripte, Bilder und Netz (DOMParser); reiner Text bleibt unberührt */
  function klar(s, n) {
    s = String(s || '').slice(0, 20000);
    if (/[<&]/.test(s)) {
      const d = new DOMParser().parseFromString(s.replace(/<(?=\/?(?:p|br|div|li|dd|dt|h\d|tr)\b)/gi, ' <'), 'text/html');
      d.querySelectorAll('script,style,template,noscript,iframe').forEach(function (e) { e.remove(); });
      s = d.body ? d.body.textContent : '';
    }
    return kuerzen(s, n);
  }
  function zeit(s) {
    s = String(s || '').trim();
    if (/^\d{4}-\d\d-\d\d \d\d:\d\d/.test(s)) s = s.replace(' ', 'T') + 'Z';   /* SWPC: UTC ohne Angabe */
    s = s.replace(/ (CET|MEZ|CEST|MESZ|BST)$/, function (_, z) { return z === 'CEST' || z === 'MESZ' ? ' +0200' : ' +0100'; });   /* Zonennamen, die Date.parse nicht kennt */
    const t = s ? Date.parse(s) : NaN;
    return Number.isFinite(t) && t > 0 ? t : null;
  }
  function link(s, basis) {
    try {
      const u = new URL(String(s || '').trim(), basis);
      if (u.protocol === 'http:') u.protocol = 'https:';
      return u.protocol === 'https:' && !u.username && !u.password && u.href.length <= 2000 ? u.href : null;
    } catch (e) { return null; }
  }
  /* Kurzkennung überlanger oder fehlender GUIDs (zwei 32-Bit-Hälften; nur zur Unterscheidung innerhalb einer Quelle) */
  function streu(s) {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return '#' + (b >>> 0).toString(16).padStart(8, '0') + (a >>> 0).toString(16).padStart(8, '0');
  }
  function stelle(lon, lat) {
    if (typeof lon !== 'number' || typeof lat !== 'number' || !Number.isFinite(lon) || !Number.isFinite(lat) || Math.abs(lon) > 180 || Math.abs(lat) > 90) return null;
    return [Math.round(lon * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5];
  }
  function ring(punkte) {
    const r = punkte.map(function (p) { return Array.isArray(p) ? stelle(p[0], p[1]) : null; });
    if (r.length < 4 || r.includes(null)) return null;
    const a = r[0], z = r[r.length - 1];
    return a[0] === z[0] && a[1] === z[1] ? r : null;
  }
  /* GeoJSON (Länge, Breite) einer Warnung: alle Flächen als ein MultiPolygon; eine fehlerhafte Fläche verwirft die Geometrie, nichts wird geraten */
  function flaeche(text) {
    const g = JSON.parse(text), aus = [];
    let n = 0;
    for (const f of Array.isArray(g.features) ? g.features : []) {
      const x = f && f.geometry;
      if (!x) continue;
      const teile = x.type === 'Polygon' ? [x.coordinates] : x.type === 'MultiPolygon' ? x.coordinates : null;
      if (!Array.isArray(teile)) return null;
      for (const p of teile) {
        if (!Array.isArray(p) || !p.length) return null;
        const ringe = p.map(function (r) { if (!Array.isArray(r) || (n += r.length) > GRENZE.punkte) return null; return ring(r); });
        if (ringe.includes(null)) return null;
        aus.push(ringe);
      }
    }
    return aus.length ? { type: 'MultiPolygon', coordinates: aus } : null;
  }

  /* Amtlicher Warntext (CAP als JSON): Gebiet, Beschreibung und Verhaltenshinweis der deutschen Fassung */
  function warntext(text) {
    const d = JSON.parse(text), alle = Array.isArray(d.info) ? d.info.filter(function (x) { return x && typeof x === 'object'; }) : [];
    const i = alle.find(function (x) { return /^de(-DE)?$/i.test(x.language); }) || alle[0];
    if (!i) throw fehler('Aufbau unbekannt');
    const gebiete = Array.isArray(i.area) ? i.area.map(function (a) { return a && a.areaDesc; }).filter(Boolean).join(', ') : '';
    return { gebiet: klar(gebiete, GRENZE.gebiet), anriss: klar(i.description, GRENZE.anriss), text: klar(i.description, GRENZE.warntext), hinweis: klar(i.instruction, GRENZE.hinweis), herausgeber: klar(i.senderName, 120) };
  }

  /* ---------- Lesen je Format ---------- */
  const NS = { atom: 'http://www.w3.org/2005/Atom', rss1: 'http://purl.org/rss/1.0/', dc: 'http://purl.org/dc/elements/1.1/', geo: 'http://www.w3.org/2003/01/geo/wgs84_pos#', georss: 'http://www.georss.org/georss', gdacs: 'http://www.gdacs.org', content: 'http://purl.org/rss/1.0/modules/content/' };
  const KERN = [null, NS.atom, NS.rss1];
  function kind(el, name, ns) { return Array.from(el.children).find(function (c) { return c.localName === name && (ns ? c.namespaceURI === ns : KERN.includes(c.namespaceURI)); }) || null; }
  function wert(el, name, ns) { const k = kind(el, name, ns); return k ? k.textContent.trim() : ''; }
  /* GeoRSS und W3C-Geo: Breite, Länge */
  function ortXml(el) {
    const zahlen = function (s) { return s.trim().split(/[\s,]+/).map(function (x) { return /^[-+]?\d+(\.\d+)?$/.test(x) ? Number(x) : NaN; }); };
    const p = wert(el, 'point', NS.georss);
    if (p) { const z = zahlen(p), s = z.length === 2 ? stelle(z[1], z[0]) : null; return s ? { type: 'Point', coordinates: s } : null; }
    const poly = wert(el, 'polygon', NS.georss);
    if (poly) {
      const z = zahlen(poly), r = [];
      for (let i = 0; i + 1 < z.length; i += 2) r.push([z[i + 1], z[i]]);
      const g = z.length % 2 || z.length > 2 * GRENZE.punkte ? null : ring(r);
      return g ? { type: 'MultiPolygon', coordinates: [[g]] } : null;
    }
    const w = kind(el, 'Point', NS.geo) || el, lat = wert(w, 'lat', NS.geo), lon = wert(w, 'long', NS.geo);
    if (!lat || !lon) return null;
    const s = stelle(zahlen(lon)[0], zahlen(lat)[0]);
    return s ? { type: 'Point', coordinates: s } : null;
  }
  const STUFEN = { extreme: 'extrem', severe: 'hoch', moderate: 'mittel', minor: 'gering', red: 'hoch', orange: 'mittel', green: 'gering', kritisch: 'extrem', hoch: 'hoch', mittel: 'mittel', niedrig: 'gering' };
  function stufe(x) { return STUFEN[String(x || '').toLowerCase()] || null; }
  const SCHWERE = {   /* nur ausdrückliche Angaben der Quelle */
    USGS: function (el, titel) { const m = /^M (\d+(?:\.\d+)?)/.exec(titel); return !m ? null : m[1] >= 7 ? 'hoch' : m[1] >= 6 ? 'mittel' : 'gering'; },
    GDACS: function (el) { return stufe(wert(el, 'alertlevel', NS.gdacs)); },
    'CERT-BUND': function (el, titel) { const m = /\[(kritisch|hoch|mittel|niedrig)\]/i.exec(titel); return m ? stufe(m[1]) : null; }
  };
  function lesenXml(q, text) {
    const erstes = text.search(/<[A-Za-z]/), kopf = erstes < 0 ? text : text.slice(0, erstes);
    if (/<!(DOCTYPE|ENTITY)/i.test(kopf)) throw fehler('Dokumenttyp abgewiesen');
    const d = new DOMParser().parseFromString(text.replace(/^[\ufeff\s]+/, ''), 'application/xml');
    if (d.getElementsByTagNameNS('*', 'parsererror').length) throw fehler('XML fehlerhaft');
    if (!['rss', 'feed', 'RDF'].includes(d.documentElement.localName)) throw fehler('kein RSS oder Atom');
    return Array.from(d.querySelectorAll('item, entry')).filter(function (e) { return KERN.includes(e.namespaceURI); }).map(function (el) {
      const titel = klar(wert(el, 'title'), GRENZE.titel), guid = wert(el, 'guid') || wert(el, 'id');
      const alle = Array.from(el.children).filter(function (c) { return c.localName === 'link' && KERN.includes(c.namespaceURI); });
      const alt = alle.find(function (c) { return !c.hasAttribute('href') && c.textContent.trim(); }) || alle.find(function (c) { return c.hasAttribute('href') && ['', 'alternate'].includes(c.getAttribute('rel') || ''); });
      const g = kind(el, 'guid'), ziel = alt ? link(alt.getAttribute('href') || alt.textContent, q.url) : g && g.getAttribute('isPermaLink') !== 'false' ? link(guid, q.url) : null;
      return { id: guid || ziel, titel: titel, anriss: wert(el, 'description') || wert(el, 'summary') || wert(el, 'encoded', NS.content) || wert(el, 'content'), link: ziel,
        zeit: zeit((q.id === 'GDACS' && wert(el, 'datemodified', NS.gdacs)) || wert(el, 'pubDate') || wert(el, 'date', NS.dc) || wert(el, 'published') || wert(el, 'updated')), geo: ortXml(el), schwere: SCHWERE[q.id] ? SCHWERE[q.id](el, titel) : null };
    });
  }
  function liste(text) { const x = JSON.parse(text); if (!Array.isArray(x)) throw fehler('Aufbau unbekannt'); return x.filter(function (e) { return e && typeof e === 'object'; }); }
  function lesenNina(q, text) {
    return liste(text).filter(function (e) { return e.type !== 'Cancel' && typeof e.id === 'string'; }).map(function (e) {
      return { id: e.id, titel: klar(e.i18nTitle && (e.i18nTitle.de || e.i18nTitle.en), GRENZE.titel), anriss: '', link: link('https://warnung.bund.de/meldungen/' + encodeURIComponent(e.id)), zeit: zeit(e.startDate), bis: zeit(e.expiresDate),
        schwere: stufe(e.severity), version: String(e.version || ''), geo: null };
    });
  }
  function lesenSwpc(q, text) {
    return liste(text).map(function (e) {
      const m = String(e.message || ''), k = /^\s*((?:EXTENDED |CONTINUED |CANCEL )?(?:ALERT|WARNING|WATCH|SUMMARY)): *(.+)$/m.exec(m), s = /NOAA Scale: *[GRS]([1-5])/i.exec(m);
      return { id: e.product_id + ' ' + e.issue_datetime, titel: klar(k ? k[1] + ': ' + k[2] : '', GRENZE.titel), anriss: k ? m.slice(k.index + k[0].length) : m, link: 'https://www.swpc.noaa.gov/products/alerts-watches-and-warnings', zeit: zeit(e.issue_datetime),
        schwere: s ? ['gering', 'mittel', 'hoch', 'extrem', 'extrem'][s[1] - 1] : null, geo: null };
    });
  }
  function lesenAa(q, text) {
    const r = JSON.parse(text).response;
    if (!r || typeof r !== 'object') throw fehler('Aufbau unbekannt');
    return Object.keys(r).filter(function (k) { return /^\d+$/.test(k) && r[k] && typeof r[k] === 'object'; }).map(function (k) {
      const e = r[k], art = e.warning || e.situationWarning ? 'Reisewarnung' : e.partialWarning || e.situationPartWarning ? 'Teilreisewarnung' : '';
      return { id: k, titel: klar(e.title, GRENZE.titel), anriss: art, link: 'https://www.auswaertiges-amt.de/de/ReiseUndSicherheit', zeit: Number.isFinite(e.lastModified) ? e.lastModified * 1000 : null, land: /^[A-Z]{2}$/.test(e.countryCode) ? e.countryCode : null,
        schwere: art === 'Reisewarnung' ? 'hoch' : art ? 'mittel' : null, geo: null };
    });
  }
  const LESER = { xml: lesenXml, nina: lesenNina, swpc: lesenSwpc, aa: lesenAa };
  /* Ergebnis: gültige Einträge ohne Doppelte, neueste zuerst, höchstens GRENZE.quelle (erst danach wird der Anriss bereinigt);
     verworfen zählt Einträge ohne Titel */
  function lesen(q, text) {
    let roh;
    try { roh = LESER[q.format](q, text); } catch (e) { throw e instanceof MeldungFehler ? e : fehler('Inhalt nicht lesbar'); }
    const gut = new Map();
    let verworfen = 0;
    for (const m of roh) {
      if (!m.titel) { verworfen++; continue; }
      let id = String(m.id || '').trim();
      if (!id || id.length > 200) id = streu(id || m.titel + '\n' + (m.zeit || ''));
      const alt = gut.get(id);
      if (!alt || (m.zeit || 0) > (alt.zeit || 0)) gut.set(id, Object.assign(m, { id: id }));
    }
    const eintraege = Array.from(gut.values()).sort(function (a, b) { return (b.zeit || Infinity) - (a.zeit || Infinity) || 0; }).slice(0, GRENZE.quelle);
    eintraege.forEach(function (m) { m.anriss = klar(m.anriss, GRENZE.anriss); });
    return { eintraege: eintraege, verworfen: verworfen };
  }

  /* ---------- Freigabe und Auswahl (nur dieser Browser, wie der Eingang der Ablage) ---------- */
  function einstellung() {
    try {
      const x = JSON.parse(localStorage.getItem(EINSTELLUNG) || 'null');
      return { freigabe: !!x && x.freigabe === true, wahl: x && x.wahl && typeof x.wahl === 'object' ? x.wahl : {}, karte: x && x.karte && typeof x.karte === 'object' ? x.karte : {} };
    } catch (e) { return { freigabe: false, wahl: {}, karte: {} }; }
  }
  function einstellungSichern(x) { localStorage.setItem(EINSTELLUNG, JSON.stringify(x)); }
  function freigegeben() { return einstellung().freigabe; }
  function gewaehlt(q, e) { const w = (e || einstellung()).wahl; return typeof w[q.id] === 'boolean' ? w[q.id] : !q.aus; }

  /* ---------- Speicher ---------- */
  let db = null;
  function oeffnen() {
    if (!db) db = new Promise(function (ok, nein) {
      const r = indexedDB.open(DBNAME, 1);
      r.onupgradeneeded = function () {
        const m = r.result.createObjectStore('meldungen', { keyPath: 'k' });
        m.createIndex('quelle', 'quelle'); m.createIndex('zeit', 'zeit');
        r.result.createObjectStore('quellen', { keyPath: 'id' }); r.result.createObjectStore('protokoll', { autoIncrement: true });
      };
      r.onsuccess = function () { r.result.onversionchange = r.result.onclose = function () { r.result.close(); db = null; }; ok(r.result); };
      r.onerror = r.onblocked = function () { db = null; nein(r.error || fehler('Speicher blockiert')); };
    });
    return db;
  }
  const anf = function (r) { return new Promise(function (ok, nein) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { nein(r.error); }; }); };
  /* fn arbeitet ausschließlich mit Anfragen dieser Transaktion; ein Fehler nimmt alles zurück */
  async function tx(modus, stores, fn) {
    const d = await oeffnen(), t = d.transaction(stores, modus), ende = new Promise(function (ok, nein) { t.oncomplete = ok; t.onabort = t.onerror = function () { nein(t.error || fehler('Speichern abgebrochen')); }; });
    ende.catch(function () {});
    let x;
    try { x = await fn(function (n) { return t.objectStore(n); }); } catch (e) { try { t.abort(); } catch (y) { /* bereits beendet */ } throw e; }
    await ende;
    return x;
  }
  async function vorhanden() { return !indexedDB.databases || (await indexedDB.databases()).some(function (d) { return d.name === DBNAME; }); }
  function ereignis(s, e) {
    s.add(e);
    const z = s.count();
    z.onsuccess = function () {
      let zuviel = z.result - GRENZE.protokoll;
      if (zuviel > 0) s.openCursor().onsuccess = function (ev) { const c = ev.target.result; if (c && zuviel-- > 0) { c.delete(); c.continue(); } };
    };
  }
  const INHALT = ['titel', 'link', 'bis', 'schwere', 'version', 'land'];
  /* Abrufergebnis einer Quelle in einem Zug übernehmen: neue und geänderte Einträge, beendete Warnungen, Aufbewahrung, Zustand, Protokoll */
  function uebernehmen(q, gelesen, abruf, ms) {
    return tx('readwrite', ['meldungen', 'quellen', 'protokoll'], async function (s) {
      const M = s('meldungen'), bestand = new Map((await anf(M.index('quelle').getAll(q.id))).map(function (m) { return [m.id, m]; })), warnung = q.format === 'nina', grenze = jetzt() - q.tage * TAG;
      let neu = 0, geaendert = 0;
      const offen = [], drin = new Set();
      for (const e of gelesen.eintraege) {
        const alt = bestand.get(e.id), zeitpunkt = Math.min(e.zeit || (alt ? alt.zeit : abruf), abruf);   /* Zukunftsdaten stehen nicht dauerhaft oben */
        if (!warnung && zeitpunkt < grenze) continue;
        drin.add(e.id);
        const anders = !alt || alt.beendet || (e.zeit && e.zeit !== alt.veroeffentlicht) || INHALT.some(function (k) { return (alt[k] || null) !== (e[k] || null); }) || (!warnung && alt.anriss !== e.anriss) || (!warnung && JSON.stringify(alt.geo) !== JSON.stringify(e.geo));
        const m = anders ? { k: q.id + '|' + e.id, quelle: q.id, thema: q.thema, id: e.id, titel: e.titel, anriss: warnung && alt ? alt.anriss : e.anriss, link: e.link, veroeffentlicht: e.zeit, zeit: zeitpunkt, erst: alt ? alt.erst : abruf, abruf: abruf, geo: warnung ? (alt ? alt.geo : null) : e.geo,
          schwere: e.schwere || null, bis: e.bis || null, beendet: null, version: e.version || null, land: e.land || null, geoVersion: alt ? alt.geoVersion : null,
          gebiet: alt ? alt.gebiet || '' : '', text: alt ? alt.text || '' : '', hinweis: alt ? alt.hinweis || '' : '', herausgeber: alt ? alt.herausgeber || '' : '' } : alt;
        if (anders) { M.put(m); if (alt) geaendert++; else neu++; }
        bestand.set(e.id, m);
        if (warnung && q.details && m.geoVersion !== m.version) offen.push(m.id);
      }
      for (const m of bestand.values()) {
        if (warnung && !drin.has(m.id) && !m.beendet) { m.beendet = abruf; M.put(m); }   /* die Liste ist vollständig: was fehlt, gilt nicht mehr */
        if ((warnung ? m.beendet || Infinity : m.zeit) < grenze) { M.delete(m.k); bestand.delete(m.id); }
      }
      const rest = Array.from(bestand.values()).sort(function (a, b) { return (a.beendet ? 1 : 0) - (b.beendet ? 1 : 0) || b.zeit - a.zeit; });
      for (const m of rest.slice(GRENZE.quelle)) M.delete(m.k);
      s('quellen').put({ id: q.id, versuch: abruf, erfolg: abruf, fehler: null, folge: 0, naechst: abruf + q.takt * MIN, anzahl: Math.min(rest.length, GRENZE.quelle) });
      ereignis(s('protokoll'), { t: abruf, quelle: q.id, ergebnis: 'ok', neu: neu, geaendert: geaendert, verworfen: gelesen.verworfen, ms: ms });
      return { neu: neu, geaendert: geaendert, offen: offen };
    });
  }
  function fehlschlag(q, text, t, ms) {
    return tx('readwrite', ['quellen', 'protokoll'], async function (s) {
      const alt = await anf(s('quellen').get(q.id)) || { id: q.id, erfolg: null, anzahl: 0, folge: 0 }, folge = alt.folge + 1;
      s('quellen').put(Object.assign(alt, { versuch: t, fehler: text, folge: folge, naechst: t + Math.min(Math.max(q.takt, 5) * Math.pow(2, Math.min(folge, 6)), Math.max(120, q.takt)) * MIN }));
      ereignis(s('protokoll'), { t: t, quelle: q.id, ergebnis: text, neu: 0, geaendert: 0, verworfen: 0, ms: ms });
    });
  }
  function gesamtgrenze() {
    return tx('readwrite', ['meldungen'], async function (s) {
      let zuviel = await anf(s('meldungen').count()) - GRENZE.gesamt;
      if (zuviel <= 0) return;
      await new Promise(function (ok, nein) {
        const c = s('meldungen').index('zeit').openCursor();
        c.onerror = function () { nein(c.error); };
        c.onsuccess = function () { if (c.result && zuviel-- > 0) { c.result.delete(); c.result.continue(); } else ok(); };
      });
    });
  }

  /* ---------- Abruf ---------- */
  function sitzung() { return typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !document.body.classList.contains('locked') && !Zugang.beendet(); }
  function erreichbar(q) { return !!terminalBrueckenAdresse() || !!q.direkt; }
  /* Ohne Brücke nur Quellen, deren Server jede Herkunft zulässt; dieselben Grenzen wie dort */
  async function direkt(q) {
    const ab = new AbortController(), uhr = setTimeout(function () { ab.abort(); }, 15000);
    try {
      const r = await fetch(q.url, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache', signal: ab.signal });
      if (!r.ok) throw fehler('Server meldet ' + r.status);
      const leser = r.body.getReader(), teile = [];
      let n = 0;
      for (;;) {
        const x = await leser.read();
        if (x.done) break;
        n += x.value.length;
        if (n > GRENZE.bytes) { ab.abort(); throw fehler('Antwort zu groß'); }
        teile.push(x.value);
      }
      const roh = new Uint8Array(await new Blob(teile).arrayBuffer()), kopf = new TextDecoder('latin1').decode(roh.slice(0, 300));
      const name = (/charset=["']?([\w.-]+)/i.exec(r.headers.get('Content-Type') || '') || /^\s*<\?xml[^>]*encoding=["']([\w.-]+)/.exec(kopf) || [0, 'utf-8'])[1];
      let deuter; try { deuter = new TextDecoder(name); } catch (e) { deuter = new TextDecoder(); }
      return deuter.decode(roh);
    } catch (e) { throw e instanceof MeldungFehler ? e : fehler(ab.signal.aborted ? 'Zeitüberschreitung' : 'Keine Verbindung'); }
    finally { clearTimeout(uhr); }
  }
  async function holen(q, detail, eintrag) {
    if (!terminalBrueckenAdresse()) { if (!q.direkt || detail) throw fehler('nur mit lokaler Brücke'); return direkt(q); }
    const a = await terminalBrueckeSenden(detail ? { op: 'feed', id: q.id, detail: detail, entry: eintrag } : { op: 'feed', id: q.id });
    if (!a || a.error || typeof a.text !== 'string') throw fehler(a && a.error || 'Keine Antwort');
    return a.text;
  }
  const pause = function () { return new Promise(function (ok) { setTimeout(ok, 0); }); };
  let lauf = null;
  /* Fläche und Text neuer oder geänderter Warnungen; was nicht mehr in diesen Lauf passt oder scheitert, folgt beim nächsten */
  async function einzelheiten(q, ids, gilt) {
    const teil = async function (art, id, lese) {   /* unlesbar gilt als erledigt (leer), ein Ausfall nicht */
      try { return { da: true, x: lese(await holen(q, art, id)) }; } catch (e) { return { da: e instanceof SyntaxError || e instanceof TypeError || e.message === 'Aufbau unbekannt', x: null }; }
    };
    for (const id of ids.slice(0, GRENZE.details)) {
      const g = await teil('geo', id, flaeche);
      if (!gilt()) return;
      const t = await teil('text', id, warntext);
      if (!gilt()) return;
      await tx('readwrite', ['meldungen'], async function (s) {
        const m = await anf(s('meldungen').get(q.id + '|' + id));
        if (m) s('meldungen').put(Object.assign(m, g.da ? { geo: g.x } : {}, t.x || {}, g.da && t.da ? { geoVersion: m.version } : {}));
      });
      await pause();
    }
  }
  async function eine(q, gilt) {
    const t0 = performance.now(), ms = function () { return Math.round(performance.now() - t0); };
    let text;
    try {
      text = await holen(q);
      if (!gilt()) return null;
      await pause();
      const r = await uebernehmen(q, lesen(q, text), jetzt(), ms());
      if (r.offen.length) await einzelheiten(q, r.offen, gilt);
      return { quelle: q.id, neu: r.neu, geaendert: r.geaendert };
    } catch (e) {
      if (!gilt()) return null;
      const grund = e instanceof MeldungFehler ? e.message : 'Speichern fehlgeschlagen';
      await fehlschlag(q, grund, jetzt(), ms());
      return { quelle: q.id, fehler: grund };
    }
  }
  /* Ein Lauf über alle fälligen (erzwingen: alle) ausgewählten Quellen; über alle Fenster nur einer zugleich. opt.quellen: Kennungen */
  async function aktualisieren(opt) {
    opt = opt || {};
    if (!freigegeben()) return { fehler: 'nicht freigegeben' };
    if (!sitzung()) return { fehler: 'keine Sitzung' };
    if (lauf) return lauf.ende;
    const l = lauf = { gilt: true };
    const gilt = function () { return l.gilt && freigegeben() && sitzung(); };
    l.ende = navigator.locks.request(SPERRE, { ifAvailable: true }, async function (sperre) {
      if (!sperre) return { fehler: 'läuft in einem anderen Fenster' };
      const e = einstellung(), stand = new Map((await tx('readonly', ['quellen'], function (s) { return anf(s('quellen').getAll()); })).map(function (x) { return [x.id, x]; })), t = jetzt();
      const dran = QUELLEN.filter(function (q) { return (opt.quellen ? opt.quellen.includes(q.id) : gewaehlt(q, e)) && erreichbar(q) && (opt.erzwingen || !(stand.get(q.id) && stand.get(q.id).naechst > t && stand.get(q.id).versuch <= t)); });
      const aus = [], arbeiter = async function () { while (dran.length && gilt()) { const r = await eine(dran.shift(), gilt); if (r) aus.push(r); await pause(); } };
      await Promise.all(Array.from({ length: GRENZE.parallel }, arbeiter));
      if (aus.length) { await gesamtgrenze(); document.dispatchEvent(new CustomEvent('meldungen')); }
      return { ergebnisse: aus };
    }).catch(function (e) { return { fehler: e instanceof MeldungFehler ? e.message : 'Speicher nicht verfügbar' }; }).finally(function () { if (lauf === l) lauf = null; });
    return l.ende;
  }
  /* Takt: kurz nach der Anmeldung und danach jede Minute prüfen, was fällig ist; nur mit Freigabe, sichtbarem Fenster und offener Sitzung */
  let takt = true, geprueft = 0, offen = false;
  function takten() {
    const s = takt && sitzung();
    if (s && !offen) geprueft = 0;
    offen = s;
    if (!s || document.visibilityState !== 'visible' || Date.now() - geprueft < MIN || !freigegeben()) return;
    geprueft = Date.now();
    void aktualisieren();
  }
  setInterval(takten, 3000);
  document.addEventListener('visibilitychange', takten);

  return {
    GRENZE: GRENZE, QUELLEN: QUELLEN, lesen: lesen, flaeche: flaeche, warntext: warntext, aktualisieren: aktualisieren, freigegeben: freigegeben,
    quelle: function (id) { return NACH_ID.get(id) || null; },
    gewaehlt: function (id) { const q = NACH_ID.get(id); return !!q && gewaehlt(q); },
    erreichbar: function (id) { const q = NACH_ID.get(id); return !!q && erreichbar(q); },
    /* false beendet einen laufenden Abruf vor dem nächsten Schreiben; der Bestand bleibt lesbar */
    freigabeSetzen: function (an) { const e = einstellung(); e.freigabe = an === true; einstellungSichern(e); if (!e.freigabe && lauf) lauf.gilt = false; },
    waehlen: function (id, an) { const q = NACH_ID.get(id); if (!q) return; const e = einstellung(); e.wahl[id] = !!an; einstellungSichern(e); },
    /* Kartenebenen: Warnungen anfangs an, weltweite Naturereignisse aus (Entscheidung Shadow 24.12.2026) */
    karte: function (thema) { const w = einstellung().karte[thema]; return typeof w === 'boolean' ? w : thema === 'warnung'; },
    karteSetzen: function (thema, an) { const e = einstellung(); e.karte[thema] = !!an; einstellungSichern(e); },
    laeuft: function () { return !!lauf; },
    hole: async function (k) { return await vorhanden() ? tx('readonly', ['meldungen'], function (s) { return anf(s('meldungen').get(k)); }) : undefined; },
    /* filter: thema, quelle, region (der Quelle), seit (ms), text, aktiv (nur geltende Warnungen), gewaehlt (nur ausgewählte
       Quellen), ort (nur mit Ort), max; neueste zuerst. zusammen: dieselbe Adresse
       aus mehreren Quellen als ein Eintrag, die übrigen Quellen in auch */
    liste: async function (filter) {
      const f = filter || {}, such = String(f.text || '').toLowerCase().split(/\s+/).filter(Boolean), t = jetzt(), aus = [], nachLink = new Map(), e = einstellung();
      if (!(await vorhanden())) return aus;
      await tx('readonly', ['meldungen'], function (s) {
        return new Promise(function (ok, nein) {
          const c = s('meldungen').index('zeit').openCursor(f.seit ? IDBKeyRange.lowerBound(f.seit) : null, 'prev');
          c.onerror = function () { nein(c.error); };
          c.onsuccess = function () {
            const z = c.result;
            if (!z || aus.length >= (f.max || 100)) { ok(); return; }
            const m = z.value;
            const heu = such.length ? (m.titel + ' ' + m.anriss + ' ' + (m.gebiet || '')).toLowerCase() : '';
            if ((!f.ort || m.geo) && (!f.gewaehlt || (NACH_ID.has(m.quelle) && gewaehlt(NACH_ID.get(m.quelle), e))) && (!f.thema || m.thema === f.thema) && (!f.quelle || m.quelle === f.quelle) && (!f.region || (NACH_ID.get(m.quelle) || {}).region === f.region) && (!f.aktiv || (!m.beendet && (!m.bis || m.bis > t))) && such.every(function (w) { return heu.includes(w); })) {
              const gleich = f.zusammen && m.link ? nachLink.get(m.link) : null;
              if (gleich && gleich.quelle !== m.quelle) { if (!gleich.auch.includes(m.quelle)) gleich.auch.push(m.quelle); }
              else { m.auch = []; if (m.link) nachLink.set(m.link, m); aus.push(m); }
            }
            z.continue();
          };
        });
      });
      return aus;
    },
    stand: async function () { return await vorhanden() ? tx('readonly', ['quellen'], function (s) { return anf(s('quellen').getAll()); }) : []; },
    protokoll: async function () { return await vorhanden() ? tx('readonly', ['protokoll'], function (s) { return anf(s('protokoll').getAll()); }) : []; },
    leeren: async function () { if (lauf) { lauf.gilt = false; await lauf.ende; } if (await vorhanden()) await tx('readwrite', ['meldungen', 'quellen', 'protokoll'], function (s) { s('meldungen').clear(); s('quellen').clear(); s('protokoll').clear(); }); },
    _takt: function (an) { takt = an; },   /* nur für Tests */
    _uhr: function (fn) { jetzt = fn || function () { return Date.now(); }; }   /* nur für Tests */
  };
})();
