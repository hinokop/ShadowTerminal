'use strict';
/* Suche in den Unterlagen (docs/dokumente-konzept.md, D2): Bereich "Suche" der Ablage. Klassisches Skript nach dokumente-modul.js und akten-modul.js.
   Durchsucht werden der ausgelesene Text und die Angaben der gerade lesbaren Unterlagen (DOKUMENTE.lesbare). Ergebnis und Ausschnitte stehen nur im
   Speicher und entfallen bei jeder Sperre. Jeder Treffer hängt an genau den Unterlagen in genau der Fassung, die durchsucht wurden (bezug); weicht
   der aktuelle Bestand davon ab, erscheint er nicht mehr, auch nicht bis zur nächsten Suche. Kein Netz, kein Suchindex. */
const DOKSUCHE = (function () {
  /* stueck, ueberlapp: Eine sehr lange Seite wird in Teilen verglichen, damit die Oberfläche bedienbar bleibt; der Überlapp ist weit länger als jede Frage */
  const GRENZE = { treffer: 200, zeit: 10000, scheibe: 12, frage: 200, stueck: 50000, ueberlapp: 2000 };
  /* Form, in der verglichen wird, samt Rückweg: pos[i] ist die Stelle des i-ten Zeichens im Original. Groß- und
     Kleinschreibung, Akzente, Ligaturen und Zeilenumbrüche fallen zusammen, ein Trennstrich am Zeilenende entfällt vor einem kleinen Buchstaben, nicht aber vor und, oder (Ergänzungsstrich: Pflege- und Hilfsdienst). */
  const BUCHSTABE = /\p{L}/u, KLEIN = /\p{Ll}/u, MARKE = /\p{M}/gu, AKZENT = /\p{M}/u;
  const BINDEWORT = /^(?:und|oder|bzw|sowie|bis|noch)(?!\p{L})/u, TRENNUNG = /(\p{L})[-\u2010][^\S\r\n]*[\r\n]\s*(?!(?:und|oder|bzw|sowie|bis|noch)(?!\p{L}))(?=\p{Ll})/gu;
  const EINZELN = { 'ß': 'ss', 'ẞ': 'ss', 'æ': 'ae', 'Æ': 'ae', 'ø': 'o', 'Ø': 'o', 'œ': 'oe', 'Œ': 'oe', 'ł': 'l', 'Ł': 'l', 'đ': 'd', 'Đ': 'd', '‐': '-', '‑': '-', '–': '-', '—': '-', '„': '"', '“': '"', '”': '"', '»': '"', '«': '"', '’': "'", '‘': "'", '‚': "'" };
  function form(s) {
    const teile = [];
    let pos = new Uint32Array(s.length + 64), n = 0, stueck = '', leer = true;
    const dazu = function (t, i) { if (n + t.length >= pos.length) { const g = new Uint32Array(pos.length * 2 + t.length); g.set(pos); pos = g; } for (let j = 0; j < t.length; j++) pos[n++] = i; stueck += t; if (stueck.length > 4096) { teile.push(stueck); stueck = ''; } leer = false; };
    for (let i = 0; i < s.length;) {
      const c = s.charCodeAt(i);
      if (c === 45 || c === 0x2010) {
        let j = i + 1, neu = false;
        while (j < s.length && /\s/.test(s[j])) { if (s[j] === '\n' || s[j] === '\r') neu = true; j++; }
        if (neu && j < s.length && i > 0 && BUCHSTABE.test(s[i - 1])) { if (!KLEIN.test(s[j])) dazu('-', i); else if (BINDEWORT.test(s.slice(j, j + 7))) { dazu('- ', i); leer = true; } i = j; continue; }
        dazu('-', i); i++; continue;
      }
      if (c > 96 && c < 123 || c > 47 && c < 58) { dazu(s[i], i); i++; continue; }
      if (c > 64 && c < 91) { dazu(String.fromCharCode(c + 32), i); i++; continue; }
      if (c === 32 || c === 10 || c === 13 || c === 9 || c === 160 || c > 127 && /\s/.test(s[i])) { if (!leer) { dazu(' ', i); leer = true; } i++; continue; }
      if (c === 0xad || c === 0x200b || c === 0xfeff) { i++; continue; }
      if (c < 128) { dazu(s[i], i); i++; continue; }
      const z = String.fromCodePoint(s.codePointAt(i));
      dazu(Object.hasOwn(EINZELN, z) ? EINZELN[z] : z.normalize('NFKD').replace(MARKE, '').toLowerCase().replace(/ß/g, 'ss'), i); i += z.length;
    }
    teile.push(stueck);
    return { t: teile.join(''), pos: pos };
  }
  /* Wörter und "Wortfolgen". Zu ae, oe, ue gehört eine zweite Form (Ueberlingen); sie zählt nur, wo im Original wirklich ein Umlaut steht. */
  function zerlegen(frage) {
    const w = [], s = String(frage || '').slice(0, GRENZE.frage).replace(/[„“”»«]/g, '"');
    s.replace(/"([^"]*)"?|([^\s"]+)/g, function (_, folge, wort) { const t = form(folge !== undefined ? folge : wort).t.trim(); if (t && !w.some(function (x) { return x.t === t; })) { const u = t.replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u'); w.push({ t: t, u: u !== t ? u : null }); } return ''; });
    return w.some(function (x) { return x.t.length > 1; }) ? w : [];   /* ein einzelnes Zeichen zählt nur neben einem Wort: Artikel 5 */
  }
  const UMLAUT = /[äöüÄÖÜ]|[aouAOU]\u0308/;
  /* Teile [Beginn, Ende, Ende samt Überlapp]. Geteilt wird hinter einem Wort; gibt es dort keinen Zwischenraum, an der Grenze selbst. */
  function stuecke(s) {
    const l = [];
    for (let a = 0; a < s.length || !l.length;) {
      let e = Math.min(s.length, a + GRENZE.stueck);
      if (e < s.length) {
        let i = e;
        while (i > a + 1 && i > e - GRENZE.ueberlapp && !(/\s/.test(s[i]) && /[\p{L}\p{N}]/u.test(s[i - 1]))) i--;
        if (/\s/.test(s[i]) && i > a + 1) e = i; else if (/[\udc00-\udfff]/.test(s[e]) && e > a + 1) e--;
      }
      l.push([a, e, Math.min(s.length, e + GRENZE.ueberlapp)]); a = e;
      if (!s.length) break;
    }
    return l;
  }
  /* Alle Stellen aller Wörter auf einer Seite, oder null, wenn eines fehlt. Zwischen zwei Teilen einer langen Seite hält die Suche kurz an (yield). */
  function* stellenStueckweise(original, woerter, hoechstens) {
    if (!woerter.length) return null;
    const l = [], gefunden = woerter.map(function () { return false; });
    let anzahl = 0;
    for (const [a, e, x] of stuecke(original)) {
      if (a) yield;
      const f = form(a || x < original.length ? original.slice(a, x) : original);
      woerter.forEach(function (w, nr) {
        let da = false;
        const suche = function (t, pruefen) {
          for (let i = f.t.indexOf(t); i >= 0; i = f.t.indexOf(t, i + t.length)) {
            const von = a + f.pos[i], letztes = a + f.pos[i + t.length - 1];
            if (von >= e) break;   /* beginnt im Überlapp und gehört damit zum nächsten Teil */
            let bis = letztes + String.fromCodePoint(original.codePointAt(letztes)).length;
            while (bis < original.length && AKZENT.test(original[bis])) bis++;   /* zerlegter Umlaut am Ende gehört dazu, ein Trennzeichen dahinter nicht */
            if (pruefen && !UMLAUT.test(original.slice(von, bis))) continue;
            anzahl++; if (l.length < hoechstens || !da && !gefunden[nr]) l.push({ von: von, bis: bis }); da = true;   /* jedes Wort mindestens einmal */
          }
        };
        suche(w.t, false); if (w.u) suche(w.u, true);
        if (da) gefunden[nr] = true;
      });
    }
    if (gefunden.includes(false)) return null;
    l.sort(function (a, b) { return a.von - b.von || b.bis - a.bis; });
    return { anzahl: anzahl, stellen: l.filter(function (x, i) { return !i || x.von >= l[i - 1].bis; }) };
  }
  function stellen(original, woerter, hoechstens) { const g = stellenStueckweise(original, woerter, hoechstens); let x = g.next(); while (!x.done) x = g.next(); return x.value; }
  /* Ausschnitt um eine Stelle als Liste von [Text, hervorgehoben]; Wortlaut des Originals; nur Umbrüche werden zu Leerzeichen und Worttrennungen am Zeilenende aufgelöst */
  function ausschnitt(original, alle, stelle, breite) {
    let a = Math.max(0, stelle.von - breite), e = Math.min(original.length, stelle.bis + breite);
    while (a > 0 && a < stelle.von && !/\s/.test(original[a - 1])) a++;
    while (e < original.length && e > stelle.bis && !/\s/.test(original[e])) e--;
    const glatt = function (s) { return s.replace(TRENNUNG, '$1').replace(/\s+/g, ' '); }, z = [[(a > 0 ? '… ' : ''), false]];
    let i = a;
    alle.forEach(function (x) { if (x.von < i || x.bis > e) return; z.push([glatt(original.slice(i, x.von)), false], [glatt(original.slice(x.von, x.bis)), true]); i = x.bis; });
    z.push([glatt(original.slice(i, e)) + (e < original.length ? ' …' : ''), false]);
    return z.filter(function (x) { return x[0]; });
  }
  /* Angaben, unter denen eine Unterlage auch ohne lesbaren Text gefunden wird */
  function angaben(z) { return [z.f.dateiname, z.q.herkunft, z.q.notiz, z.b.pruefung && z.b.pruefung.notiz, z.b.zitat].filter(Boolean).join('\n'); }
  function pause() { return new Promise(function (ok) { const k = new MessageChannel(); k.port1.onmessage = function () { k.port1.close(); ok(); }; k.port2.postMessage(0); }); }
  /* Woran Treffer und Abdeckung hängen: die Unterlage, ihr Fall, ihre Fassung und Datei, der abgelegte Text und die Angaben, so wie sie durchsucht wurden */
  function bezug(z) {
    const k = DOKUMENTE.schluessel(z), x = k && DOKUMENTE.kopf(k);
    return JSON.stringify([z.b.id, z.fall.id, z.f.id, z.f.anhang || null, k || z.f.hash || null, x ? [x.leser, x.zustand, x.seiten, x.zeichen] : null, angaben(z)]);
  }
  /* Ergebnis: { frage, treffer, abdeckung, mehr, zeit } oder null, wenn die Suche nicht mehr gilt. Dieselbe Datei an mehreren Stellen ist ein
     Treffer mit mehreren Unterlagen (bezuege). gilt() wird nach jedem Warten gefragt, die Grenzen vor jeder Unterlage, jeder Seite und jedem Teil
     einer langen Seite. abdeckung: je Unterlage (bezug), was von ihrer Datei wirklich durchsucht ist: 'voll', 'teil', 'ohne' oder 'keine' Datei; fehlt
     sie darin, sind auch ihre Angaben nicht durchsucht. */
  async function suchen(frage, fall, gilt) {
    const woerter = zerlegen(frage), t0 = performance.now(), WEG = {};
    if (!woerter.length) return null;
    await DOKUMENTE.laden(true);
    if (!gilt()) return null;
    const alle = DOKUMENTE.lesbare().filter(function (z) { return !fall || z.fall.id === fall; }).sort(function (a, b) { return String(b.b.erfasst).localeCompare(String(a.b.erfasst)); });
    const nach = new Map(), treffer = [], abdeckung = new Map();
    alle.forEach(function (z) { const k = DOKUMENTE.schluessel(z) || 'ohne|' + z.b.id; if (nach.has(k)) nach.get(k).push(z); else nach.set(k, [z]); });
    let scheibe = performance.now(), mehr = false, zeit = false;
    const halt = async function () {
      if (performance.now() - scheibe > GRENZE.scheibe) { await pause(); scheibe = performance.now(); if (!gilt()) throw WEG; }
      if (treffer.length >= GRENZE.treffer) mehr = true; else if (performance.now() - t0 > GRENZE.zeit) zeit = true;
      return mehr || zeit;
    };
    try {
      for (const [k, l] of nach) {
        if (await halt()) break;
        const kopf = DOKUMENTE.kopf(k), seiten = kopf && kopf.zeichen && (kopf.zustand === 'text' || kopf.zustand === 'teil') ? await DOKUMENTE.text(k) : null;
        if (!gilt()) return null;
        const fertig = [];
        for (const z of l) {
          if (await halt()) break;
          const o = angaben(z), x = stellen(o, woerter, 20), bz = bezug(z);
          fertig.push(bz); abdeckung.set(bz, z.f.anhang ? 'ohne' : 'keine');
          if (x) treffer.push({ id: z.b.id, bezuege: [bz], schluessel: null, seite: 0, anzahl: x.anzahl, teile: [ausschnitt(o, x.stellen, x.stellen[0], 90)] });
        }
        if (mehr || zeit) break;
        let i = 0;
        for (; seiten && i < seiten.length; i++) {
          if (await halt()) break;
          const g = stellenStueckweise(seiten[i], woerter, 200); let y = g.next();
          while (!y.done && !await halt()) y = g.next();
          if (!y.done) break;
          const x = y.value;
          if (!x) continue;
          const teile = []; let ab = -1;
          for (const s of x.stellen) { if (teile.length === 3) break; if (s.von < ab) continue; teile.push(ausschnitt(seiten[i], x.stellen, s, 110)); ab = s.bis + 110; }
          treffer.push({ id: l[0].b.id, bezuege: fertig, schluessel: k, leser: kopf.leser, seite: i + 1, seiten: seiten.length, art: kopf.art, anzahl: x.anzahl, stellen: x.stellen, teile: teile });
        }
        if (seiten && i) fertig.forEach(function (bz) { abdeckung.set(bz, i === seiten.length && kopf.zustand === 'text' ? 'voll' : 'teil'); });
        if (mehr || zeit) break;
      }
    } catch (e) { if (e === WEG) return null; throw e; }
    if (!gilt()) return null;
    return { frage: frage, treffer: treffer, abdeckung: abdeckung, mehr: mehr, zeit: zeit };
  }
  return { GRENZE: GRENZE, form: form, zerlegen: zerlegen, stellen: stellen, ausschnitt: ausschnitt, bezug: bezug, suchen: suchen };
})();

