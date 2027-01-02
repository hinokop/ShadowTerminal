'use strict';
/* Text der Unterlagen (docs/dokumente-konzept.md, D1): liest PDF, Text und HTML aus den Dateien der Fälle und legt den Text getrennt ab. Klassisches
   Skript nach recherche-modul.js und fall-modul.js. Abgeleitete Daten: Die Originale bleiben unberührt, der Text steht nur in einer eigenen
   Datenbank, nicht in Profil oder Fallpaket, und darf jederzeit entfallen. Schlüssel ist die Prüfsumme der Datei zusammen mit der Art der Auslesung
   (schluessel): Dieselben Bytes ergeben als .txt und als .html verschiedenen Text. Der Schlüssel sagt, WELCHER Text es ist, nie, wer ihn sehen darf:
   Was angezeigt wird, geht ausschließlich von den gerade lesbaren Unterlagen aus (lesbare).
   Mehrere Fenster: Jede Änderung am Textspeicher geschieht unter einer gemeinsamen Sperre und auf dem Stand der Datenbank, nicht auf dem Abbild im
   Speicher (koepfe). Die übrigen Fenster erfahren davon über einen Kanal und lesen die Köpfe neu. */
const DOKUMENTE = (function () {
  const DBNAME = 'fieldterminal.texte', SPERRE = 'shadow-terminal.' + DBNAME;
  /* DBNAME steht in den Listen bekannter Speicherorte (profil-bild-start.js, profil-nutzlast-inventar.js). LESER: Fassung der Auslesung; Stellen im
     Text gelten nur zusammen mit ihr und dem Schlüssel. Wechselt sie, wird neu gelesen. */
  const LESER = '2/pdfjs-6.5.438-legacy', PDFDATEI = 'vendor/pdfjs/pdfjs-text.js';
  const GRENZE = { datei: RCH_MAX, html: 5 * 1024 * 1024, seiten: 2000, zeichen: 5e6, zeit: 30000, gesamt: 1e8, abschnitt: 50000 };
  let koepfe = null;         /* schlüssel -> Kopf ohne Text; Abbild der Datenbank, null, solange nicht geladen */
  let fassung = 0;           /* steigt mit jeder eigenen Änderung an koepfe; ein zuvor begonnenes Laden gilt dann nicht mehr */
  let seit = Date.now();     /* ab hier erfasste Unterlagen werden von selbst gelesen, ältere auf Knopfdruck: Start der Anwendung, mit der der erste Text entstand */
  let seitFest = false;      /* nur Tests (_seit) */
  let lauf = null;           /* höchstens einer: { schluessel, seite, ab, alle, gezielt, getan, nochmal, ende } */
  let letzter = Promise.resolve();   /* Ende des vorigen Laufs; ein abgebrochener gibt die gemeinsame Sperre erst danach frei */
  let signatur = '';
  const fehlend = new Map(); /* schlüssel -> Grund, nur für diese Sitzung: Datei fehlt, passt nicht zu ihrer Prüfsumme oder die Auslesung scheiterte unerwartet */

  function sitzung() { return typeof APP_BEREIT !== 'undefined' && APP_BEREIT && !!PROFIL && !document.body.classList.contains('locked') && !Zugang.beendet(); }
  function melden() { document.dispatchEvent(new CustomEvent('dokumente')); }
  function fehler(grund, zustand) { const e = new Error(grund); e.grund = grund; e.zustand = zustand || 'unlesbar'; return e; }

  /* ---------- Was gerade gezeigt werden darf ---------- */
  /* Alle Unterlagen in Fällen, deren sämtliche Dossiers jetzt lesbar sind: dieselbe Regel wie Vorschau und "Datei öffnen" in X */
  function lesbare() {
    if (!sitzung()) return [];
    const R = PROFIL.recherche, nach = function (l) { return new Map(l.map(function (x) { return [x.id, x]; })); };
    const f = nach(R.fassungen), q = nach(R.quellen), falle = nach(R.faelle);
    const frei = new Set(dossierRechercheBestand().filter(function (e) { return !dossierGesperrt(e); }).map(function (e) { return e.id; }));
    return R.beobachtungen.filter(function (b) { return (b.dossiers || []).every(function (id) { return frei.has(id); }); }).map(function (b) {
      const x = f.get(b.fassung) || {}, y = q.get(x.quelle) || {};
      return { b: b, f: x, q: y, fall: falle.get(y.fall) || null };
    }).filter(function (z) { return z.fall; });
  }
  function hash(z) { return z.f.anhang && !z.f.dateiAusstehend && /^[a-f0-9]{64}$/.test(z.f.hash || '') ? z.f.hash : null; }
  function schluessel(z) { const k = hash(z), a = k && art(z.f); return a ? k + '.' + a : null; }
  function schluesselLesbar(k) { return lesbare().some(function (z) { return schluessel(z) === k; }); }
  /* Andere lesbare Unterlagen mit derselben Datei. Eine nicht lesbare wird weder genannt noch gezählt. */
  function gleiche(z) { const k = hash(z); return k ? lesbare().filter(function (x) { return x.b.id !== z.b.id && hash(x) === k; }) : []; }

  /* ---------- Speicher ---------- */
  let db = null;
  function anf(r) { return new Promise(function (ok, nein) { r.onsuccess = function () { ok(r.result); }; r.onerror = function () { nein(r.error); }; }); }
  function oeffnen() {
    if (db) return Promise.resolve(db);
    return new Promise(function (ok, nein) {
      const r = indexedDB.open(DBNAME, 2);
      /* Fassung 1 (nur Vorschau) hatte die Prüfsumme allein als Schlüssel. Abgeleitete Texte werden nicht überführt, sondern neu gelesen. */
      r.onupgradeneeded = function () {
        const d = r.result;
        ['koepfe', 'texte'].forEach(function (n) { if (d.objectStoreNames.contains(n)) d.deleteObjectStore(n); d.createObjectStore(n, { keyPath: 'id' }); });
        if (!d.objectStoreNames.contains('stand')) d.createObjectStore('stand', { keyPath: 'id' });
      };
      r.onsuccess = function () { db = r.result; db.onversionchange = db.onclose = function () { if (db) db.close(); db = null; }; ok(db); };
      r.onerror = r.onblocked = function () { nein(r.error || new Error('Textspeicher gesperrt')); };
    });
  }
  async function vorhanden() { return !indexedDB.databases || (await indexedDB.databases()).some(function (d) { return d.name === DBNAME; }); }
  /* auftrag: { signal, pruefen }. Geprüft wird unmittelbar vor Beginn der Transaktion; ein Abbruch währenddessen bricht sie ab. */
  async function tx(modus, stores, fn, auftrag) {
    const d = await oeffnen(); if (auftrag) auftrag.pruefen();
    const t = d.transaction(stores, modus), weg = function () { try { t.abort(); } catch (e) { /* bereits beendet */ } }, ende = new Promise(function (ok, nein) { t.oncomplete = ok; t.onabort = t.onerror = function () { nein(t.error || new Error('Speichern abgebrochen')); }; });
    ende.catch(function () {}); if (auftrag) auftrag.signal.addEventListener('abort', weg);
    try {
      let x;
      try { x = await fn(function (n) { return t.objectStore(n); }); } catch (e) { weg(); throw e; }
      await ende;
      return x;
    } finally { if (auftrag) auftrag.signal.removeEventListener('abort', weg); }
  }
  let kanal = null;
  try { kanal = new BroadcastChannel(SPERRE); kanal.onmessage = function () { if (koepfe) void laden(true).then(melden, function () {}); }; } catch (e) { /* ohne Kanal gilt der Stand bis zum nächsten Laden */ }
  function geaendert() { fassung++; if (kanal) kanal.postMessage('geaendert'); }
  /* Ohne Datenbank gibt es nichts zu laden; angelegt wird sie erst mit dem ersten Text */
  async function laden(frisch) {
    if (koepfe && !frisch) return;
    let x, v;
    do {
      v = fassung;
      x = await vorhanden() ? await tx('readonly', ['koepfe', 'stand'], function (s) { return Promise.all([anf(s('koepfe').getAll()), anf(s('stand').get('seit'))]); }) : [[], null];
    } while (v !== fassung);
    koepfe = new Map(x[0].map(function (k) { return [k.id, k]; })); if (x[1] && !seitFest) seit = x[1].zeit;
  }
  function kopf(k) { const x = koepfe && koepfe.get(k); return x && x.leser === LESER ? x : null; }
  /* Alle Dateien, die das Profil überhaupt nennt, auch nicht lesbare; aus Arbeitsstand und gespeichertem Profil. Wirft, wenn dieses nicht lesbar ist. */
  function genannt() { return new Set(PROFIL.recherche.fassungen.concat(akEingangProfilLesen().p.recherche.fassungen).map(function (f) { return f.hash + '.' + art(f); })); }
  function ueberzaehlig() {
    if (!koepfe || !koepfe.size) return [];
    try { const da = genannt(); return Array.from(koepfe.keys()).filter(function (k) { return !da.has(k); }); } catch (e) { return []; }
  }
  /* Die folgenden drei schreiben und laufen deshalb nur innerhalb eines Laufs, unter der gemeinsamen Sperre */
  /* Text, den keine Unterlage mehr nennt, entfällt: nach dem Löschen, nach einem Profilwechsel und nach einem Abbruch */
  async function aufraeumen() { await entfernen(ueberzaehlig(), function () { return new Set(ueberzaehlig()); }); }
  /* noch: unmittelbar vor dem Löschen erneut bestimmt, weil inzwischen wieder eine Unterlage die Datei nennen kann; marke: nur dieser eigene Eintrag */
  async function entfernen(liste, noch, marke) {
    if (!liste.length) return;
    const weg = await tx('readwrite', ['koepfe', 'texte'], async function (s) {
      const da = marke ? await anf(s('koepfe').get(liste[0])) : null, n = noch && noch();
      const l = liste.filter(function (k) { return (!n || n.has(k)) && (!marke || da && da.marke === marke); });
      l.forEach(function (k) { s('koepfe').delete(k); s('texte').delete(k); });
      return l;
    });
    if (koepfe) weg.forEach(function (k) { koepfe.delete(k); });
    if (weg.length) { geaendert(); melden(); }
  }
  /* gilt wird an jeder Stelle geprüft, an der die Ablage noch zu verhindern ist: vor Beginn der Transaktion, nach jedem Warten darin und danach. War
     sie beim Widerruf schon abgeschlossen, entfällt der eigene Eintrag wieder (erkannt an seiner Marke). */
  async function ablegen(l, k, z, x, gilt) {
    const pruefen = function () { if (!gilt()) throw fehler('abgebrochen', 'abbruch'); }, marke = crypto.randomUUID();
    const zeichen = x.seiten.reduce(function (n, s) { return n + s.length; }, 0);
    const neu = { id: k, hash: hash(z), art: art(z.f), leser: LESER, marke: marke, zustand: x.zustand, grund: x.grund || '', seiten: x.seiten.length, zeichen: zeichen, gelesen: Date.now() };
    await tx('readwrite', ['koepfe', 'texte', 'stand'], async function (s) {
      const da = await anf(s('koepfe').getAll()), beginn = await anf(s('stand').get('seit')); pruefen();
      if (da.reduce(function (n, y) { return n + (y.id === k ? 0 : y.zeichen); }, zeichen) > GRENZE.gesamt) throw fehler('Der Speicher für Texte ist voll', 'grenze');
      s('koepfe').put(neu); s('texte').put({ id: k, leser: LESER, marke: marke, seiten: x.seiten });
      if (!beginn) s('stand').put({ id: 'seit', zeit: seit });
    }, { signal: l.ab.signal, pruefen: pruefen });
    if (!gilt()) { await entfernen([k], null, marke); return; }
    if (koepfe) koepfe.set(k, neu);
    geaendert();
  }
  /* Seiten einer gelesenen Datei, oder null, wenn sie nicht genau zum Kopf gehören; Aufrufer prüfen davor und danach, ob sie sie zeigen dürfen */
  async function text(k) {
    const y = kopf(k);
    if (!y) return null;
    const x = await tx('readonly', ['texte'], function (s) { return anf(s('texte').get(k)); });
    return x && x.marke === y.marke && Array.isArray(x.seiten) && x.seiten.length === y.seiten ? x.seiten : null;
  }

  /* ---------- Auslesen ---------- */
  /* Läuft vollständig im Arbeiter-Thread. Vor dem Laden der Bibliothek verschwinden dort die unten genannten Schnittstellen zu Netz und Speicher; die
     Datei selbst kann weder Skripte noch Formulare ausführen, weil nichts davon ausgewertet wird. Schriften, Zeichentabellen und Bilddekoder werden
     nicht nachgeladen. Nicht zu entfernen ist import(). Die Bibliothek verwendet es an drei Stellen, stets mit einer Adresse aus den eigenen
     Einstellungen, nie aus der Datei (vendor/pdfjs/README.md). */
  function arbeiter() {
    ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'WebTransport', 'EventSource', 'importScripts', 'Worker', 'SharedWorker', 'BroadcastChannel', 'indexedDB', 'caches', 'RTCPeerConnection'].forEach(function (n) {
      Object.defineProperty(self, n, { value: undefined, configurable: false, writable: false });
    });
    const senden = self.postMessage.bind(self), modul = function (t) { const u = URL.createObjectURL(new Blob([t], { type: 'text/javascript' })); return import(u).finally(function () { URL.revokeObjectURL(u); }); };
    self.onmessage = async function (ev) {
      self.onmessage = null;
      const a = ev.data;
      try {
        /* window vorhanden heißt für die Bibliothek: kein eigener Arbeiter, keine eigene Anmeldung an diesem Kanal */
        self.window = self; self.pdfjsWorker = await modul(a.arbeiter); delete self.window;
        const lib = await modul(a.haupt);
        const doc = await lib.getDocument({ data: a.bytes, isEvalSupported: false, disableFontFace: true, useSystemFonts: false, useWorkerFetch: false, useWasm: false, isOffscreenCanvasSupported: false, isImageDecoderSupported: false, enableXfa: false, stopAtErrors: false, verbosity: 0 }).promise;
        let zeichen = 0;
        senden({ shadow: 'anzahl', seiten: doc.numPages });
        for (let i = 1; i <= doc.numPages; i++) {
          if (i > a.seiten) { senden({ shadow: 'grenze', grund: 'nur die ersten ' + a.seiten + ' Seiten' }); return; }
          let t = '', gut = true;
          try { const s = await doc.getPage(i), x = await s.getTextContent(); t = x.items.map(function (y) { return (y.str || '') + (y.hasEOL ? '\n' : ''); }).join(''); s.cleanup(); } catch (e) { gut = false; }
          zeichen += t.length;
          if (zeichen > a.zeichen) { senden({ shadow: 'grenze', grund: 'nur Seite 1 bis ' + (i - 1) + ', danach zu viel Text' }); return; }
          senden({ shadow: 'seite', text: t, gut: gut });
        }
        senden({ shadow: 'fertig' });
      } catch (e) { senden({ shadow: 'fehler', name: String(e && e.name) }); }
    };
  }
  let bibliothek = null;
  function pdfLaden() {
    if (!bibliothek) bibliothek = new Promise(function (ok, nein) {
      if (self.PDFJS_TEXT) { ok(); return; }
      const s = document.createElement('script');
      s.src = PDFDATEI; s.onload = function () { s.remove(); self.PDFJS_TEXT ? ok() : nein(); }; s.onerror = nein; document.head.append(s);
    }).catch(function () { bibliothek = null; throw fehler('Die PDF-Auslesung fehlt im Programmordner', 'fehlt'); });
    return bibliothek;
  }
  /* Ergebnis: { seiten, zustand, grund }. ab: AbortSignal; Abbruch und Zeitgrenze beenden den Thread selbst, verspätete Nachrichten gibt es danach nicht. */
  function pdf(bytes, ab, fortschritt) {
    return new Promise(function (ok, nein) {
      const seiten = [], schlecht = [];
      let fertig = false, u = null, w = null, uhr = 0;
      const ende = function (fn, x) { if (fertig) return; fertig = true; if (w) w.terminate(); clearTimeout(uhr); if (u) URL.revokeObjectURL(u); ab.removeEventListener('abort', weg); fn(x); };
      const ergebnis = function (grund) {
        const zusatz = [grund, schlecht.length ? (schlecht.length === 1 ? 'Seite ' : 'Seiten ') + schlecht.slice(0, 5).join(', ') + (schlecht.length > 5 ? ' und weitere' : '') + ' nicht lesbar' : ''].filter(Boolean).join('; ');
        ende(ok, { seiten: seiten, zustand: seiten.some(function (s) { return s.trim(); }) ? (zusatz ? 'teil' : 'text') : zusatz ? 'unlesbar' : 'leer', grund: zusatz });
      };
      const weg = function () { ende(nein, fehler('abgebrochen', 'abbruch')); };
      try {
      u = URL.createObjectURL(new Blob(['(' + arbeiter + ')()'], { type: 'text/javascript' })); w = new Worker(u);
      uhr = setTimeout(function () { if (seiten.length) ergebnis('nur Seite 1 bis ' + seiten.length + ', danach Zeitgrenze'); else ende(nein, fehler('Zeitgrenze von ' + GRENZE.zeit / 1000 + ' Sekunden überschritten', 'grenze')); }, GRENZE.zeit);
      ab.addEventListener('abort', weg);
      if (ab.aborted) { weg(); return; }
      w.onerror = function (ev) { ev.preventDefault(); ende(nein, fehler('Die PDF-Auslesung ist in diesem Browser nicht verfügbar', 'fehlt')); };
      w.onmessage = function (ev) {
        const x = ev.data;
        if (!x || typeof x.shadow !== 'string') return;
        if (x.shadow === 'seite' && typeof x.text === 'string') { seiten.push(x.text); if (!x.gut) schlecht.push(seiten.length); if (seiten.length % 20 === 0) fortschritt(seiten.length); }
        else if (x.shadow === 'grenze') ergebnis(x.grund);
        else if (x.shadow === 'fertig') ergebnis('');
        else if (x.shadow === 'fehler') ende(nein, x.name === 'PasswordException' ? fehler('mit Kennwort geschützt') : x.name === 'InvalidPDFException' ? fehler('beschädigt oder kein PDF') : fehler('nicht lesbar'));
      };
      w.postMessage({ haupt: self.PDFJS_TEXT.haupt, arbeiter: self.PDFJS_TEXT.arbeiter, bytes: bytes, seiten: GRENZE.seiten, zeichen: GRENZE.zeichen }, [bytes.buffer]);
      } catch (e) { ende(nein, e); }   /* Thread und Blob-Adresse auch dann freigeben, wenn schon der Aufbau scheitert */
    });
  }
  function zeichen(bytes) {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
    try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch (e) { return new TextDecoder('windows-1252').decode(bytes); }
  }
  /* Nur der sichtbare Text, in einem Dokument ohne Ansicht: dort lädt und läuft nichts */
  function htmlText(s) {
    const d = new DOMParser().parseFromString(s, 'text/html'), z = [], BLOCK = /^(ADDRESS|ARTICLE|ASIDE|BLOCKQUOTE|BR|DD|DIV|DL|DT|FIGCAPTION|FOOTER|H[1-6]|HEADER|HR|LI|MAIN|NAV|OL|P|PRE|SECTION|TABLE|TD|TH|TR|UL)$/;
    d.querySelectorAll('script,style,template,noscript,iframe,object').forEach(function (e) { e.remove(); });
    const gehen = d.createTreeWalker(d.body || d, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let k = gehen.nextNode(); k; k = gehen.nextNode()) { if (k.nodeType === 3) z.push(k.data.replace(/\s+/g, ' ')); else if (BLOCK.test(k.tagName)) z.push('\n'); }
    return (d.title ? d.title.trim() + '\n' : '') + z.join('').replace(/ *\n[ \n]*/g, '\n').trim();
  }
  function art(f) {
    const t = String(f.typ || '').toLowerCase().split(';')[0], n = String(f.dateiname || '').toLowerCase();
    return t === 'application/pdf' || /\.pdf$/.test(n) ? 'pdf' : t === 'text/html' || t === 'application/xhtml+xml' || /\.x?html?$/.test(n) ? 'html' : /^text\/(plain|markdown|csv|tab-separated-values)$/.test(t) || /\.(txt|md|csv|tsv|log)$/.test(n) ? 'text' : null;
  }
  /* Text- und HTML-Dateien haben keine Seiten; lange werden an Zeilengrenzen in Abschnitte geteilt, damit jeder Schritt der Suche kurz bleibt */
  function abschnitte(t) {
    const l = [];
    for (let i = 0; i < t.length || !l.length;) {
      let e = Math.min(t.length, i + GRENZE.abschnitt);
      if (e < t.length) { const z = t.lastIndexOf('\n', e - 1); if (z > i) e = z + 1; else if (/[\udc00-\udfff]/.test(t[e])) e--; }
      l.push(t.slice(i, e)); i = e;
      if (!t.length) break;
    }
    return l;
  }
  async function auslesen(a, blob, ab, fortschritt) {
    if (blob.size > GRENZE.datei) throw fehler('Datei zu groß', 'grenze');
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (a === 'pdf') { await pdfLaden(); if (ab.aborted) throw fehler('abgebrochen', 'abbruch'); return pdf(bytes, ab, fortschritt); }
    if (a === 'html' && bytes.length > GRENZE.html) throw fehler('HTML-Datei zu groß', 'grenze');
    let t = zeichen(bytes); if (a === 'html') t = htmlText(t);
    const zuviel = t.length > GRENZE.zeichen;
    return { seiten: abschnitte(zuviel ? t.slice(0, GRENZE.zeichen) : t), zustand: !t.trim() ? 'leer' : zuviel ? 'teil' : 'text', grund: zuviel ? 'nur der Anfang, danach zu viel Text' : '' };
  }

  /* ---------- Ablauf ---------- */
  function offen(alle) {
    const schon = new Set();
    return lesbare().filter(function (z) {
      const k = schluessel(z);
      if (!k || schon.has(k) || kopf(k) || fehlend.has(k)) return false;
      /* von selbst: nach Beginn der Nutzung Erfasstes, und was mit einer früheren Fassung der Auslesung schon einmal gelesen war */
      if (!alle && !(Date.parse(z.b.erfasst) >= seit) && !koepfe.has(k)) return false;
      schon.add(k); return true;
    });
  }
  function abbrechen() { const l = lauf; if (!l) return; lauf = null; l.ab.abort(); melden(); }
  async function datei(l, z) {
    const k = schluessel(z), gilt = function () { return lauf === l && !l.ab.signal.aborted && sitzung() && schluesselLesbar(k); };
    /* Grund nennen und weitergehen; ein früherer Text derselben Datei ist damit überholt */
    const gescheitert = async function (grund) { if (!gilt()) return; fehlend.set(k, grund); if (koepfe && koepfe.has(k)) await entfernen([k]).catch(function () {}); };
    l.gezielt.delete(k); l.getan.add(k); Object.assign(l, { schluessel: k, seite: 0 }); melden();
    try {
      const blob = await RIDB.get(z.f.anhang);
      if (!gilt()) return;
      if (!blob) { await gescheitert('Datei im lokalen Speicher nicht vorhanden'); return; }
      if (await rchHash(blob) !== hash(z)) { await gescheitert('Datei weicht von ihrer Prüfsumme ab'); return; }
      if (!gilt()) return;
      let x;
      try { x = await auslesen(art(z.f), blob, l.ab.signal, function (s) { if (lauf === l) { l.seite = s; melden(); } }); }
      catch (e) {
        /* Ein Abbruch ist allein am Auftrag zu erkennen. Alles ohne benannten Zustand ist unerwartet und wird genannt, damit der Lauf zur nächsten Datei kommt. */
        if (!gilt()) return;
        if (!e || e.zustand !== 'unlesbar' && e.zustand !== 'grenze') { await gescheitert(e && e.grund || 'Auslesung unerwartet gescheitert'); return; }
        x = { seiten: [], zustand: e.zustand, grund: e.grund };
      }
      if (!gilt()) return;
      await ablegen(l, k, z, x, gilt);
    } catch (e) { await gescheitert(e && e.grund || 'Text konnte nicht abgelegt werden'); }
  }
  /* Nächste Datei: ausdrücklich gewünschte zuerst, auch wenn sie schon gelesen sind; sonst jede offene einmal je Lauf */
  function naechste(l) {
    if (l.gezielt.size) { const z = lesbare().find(function (x) { return l.gezielt.has(schluessel(x)); }); if (z) return z; l.gezielt.clear(); }
    return offen(l.alle).find(function (z) { return !l.getan.has(schluessel(z)); }) || null;
  }
  /* Ein Lauf je Zeit über alle Fenster; eine Datei nach der anderen. wunsch: { alle: auch ältere, k: genau diese Datei }.
     Ergebnis: true, false (ein anderes Fenster liest gerade) oder null (abgebrochen oder Textspeicher nicht verfügbar). */
  function starten(wunsch) {
    if (!sitzung()) return Promise.resolve(null);
    if (lauf) { if (wunsch.alle) lauf.alle = true; if (wunsch.k) lauf.gezielt.add(wunsch.k); lauf.nochmal = true; return lauf.ende; }
    const l = lauf = { schluessel: null, seite: 0, ab: new AbortController(), alle: !!wunsch.alle, gezielt: new Set(wunsch.k ? [wunsch.k] : []), getan: new Set(), nochmal: false, ende: null };
    const aktiv = function () { return lauf === l && sitzung(); };
    l.ende = letzter = letzter.then(function () {
      return navigator.locks.request(SPERRE, { ifAvailable: true }, async function (s) {
        if (!s) { signatur = ''; return false; }   /* gleich noch einmal nachsehen */
        if (!aktiv()) return null;
        await laden(true);                          /* erst unter der Sperre steht fest, was andere Fenster abgelegt haben */
        do {
          l.nochmal = false; await aufraeumen();
          for (let z = aktiv() && naechste(l); z; z = aktiv() && naechste(l)) { await datei(l, z); await new Promise(function (ok) { setTimeout(ok, 0); }); }
        } while (l.nochmal && aktiv());
        const ok = lauf === l; if (ok) lauf = null;   /* ohne weiteres Warten, damit kein Wunsch zwischen Schleife und Ende verloren geht */
        return ok ? true : null;
      });
    }).catch(function () { return null; }).finally(function () { if (lauf === l) lauf = null; melden(); });
    return l.ende;
  }
  /* alle: auch ältere Unterlagen (Knopf) */
  async function lesen(alle) {
    if (!sitzung()) return false;
    await laden();
    return lauf || offen(alle).length ? starten({ alle: alle }) : false;
  }
  /* Genau diese Datei auf Wunsch erneut lesen; der bisherige Text bleibt, bis der neue ihn ersetzt */
  async function neu(z) {
    const k = schluessel(z);
    if (!k || !schluesselLesbar(k)) return false;
    fehlend.delete(k);
    return starten({ k: k });
  }
  /* Kurze Angabe zur Unterlage, '' ohne Datei */
  function zustand(z) {
    if (!z.f.anhang || z.f.dateiAusstehend) return '';
    const k = schluessel(z), x = k && kopf(k), seiten = function (n) { return n === 1 ? '1 Seite' : n + ' Seiten'; };
    if (!hash(z)) return 'Text nicht lesbar: Datei ohne Prüfsumme';
    if (!k) return 'Text wird bei diesem Dateiformat nicht gelesen';
    if (lauf && lauf.schluessel === k) return 'Text wird gelesen' + (lauf.seite ? ', Seite ' + lauf.seite : '') + ' …';
    if (fehlend.has(k)) return 'Text nicht lesbar: ' + fehlend.get(k);
    if (!x) return 'Text noch nicht gelesen';
    if (x.zustand === 'leer') return x.art === 'pdf' ? 'Kein Text enthalten (' + seiten(x.seiten) + ', vermutlich gescannt)' : 'Kein Text enthalten';
    if (x.zustand === 'text') return 'Text gelesen' + (x.art === 'pdf' ? ': ' + seiten(x.seiten) : '');
    if (x.zustand === 'teil') return 'Text teilweise gelesen: ' + x.grund;
    return 'Text nicht lesbar: ' + x.grund;
  }
  /* Takt: Änderungen am Profil bemerken, ohne an jeder Schreibstelle zu hängen. Verglichen wird alles, woran Auslesung und Aufräumen hängen, Eintrag für
     Eintrag und in der Reihenfolge: auch ein Tausch in der Mitte oder eine andere Sperre bei gleicher Anzahl fällt auf. Kein Hash über Dateien. */
  function bestand() {
    const R = PROFIL.recherche, z = [(PROFIL.gesperrt || []).join()];
    R.fassungen.forEach(function (f) { z.push(f.id + '\t' + f.hash + '\t' + f.anhang + '\t' + f.quelle + '\t' + f.typ + '\t' + f.dateiname + (f.dateiAusstehend ? '\t1' : '')); });
    R.beobachtungen.forEach(function (b) { z.push(b.id + '\t' + b.fassung + '\t' + b.erfasst + '\t' + (b.dossiers || []).join()); });
    R.quellen.forEach(function (q) { z.push(q.id + '\t' + q.fall); });
    R.faelle.forEach(function (f) { z.push(f.id); });
    return z.join('\n');
  }
  let arbeit = false;
  async function takten() {
    if (!sitzung()) { abbrechen(); signatur = ''; return; }
    if (lauf && lauf.schluessel && !schluesselLesbar(lauf.schluessel)) abbrechen();
    if (arbeit) return;
    const s = bestand();
    if (s === signatur) return;
    arbeit = true; signatur = s; melden();   /* offene Anzeigen richten sich sofort nach dem geänderten Bestand */
    try { await laden(); if (offen(false).length || ueberzaehlig().length) void starten({}); } catch (e) { /* ohne Textspeicher bleibt alles Übrige nutzbar */ } finally { arbeit = false; }
  }
  setInterval(takten, 2000);
  /* Auch eine Sperre, die beim Eintreffen der Meldung schon wieder aufgehoben ist, beendet den Lauf */
  new MutationObserver(function (l) { if (document.body.classList.contains('locked') || l.some(function (r) { return /(^|\s)locked(\s|$)/.test(r.oldValue || ''); })) { abbrechen(); signatur = ''; } }).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });

  /* Zeilen für die Unterlage in Dossier und X: Zustand des Texts und dieselbe Datei an anderer Stelle */
  function zeile(z) {
    if (!lesbare().some(function (x) { return x.b.id === z.b.id; })) return null;   /* auch am lesbaren Dossier nicht, wenn ein weiteres der Unterlage gesperrt ist */
    const t = zustand(z), g = gleiche(z), k = schluessel(z);
    if (!t) return null;
    return h('div', { class: 'note dok-zustand', 'data-beob': z.b.id }, h('span', null, t),
      g.length ? h('span', null, ' · Dieselbe Datei: ' + g.slice(0, 5).map(function (x) { return x.fall.id + ' ' + x.fall.titel + ' (' + x.b.id + ')'; }).join(', ') + (g.length > 5 ? ' und ' + (g.length - 5) + ' weitere' : '')) : null,
      k && !(lauf && lauf.schluessel === k) ? [' ', h('button', { type: 'button', class: 'dok-neu', onclick: function () { void neu(z).then(function (ok) { if (ok === false) meldung('Der Text wird gerade in einem anderen Fenster gelesen.'); }); } }, kopf(k) || fehlend.has(k) ? 'Erneut lesen' : 'Text lesen')] : null);
  }
  /* Nur die Zeilen selbst nachführen; Formulare daneben bleiben stehen */
  document.addEventListener('dokumente', function () {
    const alle = document.querySelectorAll('.dok-zustand[data-beob]');
    if (!alle.length) return;
    const nach = new Map(lesbare().map(function (z) { return [z.b.id, z]; }));
    alle.forEach(function (el) { const z = nach.get(el.dataset.beob), n = z && zeile(z); if (n) el.replaceWith(n); else el.remove(); });
  });
  return { LESER: LESER, GRENZE: GRENZE, lesbare: lesbare, hash: hash, schluessel: schluessel, art: art, kopf: kopf, gleiche: gleiche, zustand: zustand, zeile: zeile, text: text, laden: laden, lesen: lesen, neu: neu, offen: offen, abbrechen: abbrechen,
    laeuft: function () { return lauf ? { schluessel: lauf.schluessel, seite: lauf.seite } : null; }, grund: function (k) { return fehlend.get(k) || ''; }, _takt: takten, _bestand: bestand, _seit: function (t) { seit = t; seitFest = true; } };
})();
