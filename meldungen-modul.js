'use strict';
/* Meldungen (docs/meldungen.md): Abruf, Lesen und Zwischenspeicher der Quellen aus meldungen-quellen.js; Oberfläche: meldungen-ansicht.js.
   Ohne ausdrückliche Freigabe (freigabeSetzen) findet kein Abruf statt und es entsteht keine Datenbank.
   Grundsätze: Meldungen sind fremde, nicht vertrauenswürdige Texte und werden nur als Text übernommen, nie als HTML; kein Volltext, keine Bilder.
   Der gespeicherte Ort stammt ausschließlich aus der Quelle, nie aus dem Text. Der Bestand ist ein Zwischenspeicher in eigener IndexedDB: nicht im Profil,
   nicht im Fallpaket, jederzeit neu beschaffbar. */
const MELDUNGEN = (function () {
  const DBNAME = 'fieldterminal.meldungen', EINSTELLUNG = DBNAME + '.freigabe', REV = DBNAME + '.rev', SPERRE = 'shadow-terminal.' + EINSTELLUNG;
  /* DBNAME, EINSTELLUNG und REV stehen in den Listen bekannter Speicherorte (profil-bild-start.js, profil-nutzlast-inventar.js); Unbekanntes hält die
     Speicherumstellung und die Bereinigung des Profils an. */
  const GRENZE = { quelle: 200, gesamt: 8000, tage: 14, takt: 15, bytes: 1048576, titel: 300, anriss: 500, punkte: 20000, warnungen: 2000, details: 60, gebiet: 300, warntext: 3000, hinweis: 1500, protokoll: 500, parallel: 3 };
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
  /* GeoJSON (Länge, Breite) einer Warnung: alle Flächen als ein MultiPolygon; null nur bei ausdrücklich leerer Liste oder geometry: null. Alles Unerwartete ist
     ein Fehler und keine Aussage "ohne Fläche"; nichts wird geraten */
  function flaeche(text) {
    const g = JSON.parse(text), aus = [];
    if (!g || !Array.isArray(g.features)) throw fehler('Aufbau unbekannt');
    let n = 0;
    for (const f of g.features) {
      if (!f || f.type !== 'Feature' || f.geometry === undefined) throw fehler('Aufbau unbekannt');
      const x = f.geometry;
      if (x === null) continue;   /* GeoJSON: ausdrücklich ohne Ort */
      const teile = x.type === 'Polygon' ? [x.coordinates] : x.type === 'MultiPolygon' ? x.coordinates : null;
      if (!Array.isArray(teile)) throw fehler('Aufbau unbekannt');
      for (const p of teile) {
        if (!Array.isArray(p) || !p.length) throw fehler('Aufbau unbekannt');
        const ringe = p.map(function (r) { if (!Array.isArray(r) || (n += r.length) > GRENZE.punkte) return null; return ring(r); });
        if (ringe.includes(null)) throw fehler('Aufbau unbekannt');
        aus.push(ringe);
      }
    }
    return aus.length ? { type: 'MultiPolygon', coordinates: aus } : null;
  }

  /* Amtlicher Warntext (CAP als JSON): Gebiet, Beschreibung und Verhaltenshinweis der deutschen Fassung */
  function warntext(text) {
    const d = JSON.parse(text), wort = function (x) { return typeof x === 'string' && !!x.trim(); }, leer = function (x) { return x === undefined || x === null; };
    const gut = function (i) {
      return !!i && typeof i === 'object' && ['headline', 'event', 'description'].some(function (k) { return wort(i[k]); }) &&
        ['language', 'headline', 'event', 'description', 'instruction', 'senderName'].every(function (k) { return leer(i[k]) || typeof i[k] === 'string'; }) &&
        (leer(i.area) || (Array.isArray(i.area) && i.area.every(function (a) { return !!a && typeof a === 'object' && (leer(a.areaDesc) || typeof a.areaDesc === 'string'); })));
    };
    if (!d || !Array.isArray(d.info) || !d.info.length || !d.info.every(gut)) throw fehler('Aufbau unbekannt');
    const i = d.info.find(function (x) { return /^de(-DE)?$/i.test(x.language || ''); }) || d.info[0];
    const gebiete = (i.area || []).map(function (a) { return a.areaDesc; }).filter(Boolean).join(', ');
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
    const x = zahlen(lon), y = zahlen(lat), s = x.length === 1 && y.length === 1 ? stelle(x[0], y[0]) : null;
    return s ? { type: 'Point', coordinates: s } : null;
  }
  const STUFEN = { extreme: 'extrem', severe: 'hoch', moderate: 'mittel', minor: 'gering', red: 'hoch', orange: 'mittel', green: 'gering', kritisch: 'extrem', hoch: 'hoch', mittel: 'mittel', niedrig: 'gering' };
  function stufe(x) { const k = String(x || '').toLowerCase(); return Object.prototype.hasOwnProperty.call(STUFEN, k) ? STUFEN[k] : null; }
  const SCHWERE = {   /* nur ausdrückliche Angaben der Quelle */
    USGS: function (el, titel) { const m = /^M (\d+(?:\.\d+)?)/.exec(titel); return !m ? null : m[1] >= 7 ? 'hoch' : m[1] >= 6 ? 'mittel' : 'gering'; },
    GDACS: function (el) { return stufe(wert(el, 'alertlevel', NS.gdacs)); },
    'CERT-BUND': function (el, titel) { const m = /\[(kritisch|hoch|mittel|niedrig)\]/i.exec(titel); return m ? stufe(m[1]) : null; }
  };
  /* Video- oder Tondatei eines Beitrags. Abspielbar ist nur, was der Anbieter im Feed ausdrücklich als Anlage mit Medientyp nennt (RSS enclosure,
     Atom rel="enclosure", Media RSS) und was auf einem seiner in der Quellenliste genannten Medienserver liegt; von mehreren die kleinste bekannte.
     Bei Quellen mit youtube zählt stattdessen die Kennung des Videos, wenn es vom genannten Kanal stammt.
     Sonst höchstens ein Hinweis, der nur den Server nennt: Anlage auf fremdem Server, oder der Beitrag ist nach seiner Adresse eine Videoseite. */
  /* Map, kein Objekt: Der Typ kommt aus dem Feed, und "constructor" träfe sonst eine geerbte Funktion, an der das Speichern der ganzen Quelle scheitert */
  const MEDIENTYP = new Map([['video/mp4', 'video'], ['video/webm', 'video'], ['audio/mpeg', 'audio'], ['audio/mp4', 'audio'], ['audio/aac', 'audio'], ['audio/ogg', 'audio']]);
  const MRSS = 'http://search.yahoo.com/mrss/';
  function medienUrl(q, s) {
    const u = typeof s === 'string' ? link(s) : null, x = u && new URL(u);
    if (!x || x.port || !(q.medien || []).includes(x.hostname)) return null;
    x.hash = '';
    return x.href;
  }
  const YT = 'http://www.youtube.com/xml/schemas/2015', YTKENNUNG = /^[A-Za-z0-9_-]{11}$/;
  function mediumXml(el, q, ziel) {
    if (q.youtube) { const v = wert(el, 'videoId', YT); return YTKENNUNG.test(v) && wert(el, 'channelId', YT) === q.youtube ? { art: 'video', yt: v } : null; }
    const anlagen = Array.from(el.children).filter(function (c) { return KERN.includes(c.namespaceURI) && (c.localName === 'enclosure' || (c.localName === 'link' && c.getAttribute('rel') === 'enclosure')); })
      .concat(Array.from(el.getElementsByTagNameNS(MRSS, 'content'))).slice(0, 20).map(function (c) {
        const mime = String(c.getAttribute('type') || '').split(';')[0].trim().toLowerCase(), b = Number(c.getAttribute('length') || c.getAttribute('fileSize'));
        return { mime: mime, art: MEDIENTYP.get(mime) || null, grob: (/^(video|audio)\//.exec(mime) || [])[1], url: medienUrl(q, c.getAttribute('url') || c.getAttribute('href')), ort: link(c.getAttribute('url') || c.getAttribute('href')), bytes: Number.isSafeInteger(b) && b > 0 && b < 2e10 ? b : null };
      });
    const gut = anlagen.filter(function (a) { return a.art && a.url; }).sort(function (a, b) { return (a.bytes || Infinity) - (b.bytes || Infinity) || 0; })[0];
    if (gut) return { art: gut.art, url: gut.url, mime: gut.mime, bytes: gut.bytes };
    const fremd = anlagen.find(function (a) { return a.grob; }), z = ziel && new URL(ziel);
    return fremd ? { art: fremd.grob, host: fremd.ort ? new URL(fremd.ort).host.slice(0, 200) : null } : z && (q.videoseiten || []).includes(z.hostname) && /\/videos?\/|\/video-\d+\.html$/.test(z.pathname) ? { art: 'video' } : null;
  }
  /* Für die Anzeige, aus dem Bestand erneut gegen die heutige Quellenliste geprüft: { art, url, host, mime, bytes }, { art, yt } oder { art, hinweis, host } */
  function medium(m) {
    const q = m && NACH_ID.get(m.quelle), x = q && m.medium;
    if (!x || !['video', 'audio'].includes(x.art)) return null;
    if (x.yt) return q.youtube && x.art === 'video' && typeof x.yt === 'string' && YTKENNUNG.test(x.yt) ? { art: 'video', yt: x.yt } : null;
    const url = x.url ? medienUrl(q, x.url) : null;
    return url && MEDIENTYP.get(x.mime) === x.art ? { art: x.art, url: url, host: new URL(url).hostname, mime: x.mime, bytes: Number.isSafeInteger(x.bytes) ? x.bytes : null } : { art: x.art, hinweis: true, host: typeof x.host === 'string' && /^[a-z0-9.-]+(:\d+)?$/.test(x.host) ? x.host : null };
  }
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
        zeit: zeit((q.id === 'GDACS' && wert(el, 'datemodified', NS.gdacs)) || wert(el, 'pubDate') || wert(el, 'date', NS.dc) || wert(el, 'published') || wert(el, 'updated')), geo: ortXml(el), schwere: SCHWERE[q.id] ? SCHWERE[q.id](el, titel) : null, medium: mediumXml(el, q, ziel) };
    });
  }
  function liste(text) { const x = JSON.parse(text); if (!Array.isArray(x)) throw fehler('Aufbau unbekannt'); return x.filter(function (e) { return e && typeof e === 'object'; }); }
  /* Warnliste von NINA. Nur eine lückenlos lesbare Liste belegt durch Fehlen, dass eine Warnung nicht mehr gilt. Unlesbare Einträge zählen als
     Lücke (die lesbaren gelten trotzdem, damit eine neue Warnung nicht an einer fremden Störung scheitert); ohne einen einzigen lesbaren
     Eintrag ist es keine Warnliste. Dieselbe Kennung zweimal mit verschiedenem Inhalt (auch Warnung und Aufhebung) ist ein Widerspruch und damit
     eine Lücke; die Warnung gilt weiter, in der höchsten genannten Stufe. Eine eindeutige Aufhebung beendet nur die Warnung mit genau ihrer Kennung. */
  const WARNKENNUNG = /^[A-Za-z0-9][A-Za-z0-9._-]{0,159}$/;
  function lesenNina(q, text) {
    const roh = JSON.parse(text);
    if (!Array.isArray(roh)) throw fehler('Aufbau unbekannt');
    const leer = function (x) { return x === undefined || x === null; }, wort = function (x) { return typeof x === 'string' && !!x.trim(); };
    const art = function (e) { return e.type.toLowerCase(); }, titel = function (e) { return klar(wort(e.i18nTitle.de) ? e.i18nTitle.de : e.i18nTitle.en, GRENZE.titel); };
    const gueltig = function (e) {
      if (!e || typeof e !== 'object' || !wort(e.id) || !WARNKENNUNG.test(e.id) || !wort(e.type) || !wort(e.startDate) || !zeit(e.startDate)) return false;
      if (!leer(e.expiresDate) && !(wort(e.expiresDate) && zeit(e.expiresDate))) return false;
      if (!(leer(e.version) || Number.isFinite(e.version) || typeof e.version === 'string') || !(leer(e.severity) || typeof e.severity === 'string')) return false;
      if (art(e) === 'cancel') return true;
      const t = e.i18nTitle;
      return ['alert', 'update'].includes(art(e)) && !!t && typeof t === 'object' && [t.de, t.en].every(function (x) { return leer(x) || typeof x === 'string'; }) && !!titel(e);
    };
    const nach = new Map(), unklar = new Set();
    let luecke = 0;
    for (const e of roh) {
      /* Ein unbrauchbarer Eintrag macht seine Kennung mehrdeutig: Eine Aufhebung daneben ist dann nicht eindeutig */
      if (!gueltig(e)) { luecke++; if (e && typeof e.id === 'string') unklar.add(e.id.trim()); continue; }
      const gruppe = nach.get(e.id), form = JSON.stringify(e);
      if (!gruppe) nach.set(e.id, [e]);
      else if (!gruppe.some(function (x) { return JSON.stringify(x) === form; })) { gruppe.push(e); luecke++; }
    }
    if (roh.length && !nach.size) throw fehler('Aufbau unbekannt');
    const rang = ['gering', 'mittel', 'hoch', 'extrem'], aufgehoben = [], aus = [];
    nach.forEach(function (gruppe, id) {
      const w = gruppe.filter(function (e) { return art(e) !== 'cancel'; }).sort(function (x, y) { return rang.indexOf(stufe(y.severity)) - rang.indexOf(stufe(x.severity)) || zeit(y.startDate) - zeit(x.startDate); });
      if (!w.length) { if (gruppe.length === 1 && !unklar.has(id)) aufgehoben.push(id); return; }
      const e = w[0];
      aus.push({ id: id, titel: titel(e), anriss: '', link: link('https://warnung.bund.de/meldungen/' + encodeURIComponent(id)), zeit: zeit(e.startDate), bis: zeit(e.expiresDate),
        schwere: stufe(e.severity), version: leer(e.version) || e.version === '' ? 'ohne ' + e.startDate : String(e.version), geo: null });
    });
    return { luecke: luecke, aufgehoben: aufgehoben, liste: aus };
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
     verworfen zählt Einträge ohne Titel. vollstaendig (nur Warnlisten): keine Lücke, nichts gekappt */
  function lesen(q, text) {
    let roh;
    try { roh = LESER[q.format](q, text); } catch (e) { throw e instanceof MeldungFehler ? e : fehler('Inhalt nicht lesbar'); }
    const gut = new Map(), warnung = q.format === 'nina', max = warnung ? GRENZE.warnungen : GRENZE.quelle;
    const aufgehoben = warnung ? roh.aufgehoben : [];
    let verworfen = warnung ? roh.luecke : 0;
    if (warnung) roh = roh.liste;
    for (const m of roh) {
      if (!m.titel) { verworfen++; continue; }
      let id = String(m.id || '').trim();
      if (!id || id.length > 200) id = streu(id || m.titel + '\n' + (m.zeit || ''));
      const alt = gut.get(id);
      if (!alt || (m.zeit || 0) > (alt.zeit || 0)) gut.set(id, Object.assign(m, { id: id }));
    }
    const eintraege = Array.from(gut.values()).sort(function (a, b) { return (b.zeit || Infinity) - (a.zeit || Infinity) || 0; }).slice(0, max);
    eintraege.forEach(function (m) { m.anriss = klar(m.anriss, GRENZE.anriss); });
    return { eintraege: eintraege, verworfen: verworfen, vollstaendig: warnung && !verworfen && gut.size <= max, aufgehoben: aufgehoben };
  }

  /* ---------- Freigabe und Auswahl (nur dieser Browser, wie der Eingang der Ablage) ---------- */
  /* nr wechselt bei jedem Entzug und beim Leeren, qnr je Quelle bei jeder Abwahl: Ein Lauf gilt nur für die Marken seines Beginns, auch in anderen
     Fenstern und nach erneuter Freigabe oder Wahl. Zufällige Marken statt Zähler, damit zwei Fenster nie dieselbe vergeben. */
  function marke() { return Array.from(crypto.getRandomValues(new Uint32Array(3)), function (x) { return x.toString(36); }).join(''); }
  function einstellung() {
    try {
      const x = JSON.parse(localStorage.getItem(EINSTELLUNG) || 'null');
      return { freigabe: !!x && x.freigabe === true, wahl: x && x.wahl && typeof x.wahl === 'object' ? x.wahl : {}, karte: x && x.karte && typeof x.karte === 'object' ? x.karte : {}, nr: x && x.nr || 0, qnr: x && x.qnr && typeof x.qnr === 'object' ? x.qnr : {}, leert: x && x.leert || null };
    } catch (e) { return { freigabe: false, wahl: {}, karte: {}, nr: 0, qnr: {}, leert: null }; }
  }
  function einstellungSichern(x) { localStorage.setItem(EINSTELLUNG, JSON.stringify(x)); widerrufPruefen(); melden(); }
  /* Gemeinsamer Stand aller Leser. rechte(): Freigabe, Auswahl und Widerrufsmarken; stempel(): zusätzlich jede Änderung des Bestands, auch aus einem
     anderen Fenster. Wer über ein await hinweg liest, vergleicht rechte() vorher und nachher; wer behält, was er las, behält stempel() dazu. */
  function rechte() { try { return localStorage.getItem(EINSTELLUNG) || ''; } catch (e) { return ''; } }
  function stempel() { try { return rechte() + '|' + (localStorage.getItem(REV) || ''); } catch (e) { return ''; } }
  function bestandNeu() { try { localStorage.setItem(REV, marke()); } catch (e) { /* Speicher voll: Leser prüfen zusätzlich die Zeit */ } }
  function melden() { document.dispatchEvent(new CustomEvent('meldungen')); }
  /* Lesen für die Anzeige: nur mit Freigabe, nicht zwischen dem Auftrag zum Leeren und dessen Vollzug, nur ausgewählte Quellen; ändert sich daran während des Lesens etwas, zählt das Ergebnis nicht */
  async function stabil(fn, leer) {
    for (let i = 0; i < 5; i++) {
      const r = rechte();
      if (!freigegeben() || einstellung().leert) return leer;
      const x = await fn();
      if (rechte() === r) return x;
    }
    return leer;
  }
  /* Eine Warnquelle ist gestört, wenn sie den Stand nicht aktuell vollständig bestätigt: nicht erreichbar, Fehler, unvollständige Liste, nie oder
     seit 30 Minuten nicht (abgerufen wird alle 5). Eine Regel für Ablage, Karte und Terminal; stand: Ergebnis von stand(). */
  const FRISCH = 30 * MIN;
  function gestoert(id, stand, t) {
    const q = NACH_ID.get(id), x = (stand || []).find(function (y) { return y.id === id; });
    return !q || !erreichbar(q) || !x || !!x.fehler || !x.erfolg || t - x.erfolg > FRISCH;
  }
  /* gilt, unbestaetigt, abgelaufen (Frist ohne Aufhebung) oder beendet; andere Meldungen: '' */
  function zustand(m, stand, t) {
    return m.beendet ? 'beendet' : m.thema !== 'warnung' ? '' : m.bis && m.bis <= t ? 'abgelaufen' : gestoert(m.quelle, stand, t) ? 'unbestaetigt' : 'gilt';
  }
  /* Fassung eines Eintrags einschließlich nachgeholter Fläche und Texte; gleich nur bei gleichem Inhalt */
  function fassung(m) { return JSON.stringify([m.k, m.abruf, m.version, m.geoVersion, m.geoFolge || 0, m.beendet || null, m.bis || null, m.titel, m.gebiet || '', m.medium || null]); }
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
  /* fn arbeitet ausschließlich mit Anfragen dieser Transaktion; ein Fehler nimmt alles zurück. gilt: Widerruf vor dem Öffnen der Datenbank,
     vor dem Beginn und vor dem Abschluss verwirft den ganzen Vorgang */
  async function tx(modus, stores, fn, gilt) {
    const pruefen = function () { if (gilt && !gilt()) throw fehler('widerrufen'); };
    pruefen();
    const d = await oeffnen();
    pruefen();
    const t = d.transaction(stores, modus), ende = new Promise(function (ok, nein) { t.oncomplete = ok; t.onabort = t.onerror = function () { nein(t.error || fehler('Speichern abgebrochen')); }; });
    ende.catch(function () {});
    let x;
    try { x = await fn(function (n) { return t.objectStore(n); }); pruefen(); } catch (e) { try { t.abort(); } catch (y) { /* bereits beendet */ } throw e; }
    await ende;
    if (modus === 'readwrite') bestandNeu();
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
  /* abruf: Zeitpunkt, zu dem die Quelle den Stand zuletzt bestätigt hat (Brücke), nicht der des Lesens aus deren Zwischenspeicher */
  function uebernehmen(q, gelesen, abruf, ms, l) {
    return tx('readwrite', ['meldungen', 'quellen', 'protokoll'], async function (s) {
      const t = jetzt(), voll = !!gelesen.vollstaendig;
      const M = s('meldungen'), bestand = new Map((await anf(M.index('quelle').getAll(q.id))).map(function (m) { return [m.id, m]; })), warnung = q.format === 'nina', grenze = t - q.tage * TAG;
      let neu = 0, geaendert = 0;
      const offen = [], drin = new Set();
      for (const e of gelesen.eintraege) {
        const alt = bestand.get(e.id), zeitpunkt = Math.min(e.zeit || (alt ? alt.zeit : abruf), abruf);   /* Zukunftsdaten stehen nicht dauerhaft oben */
        if (!warnung && zeitpunkt < grenze) continue;
        drin.add(e.id);
        const anders = !alt || alt.beendet || (e.zeit && e.zeit !== alt.veroeffentlicht) || INHALT.some(function (k) { return (alt[k] || null) !== (e[k] || null); }) || (!warnung && alt.anriss !== e.anriss) || (!warnung && (JSON.stringify(alt.geo) !== JSON.stringify(e.geo) || JSON.stringify(alt.medium || null) !== JSON.stringify(e.medium || null)));
        const gleich = alt && alt.version === (e.version || null);   /* Fläche und Text einer anderen Fassung nie als aktuelle ausgeben */
        const m = anders ? { gesehen: abruf, k: q.id + '|' + e.id, quelle: q.id, thema: q.thema, id: e.id, titel: e.titel, anriss: warnung ? (gleich ? alt.anriss : '') : e.anriss, link: e.link, veroeffentlicht: e.zeit, zeit: zeitpunkt, erst: alt ? alt.erst : abruf, abruf: abruf, geo: warnung ? (gleich ? alt.geo : null) : e.geo,
          schwere: e.schwere || null, bis: e.bis || null, beendet: null, version: e.version || null, land: e.land || null, medium: e.medium || null, geoVersion: gleich ? alt.geoVersion : null, geoFolge: gleich ? alt.geoFolge || 0 : 0, geoNaechst: gleich ? alt.geoNaechst || 0 : 0,
          gebiet: gleich ? alt.gebiet || '' : '', text: gleich ? alt.text || '' : '', hinweis: gleich ? alt.hinweis || '' : '', herausgeber: gleich ? alt.herausgeber || '' : '' } : alt;
        if (anders) { M.put(m); if (alt) geaendert++; else neu++; }
        else if (warnung && !(abruf - (m.gesehen || 0) < GESEHEN)) { m.gesehen = abruf; M.put(m); }
        bestand.set(e.id, m);
        if (warnung && q.details && m.geoVersion !== m.version && (l.erzwingen || !(m.geoNaechst > t))) offen.push({ id: m.id, version: m.version });
      }
      for (const m of bestand.values()) {
        if (warnung && !m.beendet && (voll ? !drin.has(m.id) : gelesen.aufgehoben.includes(m.id))) { m.beendet = abruf; M.put(m); }   /* nur die vollständige Liste oder eine ausdrückliche Aufhebung belegt das Ende */
        if (!haltbar(m, t)) { M.delete(m.k); bestand.delete(m.id); }
      }
      const rest = Array.from(bestand.values()).sort(function (a, b) { return (a.beendet ? 1 : 0) - (b.beendet ? 1 : 0) || b.zeit - a.zeit; });
      for (const m of rest.slice(warnung ? GRENZE.warnungen : GRENZE.quelle)) if (!warnung || m.beendet) M.delete(m.k);   /* geltende Warnungen verdrängt nichts */
      const vorher = warnung && !voll ? await anf(s('quellen').get(q.id)) : null, mangel = warnung && !voll ? 'Warnliste unvollständig' : null;   /* erfolg: letzte vollständige Bestätigung */
      s('quellen').put({ id: q.id, versuch: t, erfolg: mangel ? (vorher ? vorher.erfolg : null) : abruf, fehler: mangel, folge: 0, naechst: t + q.takt * MIN, anzahl: Math.min(rest.length, warnung ? GRENZE.warnungen : GRENZE.quelle) });
      ereignis(s('protokoll'), { t: t, quelle: q.id, ergebnis: mangel || 'ok', neu: neu, geaendert: geaendert, verworfen: gelesen.verworfen, ms: ms });
      return { neu: neu, geaendert: geaendert, offen: offen, mangel: mangel };
    }, function () { return l.gilt(q); });
  }
  function fehlschlag(q, text, t, ms, l) {
    return tx('readwrite', ['quellen', 'protokoll'], async function (s) {
      const alt = await anf(s('quellen').get(q.id)) || { id: q.id, erfolg: null, anzahl: 0, folge: 0 }, folge = alt.folge + 1;
      s('quellen').put(Object.assign(alt, { versuch: t, fehler: text, folge: folge, naechst: t + Math.min(Math.max(q.takt, 5) * Math.pow(2, Math.min(folge, 6)), Math.max(120, q.takt)) * MIN }));
      ereignis(s('protokoll'), { t: t, quelle: q.id, ergebnis: text, neu: 0, geaendert: 0, verworfen: 0, ms: ms });
    }, function () { return l.gilt(q); });
  }
  /* Aufbewahrung hängt nur am Alter, nie am Erfolg eines Abrufs: dieselbe Regel beim Lesen (liste) und beim Aufräumen. Eine geltende Warnung zählt ab
     dem letzten Mal, da sie selbst in der Liste stand (gesehen, auf GESEHEN genau), auch wenn diese Liste unvollständig war. */
  const GESEHEN = 6 * 60 * MIN;
  function haltbar(m, t) {
    const q = NACH_ID.get(m.quelle);
    if (!q) return false;
    const g = t - q.tage * TAG;
    return q.format !== 'nina' ? m.zeit >= g : m.beendet ? m.beendet >= g : (!m.bis || m.bis >= g) && (m.gesehen || m.abruf) >= g;
  }
  /* Physisches Aufräumen über alle Quellen, auch abgewählte und ohne Freigabe; legt keine Datenbank an und ruft nichts ab */
  async function aufraeumen() {
    if (einstellung().leert) await navigator.locks.request(SPERRE, dbLeeren);   /* unterbrochenes Leeren nachholen */
    if (!indexedDB.databases || !(await vorhanden())) return;
    await tx('readwrite', ['meldungen'], async function (s) {
      const t = jetzt();
      await new Promise(function (ok, nein) {
        const c = s('meldungen').openCursor();
        c.onerror = function () { nein(c.error); };
        c.onsuccess = function () {
          const z = c.result;
          if (!z) { ok(); return; }
          if (!haltbar(z.value, t)) z.delete();
          z.continue();
        };
      });
    });
  }
  /* Nur unter SPERRE. Die Marke leert fällt erst nach dem Löschen; bis dahin liest keine Anzeige den alten Bestand, auch nach einem Abbruch. */
  async function dbLeeren() {
    const alt = einstellung().leert;
    if (await vorhanden()) await tx('readwrite', ['meldungen', 'quellen', 'protokoll'], function (s) { s('meldungen').clear(); s('quellen').clear(); s('protokoll').clear(); });
    const e = einstellung();
    if (alt && e.leert === alt) { e.leert = null; einstellungSichern(e); }
  }
  function gesamtgrenze(l) {
    return tx('readwrite', ['meldungen'], async function (s) {
      let zuviel = await anf(s('meldungen').count()) - GRENZE.gesamt;
      if (zuviel <= 0) return;
      await new Promise(function (ok, nein) {
        const c = s('meldungen').index('zeit').openCursor();
        c.onerror = function () { nein(c.error); };
        c.onsuccess = function () {
          const z = c.result;
          if (!z || zuviel <= 0) { ok(); return; }
          if (z.value.thema !== 'warnung' || z.value.beendet) { z.delete(); zuviel--; }   /* geltende Warnungen verdrängt nichts */
          z.continue();
        };
      });
    }, function () { return l.gilt(); });
  }

  async function bestandLesen(f) {
    const such = String(f.text || '').toLowerCase().split(/\s+/).filter(Boolean), t = jetzt(), aus = [], nachLink = new Map(), e = einstellung();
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
          if (haltbar(m, t) && (!f.ort || m.geo) && (!f.medium || m.medium) && (!f.gewaehlt || gewaehlt(NACH_ID.get(m.quelle), e)) && (!f.thema || m.thema === f.thema) && (!f.quelle || m.quelle === f.quelle) && (!f.region || NACH_ID.get(m.quelle).region === f.region) && (!f.aktiv || (!m.beendet && (!m.bis || m.bis > t))) && such.every(function (w) { return heu.includes(w); })) {
            const gleich = f.zusammen && m.link ? nachLink.get(m.link) : null;
            if (gleich && gleich.quelle !== m.quelle) { if (!gleich.auch.includes(m.quelle)) gleich.auch.push(m.quelle); }
            else { if (f.ohneUmriss && m.geo && m.geo.type !== 'Point') m.geo = null; m.auch = []; if (m.link) nachLink.set(m.link, m); aus.push(m); }
          }
          z.continue();
        };
      });
    });
    return aus;
  }

  /* ---------- Abruf ---------- */
  function sitzung() { return typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !document.body.classList.contains('locked') && !Zugang.beendet(); }
  function erreichbar(q) { return !!terminalBrueckenAdresse() || !!q.direkt; }
  /* Ohne Brücke nur Quellen, deren Server jede Herkunft zulässt. Größe, Zeit und Ausschluss fremder Server wie dort; der Browser zeigt weder die
     Zieladresse noch das Ziel einer Weiterleitung vorab, deshalb wird hier jede Weiterleitung abgewiesen und die Adressprüfung entfällt. */
  async function direkt(q, signal) {
    const ab = new AbortController(), uhr = setTimeout(function () { ab.abort(); }, 10000), weg = function () { ab.abort(); };
    signal.addEventListener('abort', weg);
    try {
      const r = await fetch(q.url, { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-cache', redirect: 'error', signal: ab.signal });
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
    finally { clearTimeout(uhr); signal.removeEventListener('abort', weg); }
  }
  /* Ergebnis { text, zeit }; ein Widerruf beendet das Warten sofort, eine schon laufende Anfrage der Brücke wird nur noch verworfen */
  async function holen(q, l, detail, eintrag) {
    if (!l.gilt(q)) throw fehler('widerrufen');
    if (!terminalBrueckenAdresse() && (!q.direkt || detail)) throw fehler('nur mit lokaler Brücke');
    const ab = new AbortController(), eintragen = { q: q, ab: ab };
    l.warten.add(eintragen);   /* widerrufPruefen bricht genau die Anfragen ab, deren Quelle nicht mehr gilt */
    try {
      if (!terminalBrueckenAdresse()) { const text = await direkt(q, ab.signal); return { text: text, zeit: jetzt() }; }
      const ende = new Promise(function (_, nein) { ab.signal.addEventListener('abort', function () { nein(fehler('widerrufen')); }); });
      const a = await Promise.race([terminalBrueckeSenden(detail ? { op: 'feed', id: q.id, detail: detail, entry: eintrag } : { op: 'feed', id: q.id }), ende]);
      if (!a || a.error || typeof a.text !== 'string') throw fehler(a && a.error || 'Keine Antwort');
      /* Eine Antwort aus dem Zwischenspeicher der Brücke ist höchstens eine Minute alt; gezeigt wird, wann die Quelle sie bestätigt hat. Eine
         unbrauchbare Zeitangabe wird nicht durch "jetzt" ersetzt. */
      const t = jetzt(), f = typeof a.fetched === 'string' ? Date.parse(a.fetched) : NaN;
      if (!(f <= t + 2000 && t - f < 10 * MIN)) throw fehler('Zeitangabe ungültig');
      return { text: a.text, zeit: Math.min(f, t) };
    } finally { l.warten.delete(eintragen); }
  }
  const pause = function () { return new Promise(function (ok) { setTimeout(ok, 0); }); };
  let lauf = null;
  /* Fläche und Text neuer oder geänderter Warnungen, höchstens GRENZE.details je Lauf über alle Quellen; der Rest folgt beim nächsten. Das Ergebnis gilt
     nur für die angefragte Fassung. Nach einem Fehlschlag wächst der Abstand (5 Minuten bis 6 Stunden). */
  async function einzelheiten(q, offen, l, ab) {
    for (const x of offen) {
      if (l.details <= 0 || !l.gilt(q)) return;
      l.details--;
      /* eine ältere Antwort aus dem Zwischenspeicher der Brücke könnte zur vorigen Fassung gehören */
      const teil = async function (art, lese) { try { const a = await holen(q, l, art, x.id); if (a.zeit < ab) throw fehler('veraltet'); return { da: true, x: lese(a.text) }; } catch (e) { return { da: false, x: null }; } };
      const geo = await teil('geo', flaeche);
      if (!l.gilt(q)) return;
      const text = await teil('text', warntext), da = geo.da && text.da;
      if (!l.gilt(q)) return;
      await tx('readwrite', ['meldungen'], async function (s) {
        const m = await anf(s('meldungen').get(q.id + '|' + x.id));
        if (!m || m.version !== x.version) return;
        const folge = (m.geoFolge || 0) + 1;
        s('meldungen').put(Object.assign(m, geo.da ? { geo: geo.x } : {}, text.x || {}, da ? { geoVersion: x.version, geoFolge: 0, geoNaechst: 0 } : { geoFolge: folge, geoNaechst: jetzt() + Math.min(5 * Math.pow(2, Math.min(folge - 1, 7)), 360) * MIN }));
      }, function () { return l.gilt(q); });
      await pause();
    }
  }
  async function eine(q, l) {
    const t0 = performance.now(), ms = function () { return Math.round(performance.now() - t0); };
    try {
      const a = await holen(q, l);
      await pause();
      if (!l.gilt(q)) return null;
      const r = await uebernehmen(q, lesen(q, a.text), a.zeit, ms(), l);
      if (r.offen.length) await einzelheiten(q, r.offen, l, a.zeit);
      return Object.assign({ quelle: q.id, neu: r.neu, geaendert: r.geaendert }, r.mangel ? { fehler: r.mangel } : {});
    } catch (e) {
      if (!l.gilt(q)) return null;
      const grund = e instanceof MeldungFehler ? e.message : 'Speichern fehlgeschlagen';
      try { await fehlschlag(q, grund, jetzt(), ms(), l); } catch (x) { if (!l.gilt(q)) return null; throw x; }
      return { quelle: q.id, fehler: grund };
    }
  }
  /* Ein Lauf über alle fälligen (erzwingen: alle) ausgewählten Quellen; über alle Fenster nur einer zugleich. opt.quellen grenzt
     die Auswahl weiter ein und überstimmt sie nie. */
  async function aktualisieren(opt) {
    opt = opt || {};
    if (!freigegeben()) return { fehler: 'nicht freigegeben' };
    if (!sitzung()) return { fehler: 'keine Sitzung' };
    if (lauf && lauf.aus) await lauf.ende;   /* widerrufen: nicht dessen leeres Ergebnis zurückgeben */
    if (lauf) {
      const r = await lauf.ende;
      if (!opt.quellen || r.fehler) return r;
      /* ausdrücklich genannte Quellen: nur deren Ergebnisse; was der laufende Abruf nicht enthielt, wird danach eigens geholt */
      const da = r.ergebnisse.filter(function (x) { return opt.quellen.includes(x.quelle); }), fehlt = opt.quellen.filter(function (id) { return !da.some(function (x) { return x.quelle === id; }); });
      if (!fehlt.length) return { ergebnisse: da };
      const n = await aktualisieren(Object.assign({}, opt, { quellen: fehlt }));
      return n.fehler ? n : { ergebnisse: da.concat(n.ergebnisse) };
    }
    const beginn = einstellung();
    const l = lauf = { aus: false, warten: new Set(), erzwingen: !!opt.erzwingen, details: GRENZE.details,
      gilt: function (q) { const e = einstellung(); return !l.aus && e.freigabe && e.nr === beginn.nr && (!q || (gewaehlt(q, e) && e.qnr[q.id] === beginn.qnr[q.id])) && sitzung(); } };
    l.ende = navigator.locks.request(SPERRE, { ifAvailable: true }, async function (sperre) {
      if (!sperre) return { fehler: 'läuft in einem anderen Fenster' };
      if (einstellung().leert) await dbLeeren();
      const stand = new Map((await tx('readonly', ['quellen'], function (s) { return anf(s('quellen').getAll()); }, function () { return l.gilt(); })).map(function (x) { return [x.id, x]; })), t = jetzt();
      const dran = QUELLEN.filter(function (q) { return gewaehlt(q) && (!opt.quellen || opt.quellen.includes(q.id)) && erreichbar(q) && (opt.erzwingen || !(stand.get(q.id) && stand.get(q.id).naechst > t && stand.get(q.id).versuch <= t)); });
      const aus = [], arbeiter = async function () { while (dran.length && l.gilt()) { const r = await eine(dran.shift(), l); if (r) aus.push(r); await pause(); } };
      await Promise.all(Array.from({ length: GRENZE.parallel }, arbeiter));
      if (l.gilt()) await gesamtgrenze(l).catch(function (e) { if (l.gilt()) throw e; });
      if (aus.length) melden();
      return { ergebnisse: aus };
    }).catch(function (e) { return { fehler: e instanceof MeldungFehler ? e.message : 'Speicher nicht verfügbar' }; }).finally(function () { if (lauf === l) lauf = null; });
    return l.ende;
  }
  /* Entzug, Leeren oder Sperre, auch in einem anderen Fenster: Der Lauf endet endgültig, eine spätere Freigabe belebt ihn nicht wieder. Eine
     Abwahl beendet ebenso die Arbeit an dieser Quelle. */
  function widerrufPruefen() {
    if (!lauf) return;
    if (!lauf.gilt()) lauf.aus = true;
    lauf.warten.forEach(function (w) { if (!lauf.gilt(w.q)) w.ab.abort(); });
  }
  let fremd = null;
  window.addEventListener('storage', function (ev) {
    if (ev.key !== null && ev.key !== EINSTELLUNG && ev.key !== REV) return;
    widerrufPruefen();
    if (ev.key !== REV) melden();
    else if (!fremd) fremd = setTimeout(function () { fremd = null; melden(); }, 500);   /* ein Lauf im anderen Fenster schreibt je Quelle */
  });
  new MutationObserver(widerrufPruefen).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  /* Takt: kurz nach der Anmeldung und danach jede Minute prüfen, was fällig ist; nur mit Freigabe, sichtbarem Fenster und offener Sitzung. Ein begonnener Lauf endet auch im
     verdeckten Fenster. Aufgeräumt wird je Sitzung und danach stündlich, auch ohne Freigabe. */
  let takt = true, geprueft = 0, geraeumt = 0;
  function takten() {
    if (!takt || !sitzung()) { geraeumt = geprueft = 0; return; }
    if (Math.abs(Date.now() - geraeumt) > 60 * MIN) { geraeumt = Date.now(); aufraeumen().catch(function () { /* nächster Versuch in einer Stunde; liste() blendet Abgelaufenes ohnehin aus */ }); }
    if (document.visibilityState !== 'visible' || Date.now() - geprueft < MIN || !freigegeben()) return;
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
    freigabeSetzen: function (an) { const e = einstellung(); e.freigabe = an === true; if (!e.freigabe) e.nr = marke(); einstellungSichern(e); },
    waehlen: function (id, an) { const e = einstellung(); [].concat(id).forEach(function (x) { if (!NACH_ID.has(x)) return; if (!an) e.qnr[x] = marke(); e.wahl[x] = !!an; }); einstellungSichern(e); },   /* eine Kennung oder mehrere zugleich */
    rechte: rechte, stempel: stempel, gestoert: gestoert, zustand: zustand, fassung: fassung, medium: medium, FRISCH: FRISCH,
    /* wechselt bei Entzug und Leeren und bei jeder Abwahl dieser Quelle, auch wenn sie sofort wieder gewählt wird: Was unter einer Marke begann, gilt nur unter ihr */
    widerruf: function (id) { const e = einstellung(); return JSON.stringify([e.nr, e.qnr[id] || 0]); },
    /* wechselt bei Entzug und Leeren, nicht bei einer Auswahl */
    generation: function () { return einstellung().nr; },
    /* Kartenebenen: Warnungen anfangs an, weltweite Naturereignisse aus (Entscheidung Shadow 24.12.2026) */
    karte: function (thema) { const w = einstellung().karte[thema]; return typeof w === 'boolean' ? w : thema === 'warnung'; },
    karteSetzen: function (thema, an) { const e = einstellung(); e.karte[thema] = !!an; einstellungSichern(e); },
    laeuft: function () { return !!lauf; },
    /* ein Eintrag für die Anzeige: nur, was liste({ gewaehlt: true }) auch nennen würde */
    hole: function (k) {
      return stabil(async function () {
        const m = await vorhanden() ? await tx('readonly', ['meldungen'], function (s) { return anf(s('meldungen').get(k)); }) : undefined;
        return m && haltbar(m, jetzt()) && gewaehlt(NACH_ID.get(m.quelle)) ? m : undefined;
      });
    },
    /* Eintrag und Stand aller Quellen aus einem einzigen Lesevorgang, für Aktionen, die beides brauchen: zwischen zwei getrennten Lesevorgängen könnte
       die Warnung enden. null, wenn sich der Bestand dabei laufend ändert. */
    aufnahme: async function (k) {
      for (let i = 0; i < 3; i++) {
        const s = stempel(), x = await stabil(async function () {
          const r = await vorhanden() ? await tx('readonly', ['meldungen', 'quellen'], function (o) { return Promise.all([anf(o('meldungen').get(k)), anf(o('quellen').getAll())]); }) : [undefined, []], m = r[0];
          return { m: m && haltbar(m, jetzt()) && gewaehlt(NACH_ID.get(m.quelle)) ? m : undefined, stand: r[1] };
        }, { m: undefined, stand: [] });
        if (stempel() === s) return x;
      }
      return null;
    },
    /* filter: thema, quelle, region (der Quelle), seit (ms), text, aktiv (nur geltende Warnungen), gewaehlt (für die Anzeige: nur mit
       Freigabe und nur ausgewählte Quellen), ort (nur mit Ort), medium (nur mit Video oder Ton), ohneUmriss (Flächen weglassen), max; neueste zuerst. zusammen: dieselbe Adresse aus mehreren Quellen als ein Eintrag, die
       übrigen Quellen in auch */
    liste: function (filter) { const f = filter || {}; return f.gewaehlt ? stabil(function () { return bestandLesen(f); }, []) : bestandLesen(f); },
    stand: async function () { return await vorhanden() ? tx('readonly', ['quellen'], function (s) { return anf(s('quellen').getAll()); }) : []; },
    protokoll: async function () { return await vorhanden() ? tx('readonly', ['protokoll'], function (s) { return anf(s('protokoll').getAll()); }) : []; },
    aufraeumen: aufraeumen,
    /* wartet auf die gemeinsame Sperre: Kein Lauf eines anderen Fensters kann den geleerten Bestand nachträglich füllen */
    leeren: async function () {
      if (lauf || rechte()) { const e = einstellung(); e.nr = e.leert = marke(); einstellungSichern(e); }   /* zuerst widerrufen: Ein Lauf kann die Datenbank gerade erst anlegen */
      await navigator.locks.request(SPERRE, dbLeeren);
      melden();
    },
    _takt: function (an) { takt = an; },   /* nur für Tests */
    _uhr: function (fn) { jetzt = fn || function () { return Date.now(); }; }   /* nur für Tests */
  };
})();