/* ---------- Oberfläche ---------- */
const DOK_UI = { frage: '', fall: '', ergebnis: null, wahl: null, lauf: 0, sucht: false, stand: '' };
function dokSichtbar() { return STATE && STATE.ui.modul === 'akten' && AK_BEREICH === 'suche' && !!$('dok-liste'); }
/* Was gerade durchsucht werden dürfte, in welcher Fassung; ändert es sich, gilt ein Ergebnis nicht mehr */
function dokStand() { return DOKUMENTE.lesbare().map(DOKSUCHE.bezug).join('\n'); }
/* Treffer mit genau den Unterlagen, die jetzt lesbar und noch dieselben sind wie beim Durchsuchen. Sofort bei jedem Zeichnen, nicht erst nach neuer Suche. */
function dokTreffer() {
  if (!DOK_UI.ergebnis) return [];
  const nach = new Map(DOKUMENTE.lesbare().map(function (z) { return [DOKSUCHE.bezug(z), z]; }));
  return DOK_UI.ergebnis.treffer.map(function (t, i) { return { t: t, nr: i, zs: t.bezuege.map(function (b) { return nach.get(b); }).filter(function (z) { return z && (!DOK_UI.fall || z.fall.id === DOK_UI.fall); }) }; }).filter(function (x) { return x.zs.length; });
}
/* Unterlage eines angezeigten Treffers, wie sie jetzt ist, oder null, wenn der Treffer nicht mehr zu ihr gehört. Vor jedem Öffnen und Wechseln. */
function dokAktuell(t, b) {
  const s = dokSchluessel(t), x = dokTreffer().find(function (y) { return dokSchluessel(y.t) === s; });
  return x && x.zs.find(function (z) { return z.b.id === b; }) || null;
}
async function dokSuchen() {
  const nr = ++DOK_UI.lauf, frage = DOK_UI.frage, fall = DOK_UI.fall, stand = dokStand();
  const gilt = function () { return nr === DOK_UI.lauf && !document.body.classList.contains('locked') && !Zugang.beendet() && dokStand() === stand; };
  DOK_UI.sucht = DOKSUCHE.zerlegen(frage).length > 0;
  if (dokSichtbar()) { if (DOK_UI.ergebnis && DOK_UI.stand !== stand) dokZeichnen(); else dokStandZeichnen(); }   /* geänderter Bestand: überholte Treffer sofort entfernen */
  let e = null, fehler = false;
  try { e = await DOKSUCHE.suchen(frage, fall, gilt); } catch (x) { fehler = true; }
  if (nr !== DOK_UI.lauf) return;
  DOK_UI.sucht = false;
  if (!fehler && !e && DOKSUCHE.zerlegen(frage).length && !document.body.classList.contains('locked') && !Zugang.beendet() && dokStand() !== stand) { void dokSuchen(); return; }   /* der Bestand hat sich währenddessen geändert */
  /* derselbe Treffer bleibt gewählt, wenn eine erneute Suche ihn wieder nennt */
  const alt = DOK_UI.wahl !== null && DOK_UI.ergebnis ? dokSchluessel(DOK_UI.ergebnis.treffer[DOK_UI.wahl]) : null, wieder = alt && e ? e.treffer.findIndex(function (t) { return dokSchluessel(t) === alt; }) : -1;
  DOK_UI.ergebnis = e; DOK_UI.stand = stand; DOK_UI.wahl = wieder < 0 ? null : wieder;
  if (fehler) meldung('Die Texte der Unterlagen sind nicht lesbar.');
  if (dokSichtbar()) dokZeichnen();
}
function dokSchluessel(t) { return JSON.stringify([t.schluessel, t.seite, t.schluessel ? '' : t.id, t.teile]); }
function dokHervor(teile) { return teile.map(function (x) { return x[1] ? h('mark', null, x[0]) : x[0]; }); }
function dokOrt(t) { return !t.seite ? 'Angaben' : t.art === 'pdf' ? 'Seite ' + t.seite : t.seiten > 1 ? 'Abschnitt ' + t.seite : 'Text'; }
function dokName(z) { return z.f.dateiname || z.q.herkunft || 'Textunterlage'; }
function dokZeilen() {
  const l = dokTreffer();
  if (!l.length) return h('li', null, h('p', { class: 'note' }, DOK_UI.sucht ? 'Suche läuft …' : !DOKSUCHE.zerlegen(DOK_UI.frage).length ? 'Mindestens zwei Zeichen eingeben. Mehrere Wörter müssen auf derselben Seite stehen; eine Wortfolge in Anführungszeichen setzen.' : DOK_UI.ergebnis ? 'Keine Treffer.' : ''));
  return l.map(function (x) {
    return h('li', null, h('button', { type: 'button', id: 'dok-t-' + x.nr, 'aria-current': DOK_UI.wahl === x.nr ? 'true' : null, onclick: function () { dokWaehlen(x.nr); } },
      h('span', { class: 'mld-zeit' }, dokOrt(x.t)), h('span', { class: 'mld-titel' }, dokHervor(x.t.teile[0])),
      h('span', { class: 'mld-neben' }, dokName(x.zs[0]) + ' · ' + x.zs.map(function (z) { return z.fall.titel; }).filter(function (t, i, a) { return a.indexOf(t) === i; }).join(', ') + (x.t.anzahl > 1 ? ' · ' + x.t.anzahl + ' Stellen' : ''))));
  });
}
function dokWaehlen(nr) {
  DOK_UI.wahl = nr;
  $('dok-liste').querySelectorAll('button[aria-current]').forEach(function (b) { b.removeAttribute('aria-current'); });
  const b = $('dok-t-' + nr); if (b) b.setAttribute('aria-current', 'true');
  dokDetailZeichnen();
}
function dokTaste(ev) {
  if (ev.ctrlKey || ev.altKey || ev.metaKey || ev.shiftKey || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(ev.key)) return;
  const b = Array.from($('dok-liste').querySelectorAll('button')), i = b.indexOf(document.activeElement);
  if (i < 0) return;
  ev.preventDefault();
  const z = b[ev.key === 'Home' ? 0 : ev.key === 'End' ? b.length - 1 : Math.max(0, Math.min(b.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))];
  z.focus(); dokWaehlen(Number(z.id.slice(6)));
}
function dokDetail(x) {
  const t = x.t, z = x.zs[0], seite = t.art === 'pdf' ? t.seite : 0, vorschau = z.f.anhang && !z.f.dateiAusstehend ? h('div', { id: 'dok-vorschau', class: 'top', 'aria-live': 'polite' }, 'Vorschau wird geladen …') : null;
  if (vorschau) setTimeout(function () { const y = vorschau.isConnected && dokAktuell(t, z.b.id); if (y) void akDateivorschau(y.f, vorschau, y.b.id, seite); }, 0);
  return h('div', null, h('h3', null, dokName(z)),
    h('dl', { class: 'fields' }, feld('Fundort', seite ? 'Seite ' + seite + ' von ' + t.seiten : t.seite ? 'Text der Datei' + (t.seiten > 1 ? ', Abschnitt ' + t.seite + ' von ' + t.seiten : '') : 'Angaben zur Unterlage'), feld('Stellen', String(t.anzahl)),
      x.zs.map(function (y) { return feld('Fall', y.fall.id + ' ' + y.fall.titel + ' · ' + y.b.id, 'full'); })),
    t.teile.map(function (a) { return h('p', { class: 'mld-text' }, dokHervor(a)); }),
    h('div', { class: 'row top' }, vorschau ? h('button', { type: 'button', id: 'dok-oeffnen', onclick: function () { const y = dokAktuell(t, z.b.id); if (y) rchOeffnen(y, null, seite || null); else dokVeraltet(); } }, seite ? 'Seite öffnen' : 'Datei öffnen') : null,
      h('button', { type: 'button', id: 'dok-zum-fall', onclick: function () { dokZumFall(t, z.b.id); } }, 'Im Fall zeigen')), vorschau);
}
/* In X am Eintrag der Unterlage; geprüft wird nach dem Modulwechsel noch einmal */
function dokVeraltet() { meldung('Der Treffer ist nicht mehr aktuell.'); if (dokSichtbar()) dokZeichnen(); }
function dokZumFall(t, b) {
  const da = function () { return dokAktuell(t, b); }, los = function () {
    const z = da(); if (!z) return false;
    X_VIEW.id = z.fall.id; X_VIEW.keine = false; X_VIEW.vorschau = null; renderModule();
    const e = $('x-eintrag-' + b); if (e) { e.scrollIntoView({ block: 'center' }); e.focus({ preventScroll: true }); }
    return true;
  };
  if (!da()) { dokVeraltet(); return; }
  if (PROFIL.v === 3) { void v3ModulDanach('x', function () { return !!da(); }, los); return; }
  dispatch({ type: 'NAVIGATION', modul: 'x' }); los();
}
function dokDetailZeichnen() {
  const ziel = $('dok-detail'), x = DOK_UI.wahl === null ? null : dokTreffer().find(function (y) { return y.nr === DOK_UI.wahl; });
  const k = x ? dokSchluessel(x.t) + x.zs.map(function (z) { return z.b.id + ' ' + z.f.id + ' ' + z.f.anhang + ' ' + z.fall.id; }) : '';
  if (ziel.firstChild && ziel.dataset.k === k) return;   /* eine offene Vorschau bleibt stehen */
  ziel.dataset.k = k; akVorschauFreigeben();
  ziel.replaceChildren(x ? dokDetail(x) : h('p', { class: 'note' }, DOK_UI.ergebnis && dokTreffer().length ? 'Treffer aus der Liste wählen.' : ''));
}
function dokAnzahl(n, eins, viele) { return n + ' ' + (n === 1 ? eins : viele); }
/* Nur was von den jetzt lesbaren Unterlagen belegt ist: Dateitext vollständig oder teilweise, Angaben gesondert, wenn die Suche vorher anhielt */
function dokAbdeckung(e, lesbar) {
  const l = lesbar.map(function (z) { return e.abdeckung.get(DOKSUCHE.bezug(z)) || ''; }), zahl = function (x) { return l.filter(function (y) { return y === x; }).length; };
  const datei = lesbar.filter(function (z) { return z.f.anhang; }).length, teil = zahl('teil'), ang = l.filter(Boolean).length;
  return (datei ? ' · Dateitext von ' + zahl('voll') + ' der ' + dokAnzahl(datei, 'Datei', 'Dateien') + ' vollständig durchsucht' + (teil ? ', von ' + teil + ' teilweise' : '') : '') + (ang < lesbar.length ? ' · Angaben von ' + ang + ' der ' + dokAnzahl(lesbar.length, 'Unterlage', 'Unterlagen') + ' durchsucht' : '');
}
function dokStandZeichnen() {
  const el = $('dok-stand'), lesbar = DOKUMENTE.lesbare().filter(function (z) { return !DOK_UI.fall || z.fall.id === DOK_UI.fall; }), e = DOK_UI.ergebnis, l = DOKUMENTE.laeuft(), alt = DOKUMENTE.offen(true).length;
  if (!el) return;
  const ohne = lesbar.filter(function (z) { const k = DOKUMENTE.schluessel(z), x = k && DOKUMENTE.kopf(k); return z.f.anhang && !(x && x.zustand === 'text'); });
  const text = DOK_UI.sucht ? 'Suche läuft …' : e ? dokAnzahl(dokTreffer().length, 'Treffer', 'Treffer') + (e.mehr ? ', dort angehalten' : '') + (e.zeit ? ', nach ' + DOKSUCHE.GRENZE.zeit / 1000 + ' Sekunden angehalten' : '') + dokAbdeckung(e, lesbar) : dokAnzahl(lesbar.length, 'Unterlage', 'Unterlagen') + ' in Fällen';
  el.replaceChildren.apply(el, [h('span', { role: 'status' }, text + (l ? ' · Texte werden gelesen …' : '')),
    alt && !l ? h('button', { type: 'button', id: 'dok-lesen', onclick: function () { void DOKUMENTE.lesen(true).then(function (ok) { if (ok === false && DOKUMENTE.offen(true).length) meldung('Die Texte werden gerade in einem anderen Fenster gelesen.'); }); } }, dokAnzahl(alt, 'Unterlage', 'Unterlagen') + ' lesen') : null,
    l ? h('button', { type: 'button', id: 'dok-anhalten', onclick: function () { DOKUMENTE.abbrechen(); } }, 'Anhalten') : null,
    ohne.length ? h('details', { id: 'dok-ohne', open: !!($('dok-ohne') && $('dok-ohne').open) }, h('summary', null, 'Nicht oder nur teilweise durchsuchbar: ' + ohne.length),
      h('ul', { class: 'x-items' }, ohne.slice(0, 50).map(function (z) { return h('li', null, h('strong', null, dokName(z)), h('span', { class: 'dim' }, ' ' + z.fall.titel), DOKUMENTE.zeile(z)); }), ohne.length > 50 ? h('li', { class: 'dim' }, 'und ' + (ohne.length - 50) + ' weitere') : null)) : null].filter(Boolean));
}
function dokZeichnen() {
  $('dok-liste').replaceChildren.apply($('dok-liste'), [].concat(dokZeilen()));
  dokDetailZeichnen(); dokStandZeichnen();
}
function dokAblage() {
  const F = DOK_UI, faelle = []; let uhr = null;
  DOKUMENTE.lesbare().forEach(function (z) { if (!faelle.some(function (f) { return f.id === z.fall.id; })) faelle.push(z.fall); });
  if (F.fall && !faelle.some(function (f) { return f.id === F.fall; })) F.fall = '';
  const jetzt = function () { clearTimeout(uhr); void dokSuchen(); };
  const p = panel('Suche in Unterlagen', null,
    h('form', { class: 'row mld-filter', role: 'search', onsubmit: function (ev) { ev.preventDefault(); jetzt(); } },
      h('div', { class: 'mld-such' }, h('label', { for: 'dok-frage' }, 'Suche'), h('input', { id: 'dok-frage', type: 'search', value: F.frage, maxlength: DOKSUCHE.GRENZE.frage, autocomplete: 'off', oninput: function (ev) { F.frage = ev.target.value; clearTimeout(uhr); uhr = setTimeout(jetzt, 250); } })),
      h('div', null, h('label', { for: 'dok-fall' }, 'Fall'), h('select', { id: 'dok-fall', value: F.fall, onchange: function (ev) { F.fall = ev.target.value; jetzt(); } }, h('option', { value: '' }, 'Alle Fälle'), faelle.map(function (f) { return h('option', { value: f.id }, f.titel); })))),
    h('div', { class: 'mld-layout' }, h('section', null, h('ul', { id: 'dok-liste', class: 'mld-liste', 'data-scroll': 'dok-liste', 'aria-label': 'Treffer', onkeydown: dokTaste }, dokZeilen())), h('section', { id: 'dok-detail', class: 'mld-detail', 'data-scroll': 'dok-detail', 'aria-label': 'Ausgewählter Treffer' })),
    h('div', { id: 'dok-stand', class: 'row top' }));
  setTimeout(function () {
    if (!dokSichtbar()) return;
    dokZeichnen();
    void DOKUMENTE.laden().then(function () { if (!dokSichtbar()) return; if (DOKSUCHE.zerlegen(DOK_UI.frage).length && (!DOK_UI.ergebnis || DOK_UI.stand !== dokStand()) && !DOK_UI.sucht) void dokSuchen(); else dokStandZeichnen(); }, function () { /* ohne Textspeicher: Stand bleibt leer */ });
  }, 0);
  return p;
}
/* Neu gelesener Text: eine offene Suche zieht nach, sobald der Lauf ruht */
document.addEventListener('dokumente', function () {
  if (!dokSichtbar()) return;
  const anders = !!DOK_UI.ergebnis && DOK_UI.stand !== dokStand();
  if (anders && !DOKUMENTE.laeuft() && !DOK_UI.sucht) void dokSuchen(); else if (anders) dokZeichnen(); else dokStandZeichnen();
});
/* Sperre: Ergebnis und Ausschnitte verschwinden aus dem Speicher, nicht nur aus der Anzeige */
new MutationObserver(function (l) {
  /* auch eine Sperre, die hier schon wieder aufgehoben ist */
  if (!(document.body.classList.contains('locked') || l.some(function (r) { return /(^|\s)locked(\s|$)/.test(r.oldValue || ''); })) || !(DOK_UI.ergebnis || DOK_UI.sucht)) return;
  DOK_UI.lauf++; DOK_UI.ergebnis = null; DOK_UI.wahl = null; DOK_UI.sucht = false;
  if ($('dok-liste')) dokZeichnen();
}).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true });
