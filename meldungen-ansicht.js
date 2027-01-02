'use strict';
/* Meldungen in der Oberfläche (docs/meldungen.md, M2): Bereich "Meldungen" der Ablage und Reiter "Meldungen" im Profil.
   Klassisches Skript nach meldungen-modul.js. Alle fremden Texte gelangen ausschließlich als Textknoten in die Seite (h()). */
const MLD_THEMEN = [['warnung', 'Warnungen'], ['natur', 'Naturereignisse'], ['blaulicht', 'Blaulicht'], ['regional', 'Regional'], ['nachrichten', 'Nachrichten'], ['welt', 'Welt'], ['cyber', 'Cyber'], ['recherche', 'Recherche']];
const MLD_REGIONEN = [['BE', 'Berlin'], ['NW', 'Nordrhein-Westfalen'], ['RP', 'Rheinland-Pfalz'], ['BW', 'Baden-Württemberg'], ['BY', 'Bayern'], ['HB', 'Bremen'], ['HH', 'Hamburg'], ['HE', 'Hessen'], ['MV', 'Mecklenburg-Vorpommern'], ['NI', 'Niedersachsen'], ['SL', 'Saarland'],
  ['SN', 'Sachsen'], ['ST', 'Sachsen-Anhalt'], ['SH', 'Schleswig-Holstein'], ['TH', 'Thüringen'], ['DE', 'Bundesweit']];
const MLD_ZEITRAUM = [['24', '24 Stunden'], ['72', '3 Tage'], ['168', '7 Tage'], ['', 'Alle']];
const MLD_STUFE = { extrem: 's-crit', hoch: 's-warn', mittel: 's-accent', gering: 's-dim' };
/* Nur im Speicher: Filter, Auswahl und letzter Stand der Liste */
const MLD_UI = { thema: '', quelle: '', region: '', stunden: '72', text: '', medium: false, max: 100, wahl: null, liste: null, mehr: false, stand: [], lauf: 0, zuordnen: false, offen: null, arbeit: false, pin: false, scroll: 0 };
function mldName(id) { const q = MELDUNGEN.quelle(id); return q ? q.name : id; }
function mldKurz(t) { const z = fmtZ(t); return z === '–' ? z : z.slice(0, 6) + ' ' + z.slice(11, 16) + 'Z'; }
function mldGilt(m) { return !m.beendet && (!m.bis || m.bis > Date.now()); }
const MLD_ZUSTAND = { gilt: 'gilt', unbestaetigt: 'nicht aktuell bestätigt', abgelaufen: 'abgelaufen', beendet: 'beendet' };
function mldZustand(m) { return MELDUNGEN.zustand(m, MLD_UI.stand, Date.now()); }
function mldSichtbar() { return STATE.ui.modul === 'akten' && AK_BEREICH === 'meldungen' && !!$('mld-liste'); }
function mldFilter() {
  const F = MLD_UI, f = { zusammen: true, gewaehlt: true, max: F.max + 1 };
  if (F.thema) f.thema = F.thema;
  if (F.quelle) f.quelle = F.quelle;
  if (F.region) f.region = F.region;
  if (F.text.trim()) f.text = F.text.trim();
  if (F.medium) f.medium = true;
  if (F.stunden) f.seit = Date.now() - Number(F.stunden) * 3600000;
  if (F.thema === 'warnung') { f.aktiv = true; delete f.seit; }   /* geltende Warnungen unabhängig vom Beginn */
  return f;
}
/* Bestand lesen und nur Liste, Zustandszeile und Detail neu zeichnen; ein älterer Lauf überschreibt keinen neueren */
async function mldLaden() {
  const nr = ++MLD_UI.lauf;
  let liste = null, stand = [], offen = null;
  try { [liste, stand, offen] = await Promise.all([MELDUNGEN.liste(mldFilter()), MELDUNGEN.stand(), MLD_UI.wahl && (MLD_UI.zuordnen || MLD_MEDIEN.laeuft(MLD_UI.wahl)) ? MELDUNGEN.hole(MLD_UI.wahl) : null]); } catch (e) { liste = null; }
  if (nr !== MLD_UI.lauf) return;
  MLD_UI.mehr = !!liste && liste.length > MLD_UI.max;
  MLD_UI.liste = liste ? liste.slice(0, MLD_UI.max) : null; MLD_UI.stand = stand; MLD_UI.offen = offen ? Object.assign({ auch: [] }, offen) : null;
  if (mldSichtbar()) mldZeichnen();
}
function mldZeichnen() {
  const el = $('mld-liste'), oben = el.scrollTop, act = document.activeElement, id = act && el.contains(act) ? act.id : null;
  el.replaceChildren.apply(el, mldZeilen());
  el.scrollTop = oben;
  if (id && $(id)) $(id).focus({ preventScroll: true });
  $('mld-stand').textContent = mldStandText();
  $('mld-abrufen').disabled = MELDUNGEN.laeuft();
  mldDetailZeichnen();
}
function mldDetailZeichnen() {
  const ziel = $('mld-detail');
  let m = (MLD_UI.liste || []).find(function (x) { return x.k === MLD_UI.wahl; });
  const spielt = MLD_MEDIEN.laeuft(MLD_UI.wahl);
  if (!m && (MLD_UI.zuordnen || spielt)) {   /* begonnenes Formular und laufende Wiedergabe bleiben, solange die Meldung noch im Bestand steht, auch wenn der Filter sie ausblendet */
    if (MLD_UI.offen && MLD_UI.offen.k === MLD_UI.wahl) m = MLD_UI.offen;
    else if (!MLD_UI.liste) m = MLD_MEDIEN.eintrag(MLD_UI.wahl);
    else if (spielt && !MLD_UI.zuordnen) { MLD_MEDIEN.schliessen(); meldung('Die Meldung steht nicht mehr im Bestand. Die Wiedergabe wurde beendet.'); }
    else { MLD_MEDIEN.schliessen(); MLD_UI.zuordnen = false; meldung('Die Meldung steht nicht mehr im Bestand. Die Zuordnung wurde nicht gespeichert.'); }
  }
  const vorher = ziel.dataset.k || '', stand = m ? MELDUNGEN.fassung(m) + mldZustand(m) : '';
  mldBestaetigung(m); mldZugeordnetZeigen(m);
  if (vorher === stand && ziel.firstChild) return;   /* ein begonnenes Zuordnungsformular bleibt beim Nachladen stehen */
  ziel.dataset.k = stand;
  const eingaben = m && MLD_UI.zuordnen && vorher.startsWith('[' + JSON.stringify(m.k)) ? mldEingaben() : null;
  ziel.replaceChildren(m ? mldDetail(m) : h('p', { class: 'note' }, MLD_UI.liste && MLD_UI.liste.length ? 'Meldung aus der Liste wählen.' : ''));
  if (eingaben) mldEingabenSetzen(eingaben);
  mldBestaetigung(m); mldZugeordnetZeigen(m);
}
/* Eine neue Fassung zeichnet das Detail neu; begonnene Eingaben des Zuordnungsformulars ziehen mit um */
function mldEingaben() { return Array.from($('mld-detail').querySelectorAll('#mld-form [id]')).filter(function (e) { return 'value' in e && e.type !== 'submit'; }).map(function (e) { return [e.id, e.value, e === document.activeElement]; }); }
function mldEingabenSetzen(l) {
  l.forEach(function (x) { const e = $(x[0]); if (!e) return; e.value = x[1]; if (e.tagName === 'SELECT') e.dispatchEvent(new Event('change', { bubbles: true })); });
  l.forEach(function (x) { if (x[2] && $(x[0])) $(x[0]).focus({ preventScroll: true }); });
}
/* ebenso getrennt: hängt am Profil und an den Dossiersperren, nicht an der Meldung */
function mldZugeordnetZeigen(m) {
  const el = $('mld-zugeordnet'), da = el && m ? mldZugeordnet(m) : [];
  if (!el) return;
  el.hidden = !da.length; el.textContent = da.length ? 'Bereits zugeordnet: ' + da.join(', ') : '';
}
/* Geltende Warnung: wann ihre Quelle den Stand zuletzt vollständig bestätigt hat; getrennt gezeichnet, damit ein begonnenes Formular bleibt */
function mldBestaetigung(m) {
  const el = $('mld-bestaetigt');
  if (!el || !m) return;
  const s = MLD_UI.stand.find(function (x) { return x.id === m.quelle; }), t = s && s.erfolg;
  const text = (t ? 'Zuletzt von der Quelle bestätigt: ' + fmtZ(t) + '.' : 'Von der Quelle noch nicht vollständig bestätigt.') + (MELDUNGEN.gestoert(m.quelle, MLD_UI.stand, Date.now()) ? ' Die Warnung kann inzwischen geändert oder aufgehoben sein.' : '');
  if (el.textContent !== text) el.textContent = text;
}
function mldStandText() {
  if (MELDUNGEN.laeuft()) return 'Abruf läuft …';
  const an = MELDUNGEN.QUELLEN.filter(function (q) { return MELDUNGEN.gewaehlt(q.id); }), s = MLD_UI.stand.filter(function (x) { return MELDUNGEN.gewaehlt(x.id); });
  const letzter = Math.max.apply(null, s.map(function (x) { return x.erfolg || 0; }).concat(0)), rang = function (x) { return MELDUNGEN.quelle(x.id).thema === 'warnung' ? 0 : 1; }, aus = s.filter(function (x) { return x.fehler; }).sort(function (a, b) { return rang(a) - rang(b); });   /* Warnquellen zuerst */
  const ohne = an.filter(function (q) { return !MELDUNGEN.erreichbar(q.id); }).length;
  return (letzter ? 'Letzter Abruf ' + fmtZ(letzter) : 'Noch kein Abruf') + (aus.length ? ' · Ohne aktuellen Stand: ' + aus.slice(0, 3).map(function (x) { return mldName(x.id); }).join(', ') + (aus.length > 3 ? ' und weitere' : '') : '') + (ohne ? ' · Ohne lokale Brücke fehlt ein Teil der Quellen' : '');
}
function mldZeilen() {
  const l = MLD_UI.liste;
  if (!l) return [h('li', null, h('p', { class: 'note' }, MLD_UI.lauf ? 'Der Zwischenspeicher ist nicht lesbar.' : 'Meldungen werden gelesen …'))];
  if (!l.length) return [h('li', null, h('p', { class: 'note' }, 'Keine Meldungen für diese Auswahl.'))];
  const z = l.map(function (m) {
    const gilt = mldGilt(m), zu = mldZustand(m);
    return h('li', { class: gilt ? null : 'mld-aus' }, h('button', { type: 'button', id: 'mld-' + m.k, 'aria-current': m.k === MLD_UI.wahl ? 'true' : null, onclick: function () { mldWaehlen(m.k); } },
      h('span', { class: 'mld-zeit' }, mldKurz(m.zeit)), h('span', { class: 'mld-titel' }, m.titel),
      h('span', { class: 'mld-neben' }, m.schwere ? h('span', { class: 'label ' + MLD_STUFE[m.schwere] }, m.schwere) : null, MLD_MEDIEN.kurz(m) ? h('span', { class: 'label' }, MLD_MEDIEN.kurz(m)) : null, (zu && zu !== 'gilt' ? MLD_ZUSTAND[zu] + ' · ' : '') + mldName(m.quelle) + (m.auch.length ? ', ' + m.auch.map(mldName).join(', ') : '') + (m.gebiet ? ' · ' + m.gebiet : ''))));
  });
  if (MLD_UI.mehr) z.push(h('li', null, h('button', { type: 'button', id: 'mld-weitere', class: 'mld-mehr', onclick: function () { MLD_UI.max += 100; void mldLaden(); } }, 'Weitere anzeigen')));
  return z;
}
function mldWaehlen(k) {
  if (k !== MLD_UI.wahl) { MLD_UI.zuordnen = false; MLD_MEDIEN.schliessen(); }   /* erneute Wahl derselben Meldung lässt ein begonnenes Formular stehen */
  MLD_UI.wahl = k;
  $('mld-liste').querySelectorAll('button[aria-current]').forEach(function (b) { b.removeAttribute('aria-current'); });
  const b = $('mld-' + k); if (b) b.setAttribute('aria-current', 'true');
  mldDetailZeichnen(); $('mld-detail').scrollTop = 0;
}
/* Pfeiltasten, Pos1 und Ende innerhalb der Liste */
function mldTaste(ev) {
  if (ev.ctrlKey || ev.altKey || ev.metaKey || ev.shiftKey || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(ev.key)) return;
  const b = Array.from($('mld-liste').querySelectorAll('button')), i = b.indexOf(document.activeElement);
  if (i < 0) return;
  ev.preventDefault();
  const z = b[ev.key === 'Home' ? 0 : ev.key === 'End' ? b.length - 1 : Math.max(0, Math.min(b.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))];
  z.focus(); if (z.id !== 'mld-weitere') mldWaehlen(z.id.slice(4));
}
/* Der aktuelle Eintrag zur angezeigten Meldung samt Stand der Quellen ({ m, stand }), oder null mit Hinweis, wenn sie entfallen oder geändert
   ist. Alles, was auf einen Klick hin die gezeigten Angaben weiterverwendet, geht hierüber und wartet danach auf nichts mehr, bevor es handelt;
   ein inzwischen verlassenes Modul bricht ohne Hinweis ab. */
async function mldAufnahme(m) {
  const modul = STATE.ui.modul, x = await MELDUNGEN.aufnahme(m.k), a = x && x.m;
  if (STATE.ui.modul !== modul || document.body.classList.contains('locked')) return null;
  if (a && MELDUNGEN.fassung(a) === MELDUNGEN.fassung(m)) return x;
  if (!x) { meldung('Die Meldungen werden gerade aktualisiert. Bitte erneut wählen.'); return null; }
  meldung(a ? 'Die Meldung wurde inzwischen geändert. Bitte prüfen und erneut wählen.' : 'Die Meldung steht nicht mehr im Bestand.');
  if (modul === 'karte') void MELDUNGEN_KARTE.laden(); else void mldLaden();
  return null;
}
async function mldAktuell(m) { const x = await mldAufnahme(m); return x && x.m; }
/* Ort einer Blaulichtmeldung aus ihrer Ortsmarke ("Mainz (ots)"), nur in den Ländern des Feeds und nur eindeutig. Bundesweite Feeds bleiben
   ohne Ort: Dort nennt die Marke den Sitz der Pressestelle. */
function mldOrt(m) {
  const q = MELDUNGEN.quelle(m.quelle);
  return m.thema !== 'blaulicht' || m.geo || !q.region || q.region === 'DE' ? null : ORTE.ausMarke(m.anriss, q.id === 'PP-BB' ? ['BE', 'BB'] : [q.region]);
}
function mldDetail(m) {
  const q = MELDUNGEN.quelle(m.quelle), warnung = m.thema === 'warnung', mitte = mldOrt(m), ort = m.geo && m.geo.type === 'Point' ? m.geo.coordinates[1] + ', ' + m.geo.coordinates[0] : null;
  const form = h('div', { id: 'mld-form' }); if (MLD_UI.zuordnen) form.append(mldForm(m));
  return h('div', null, h('h3', null, m.titel),
    h('dl', { class: 'fields' }, feld('Quelle', mldName(m.quelle) + (m.herausgeber && m.herausgeber !== mldName(m.quelle) ? ' · ' + m.herausgeber : '')), feld(warnung ? 'Beginn' : 'Veröffentlicht', m.veroeffentlicht ? fmtZ(m.veroeffentlicht) : 'nicht angegeben'), feld('Abgerufen', fmtZ(m.abruf)),
      m.beendet ? feld('Beendet', fmtZ(m.beendet)) : m.bis ? feld('Gültig bis', fmtZ(m.bis)) : null, m.schwere ? feld('Stufe', m.schwere) : null, mldZustand(m) ? feld('Zustand', MLD_ZUSTAND[mldZustand(m)]) : null, ort ? feld('Ort laut Quelle', ort) : null, mitte ? feld('Ort laut Meldung', mitte.name + (mitte.zusatz ? ' (' + mitte.zusatz + ')' : '') + '; die Karte zeigt die Ortsmitte, nicht den Einsatzort', 'full') : null, m.auch.length ? feld('Auch bei', m.auch.map(mldName).join(', '), 'full') : null, m.gebiet ? feld('Gebiet', m.gebiet, 'full') : null),
    m.text || m.anriss ? h('p', { class: 'mld-text' }, m.text || m.anriss) : warnung && m.geoVersion !== m.version ? h('p', { class: 'note' }, 'Der Warntext wird noch abgerufen.') : null,
    m.hinweis ? h('p', { class: 'mld-text' }, m.hinweis) : null, MLD_MEDIEN.knoten(m),
    h('div', { class: 'row top' }, m.link ? h('a', { class: 'mld-knopf', id: 'mld-original', href: m.link, target: '_blank', rel: 'noopener noreferrer', title: m.link }, 'Original öffnen') : null,
      m.geo && (!warnung || mldGilt(m)) && MELDUNGEN_KARTE.moeglich() ? h('button', { type: 'button', id: 'mld-karte', onclick: function () { MELDUNGEN_KARTE.zeigen(m); } }, 'Auf Karte zeigen') : null,
      mitte && MELDUNGEN_KARTE.moeglich() ? h('button', { type: 'button', id: 'mld-karte', onclick: function () { void MELDUNGEN_KARTE.zeigenOrt(m, mitte); } }, 'Ort auf Karte zeigen') : null,
      (mitte || (m.geo && (!warnung || mldGilt(m)))) && MELDUNGEN_KARTE.moeglich() ? h('button', { type: 'button', id: 'mld-pin', onclick: function () { void mldAlsPin(m); } }, 'Als Pin übernehmen') : null,
      h('button', { type: 'button', id: 'mld-zuordnen', 'aria-expanded': MLD_UI.zuordnen ? 'true' : 'false', onclick: function (ev) { MLD_UI.zuordnen = !MLD_UI.zuordnen; ev.currentTarget.setAttribute('aria-expanded', String(MLD_UI.zuordnen)); form.replaceChildren.apply(form, MLD_UI.zuordnen ? [mldForm(m)] : []); if (MLD_UI.zuordnen) form.scrollIntoView({ block: 'nearest' }); } }, 'Fall zuordnen')),
    warnung && mldGilt(m) ? h('p', { class: 'note', id: 'mld-bestaetigt' }, '') : null, form, h('p', { class: 'note', id: 'mld-zugeordnet', hidden: true }, ''),
    h('p', { class: 'note' }, 'Quelle: ' + q.vermerk + (mitte ? ' · ' + ORTE.VERMERK : '')));
}

/* ---------- Fallzuordnung ---------- */
/* Beleg ist ein eigenes Textblatt mit Titel, Quelle, Zeiten und Adresse; kein Volltext der Quelle (Rechte). Es läuft über den vorhandenen Eingang:
   Dateispeicher, Prüfsumme, Fallpaket und Rücknahme sind dieselben wie bei jeder anderen Unterlage. */
function mldDateiname(m) {
  let n = 5381;
  for (let i = 0; i < m.k.length; i++) n = (Math.imul(n, 33) ^ m.k.charCodeAt(i)) >>> 0;
  return 'meldung-' + m.quelle.toLowerCase() + '-' + new Date(m.zeit).toISOString().slice(0, 10) + '-' + n.toString(16).padStart(8, '0') + '.txt';
}
function mldBlatt(m) {
  const z = ['Titel:          ' + m.titel, 'Quelle:         ' + MELDUNGEN.quelle(m.quelle).vermerk, 'Veröffentlicht: ' + (m.veroeffentlicht ? fmtZ(m.veroeffentlicht) : 'nicht angegeben'), 'Abgerufen:      ' + fmtZ(m.abruf), 'Adresse:        ' + (m.link || 'nicht angegeben'), 'Kennung:        ' + m.id.replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g, ' ')];
  if (m.schwere) z.push('Stufe:          ' + m.schwere);
  if (m.gebiet) z.push('Gebiet:         ' + m.gebiet);
  if (m.geo && m.geo.type === 'Point') z.push('Ort laut Quelle: ' + m.geo.coordinates[1] + ', ' + m.geo.coordinates[0]);
  if (m.bis) z.push('Gültig bis:     ' + fmtZ(m.bis));
  if (m.beendet) z.push('Beendet:        ' + fmtZ(m.beendet));
  return 'MELDUNG\n\n' + z.join('\n') + '\n';
}
/* Fälle mit dem Blatt dieser Meldung; nur über Unterlagen, die X selbst lesbar zeigt (kein gesperrtes Dossier), sonst kein Hinweis */
function mldZugeordnet(m) {
  const name = mldDateiname(m);
  return PROFIL.recherche.faelle.filter(function (fall) {
    return xFallMaterial(fall).unterlagen.some(function (b) { return rchZuBeobachtung(b.id).f.dateiname === name && (b.dossiers || []).every(function (id) { return xDossierLesbar(entitaet(id)); }); });
  }).map(function (fall) { return fall.titel; });
}
/* Gewöhnlicher Pin im Profil, nur auf ausdrücklichen Klick und nur aus der gezeigten, noch geltenden Fassung: Titel der Meldung als Name, als
   Notiz woher die Lage stammt, die Angaben des Meldungsblatts und bei Warnungen ihr Zustand bei der Übernahme. Wie das Blatt am Fall bleibt er
   unverändert, auch wenn die Meldung abläuft. Ein vorhandener Pin derselben Meldung wird gezeigt statt verdoppelt. */
function mldPinLage(m) {
  const mitte = m.geo ? null : mldOrt(m), ll = m.geo ? MELDUNGEN_KARTE.innenpunkt(m.geo) : mitte && mitte.ll;
  if (!ll || Math.abs(ll[0]) > 85) return null;
  return { ll: ll, text: mitte ? ['Lage: Ortsmitte ' + mitte.name + (mitte.zusatz ? ' (' + mitte.zusatz + ')' : '') + ' laut Meldung, nicht der Einsatzort', 'Ortspunkt: GeoNames, CC BY 4.0, bearbeitet'] : ['Lage: ' + (m.geo.type === 'Point' ? 'Koordinaten der Quelle' : 'ein Punkt im Warngebiet, nicht der Ort eines Ereignisses')] };
}
/* Die letzte Zeile erkennt den Pin wieder, deshalb einzeilig und umkehrbar; wer sie ändert, löst die Erkennung */
function mldMarke(m) { return 'Meldung ' + m.k.replace(/[%\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, encodeURIComponent); }
function mldPinNotiz(m, lage, stand, t) {
  const zu = MELDUNGEN.zustand(m, stand, t), s = stand.find(function (x) { return x.id === m.quelle; });
  const fuss = (zu ? ['Zustand:        ' + MLD_ZUSTAND[zu] + ' (bei Übernahme)', 'Bestätigt:      ' + (s && s.erfolg ? fmtZ(s.erfolg) + ' (letzte vollständige Bestätigung der Quelle)' : 'nie vollständig')] : []).concat('Übernommen:     ' + fmtZ(t), mldMarke(m));
  const bauen = function (x) { return lage.text.concat(mldBlatt(x).replace(/^MELDUNG\n\n/, '').trim(), fuss).join('\n'); };
  const kurz = function (v, n) { return v && v.length > n ? v.slice(0, n - 1) + '…' : v; }, voll = bauen(m);
  /* Zu lang für ein Pinfeld: lange Angaben kürzen oder die Adresse weglassen, nie die Herkunft, den Zustand oder die Kennung */
  return voll.length <= 1500 ? voll : bauen(Object.assign({}, m, { titel: kurz(m.titel, 120), gebiet: kurz(m.gebiet, 120), link: m.link && m.link.length > 400 ? 'zu lang, siehe Kennung' : m.link }));
}
async function mldAlsPin(m) {
  if (MLD_UI.pin) return;
  MLD_UI.pin = true;
  try {
    const r = MELDUNGEN.rechte(), x = await mldAufnahme(m);
    if (!x) return;
    /* Ab hier bis zum Anlegen kein await: Zustand, Lage und Notiz stammen aus demselben Lesevorgang */
    const a = x.m, stand = x.stand, t = Date.now();
    if (MELDUNGEN.rechte() !== r) { meldung('Die Auswahl der Quellen hat sich geändert. Es wurde kein Pin angelegt.'); return; }
    if (['abgelaufen', 'beendet'].includes(MELDUNGEN.zustand(a, stand, t))) { meldung('Die Warnung gilt nicht mehr. Es wurde kein Pin angelegt.'); void mldLaden(); return; }
    const lage = mldPinLage(a);
    if (!lage) { meldung('Die Meldung hat keinen verwendbaren Ort. Es wurde kein Pin angelegt.'); return; }
    const marke = mldMarke(a), da = (PROFIL.pins || []).find(function (p) { return xPinLesbar(p) && String(p.notiz || '').split('\n').includes(marke); });
    if (da) { if (await mldPinZeigen(da.id)) meldung('Zu dieser Meldung besteht bereits ' + da.id + '.'); return; }
    const notiz = mldPinNotiz(a, lage, stand, t), vorher = new Set((PROFIL.pins || []).map(function (p) { return p.id; }));
    const e = await dispatch({ type: 'PIN_ANGELEGT', ll: lage.ll, name: a.titel, notiz: notiz }, { karteAnlage: true });
    const id = PROFIL.v === 3 ? (e && e.ok ? e.id : null) : VIEW.karte.auswahl;
    if (!id || vorher.has(id) || !(PROFIL.pins || []).some(function (p) { return p.id === id; })) { meldung(e && e.grund || 'Pin wurde nicht angelegt.'); return; }
    await mldPinZeigen(id); meldung(id + ' angelegt. Der Pin bleibt im Profil, auch wenn die Meldung abläuft.');
  } catch (x) { meldung('Pin konnte nicht angelegt werden.'); }
  finally { MLD_UI.pin = false; }
}
/* Wie xZurKarte: nach dem Modulwechsel zählt der dann gespeicherte Pin; ist er fort oder gesperrt, bleiben Lage und Kennung ungenannt */
async function mldPinZeigen(id) {
  const pin = function () { const p = (PROFIL.pins || []).find(function (x) { return x.id === id; }); return p && xPinLesbar(p) ? p : null; };
  if (!pin()) return false;
  const anders = STATE.ui.modul !== 'karte', los = function () {
    const p = pin(), K = VIEW.karte, neu = anders || K.reiter !== 'karte' || !$('k-v2-map');
    if (!p) return false;
    if (K.formEditor || karteMessungAktiv()) { renderModule(); return true; }   /* eine begonnene Form oder Messung bleibt unberührt */
    Object.assign(K, { reiter: 'karte', pick: null, messen: false, pinSetzen: false, zoneSetzen: false, zugriffSetzen: false }); K.ebenen.pins = true;
    const zoom = Math.max(K.zoom || 0, 11);
    if (neu) { Object.assign(K, { init: true, lat: p.ll[0], lon: p.ll[1], zoom: zoom, auswahl: id, popupVersatz: null }); karteBezugSetzen(id); renderModule(); }
    else { karteWaehlen(id, false); karteFlug(p.ll[0], p.ll[1], zoom, null, id); }
    return true;
  };
  if (!anders) return los();
  if (PROFIL.v === 3) return v3ModulDanach('karte', function () { return !!pin(); }, los);
  dispatch({ type: 'NAVIGATION', modul: 'karte' }); return los();
}
function mldForm(m) {
  return h('form', { onsubmit: function (ev) { ev.preventDefault(); void mldZuordnen(m, ev.currentTarget); } }, h('div', { class: 'pad' }, akZuordnungsfelder('mld'),
    feldZeile('Notiz (optional)', 'mld-notiz', h('input', { id: 'mld-notiz', name: 'notiz', maxlength: 300 })), h('button', { type: 'submit', id: 'mld-speichern', disabled: MLD_UI.arbeit || AK_EINGANG.arbeit }, 'Zuordnen'),
    h('p', { class: 'note' }, 'Am Fall gespeichert werden Titel, Quelle, Zeiten und Adresse.')));
}
async function mldZuordnen(m, form) {
  if (MLD_UI.arbeit || AK_EINGANG.arbeit) return;
  const e = form.elements, wert = function (x) { return { value: x }; };
  const w = { elements: { fall: wert(e.fall.value), titel: wert(e.titel.value), dossier: wert(e.dossier.value), notiz: wert(e.notiz.value), fundstelle: wert(''), ftTyp: wert('ganze Datei') } };
  if (!w.elements.dossier.value || !w.elements.fall.value || (w.elements.fall.value === '__neu' && !w.elements.titel.value.trim())) { meldung('Bitte ein verfügbares Dossier und einen Fall wählen oder benennen.'); return; }
  MLD_UI.arbeit = true;
  const vorher = AK_EINGANG.auswahl;
  try {
    const name = mldDateiname(m), datei = new File([mldBlatt(m)], name, { type: 'text/plain', lastModified: Date.now() }), hash = await rchHash(datei);
    /* zugeordnet wird nur, was noch im Bestand steht und was das Formular zeigte; geprüft unmittelbar vor dem Ablegen */
    const jetzt = await MELDUNGEN.hole(m.k);
    if (!jetzt) { void mldLaden(); return; }   /* schließt das Formular und nennt den Grund */
    if (mldBlatt(jetzt) !== mldBlatt(m)) { meldung('Die Meldung wurde inzwischen geändert. Bitte prüfen und erneut zuordnen.'); void mldLaden(); return; }
    /* Das Blatt eines gescheiterten Versuchs wird nur bei gleichem Inhalt weiterverwendet */
    const rest = akEingangSichtbar(akEingangLesen()).find(function (x) { return x.dateiname === name && x.hash === hash; });
    const neu = rest ? rest.anhang : await akEingangAblegen(datei);
    if (!neu) return;   /* nicht abgelegt; akEingangAblegen hat den Grund gemeldet */
    const eintrag = akEingangLesen().find(function (x) { return x.anhang === neu; });
    if (eintrag) await akEingangZuordnen(eintrag, w);
    if (akEingangVergeben().has(neu)) { MLD_UI.zuordnen = false; meldung('Meldung dem Fall zugeordnet.'); }   /* sonst bleibt das Blatt im Eingang, die Meldung darüber steht bereits */
  } catch (x) { meldung('Meldung konnte nicht zugeordnet werden.'); }
  finally {
    MLD_UI.arbeit = false;
    if (AK_EINGANG.auswahl === null || akEingangFrei(AK_EINGANG.auswahl)) AK_EINGANG.auswahl = vorher;
    if (STATE.ui.modul === 'akten') renderModule();
  }
}
function akEingangFrei(anhang) { try { return !akEingangSichtbar(akEingangLesen()).some(function (x) { return x.anhang === anhang; }); } catch (e) { return false; } }

/* ---------- Ablage ---------- */
/* Eine bestimmte Meldung in der Ablage öffnen (von der Karte); Filter, die sie verbergen könnten, werden zurückgesetzt */
function mldOeffnen(m) {
  Object.assign(MLD_UI, { thema: m.thema, quelle: '', region: '', stunden: '', text: '', max: 500, wahl: m.k, zuordnen: false, liste: null });
  AK_BEREICH = 'meldungen';
  const los = function () { renderModule(); void mldLaden().then(function () { const b = $('mld-' + m.k); if (b) b.scrollIntoView({ block: 'nearest' }); }); return true; };
  if (PROFIL.v === 3) return v3ModulDanach('akten', function () { return true; }, los);
  dispatch({ type: 'NAVIGATION', modul: 'akten' }); los();
}
function mldFreigabeText() {
  return [h('p', { class: 'pad' }, 'Nach dem Einschalten ruft die Anwendung die ausgewählten Quellen selbsttätig ab, solange das Fenster sichtbar ist: Warnungen alle 5 Minuten, Nachrichten alle 15 Minuten, übrige seltener.'),
    h('p', { class: 'note' }, 'Die Anbieter sehen dabei die Netzadresse dieses Anschlusses, wie beim Öffnen ihrer Seiten. Inhalte aus Dossiers, Fällen oder Karte werden nicht übertragen. Die Meldungen liegen nur in diesem Browser und nicht im Profil.')];
}
function mldEinschalten() { MELDUNGEN.freigabeSetzen(true); void mldAbrufen(); renderModule(); }
async function mldAbrufen() {
  const lauf = MELDUNGEN.aktualisieren({ erzwingen: true });
  if (mldSichtbar()) mldZeichnen();
  const r = await lauf;
  if (r && r.fehler) meldung('Meldungen: ' + r.fehler + '.');
  await mldLaden();
  if (STATE.ui.modul === 'profil' && VIEW.profilReiter === 'meldungen') void mldProfilStand();
}
function mldAblage() {
  if (!MELDUNGEN.freigegeben()) return panel('Meldungen', null, mldFreigabeText(), h('div', { class: 'row' }, h('button', { type: 'button', id: 'mld-einschalten', onclick: mldEinschalten }, 'Meldungen einschalten'), mldProfilKnopf()));
  const F = MLD_UI, neu = function (feld) { return function (ev) { F[feld] = ev.target.value; F.max = 100; if (feld === 'thema' || feld === 'region') { const q = MELDUNGEN.quelle(F.quelle); if (q && ((F.thema && q.thema !== F.thema) || (F.region && q.region !== F.region))) F.quelle = ''; } F.liste = null; renderModule(); }; };
  const wahl = function (id, text, feld, werte) { return h('div', null, h('label', { for: id }, text), h('select', { id: id, value: F[feld], onchange: neu(feld) }, werte.map(function (w) { return h('option', { value: w[0] }, w[1]); }))); };
  const an = MELDUNGEN.QUELLEN.filter(function (q) { return MELDUNGEN.gewaehlt(q.id); }), themen = MLD_THEMEN.filter(function (t) { return an.some(function (q) { return q.thema === t[0]; }); }), regionen = MLD_REGIONEN.filter(function (r) { return an.some(function (q) { return q.region === r[0]; }); });
  const quellen = an.filter(function (q) { return (!F.thema || q.thema === F.thema) && (!F.region || q.region === F.region); });
  let uhr = null;
  const p = panel('Meldungen', null,
    h('div', { class: 'row mld-filter' }, wahl('mld-thema', 'Thema', 'thema', [['', 'Alle Themen']].concat(themen)), wahl('mld-region', 'Region', 'region', [['', 'Alle Regionen']].concat(regionen)), wahl('mld-quelle', 'Quelle', 'quelle', [['', 'Alle Quellen']].concat(quellen.map(function (q) { return [q.id, q.name]; }))),
      F.thema === 'warnung' ? null : wahl('mld-zeitraum', 'Zeitraum', 'stunden', MLD_ZEITRAUM),
      h('div', { class: 'mld-such' }, h('label', { for: 'mld-text' }, 'Suche'), h('input', { id: 'mld-text', type: 'search', value: F.text, maxlength: 100, autocomplete: 'off', oninput: function (ev) { F.text = ev.target.value; F.max = 100; clearTimeout(uhr); uhr = setTimeout(function () { void mldLaden(); }, 200); } })),
      h('div', null, h('label', { for: 'mld-medien' }, 'Medien'), h('select', { id: 'mld-medien', value: F.medium ? 'ja' : '', onchange: function (ev) { F.medium = ev.target.value === 'ja'; F.max = 100; void mldLaden(); } }, h('option', { value: '' }, 'Alle'), h('option', { value: 'ja' }, 'Video oder Ton'))),
      h('button', { type: 'button', id: 'mld-abrufen', disabled: MELDUNGEN.laeuft(), onclick: function () { void mldAbrufen(); } }, 'Jetzt abrufen')),
    h('div', { class: 'mld-layout' }, h('section', null, h('ul', { id: 'mld-liste', class: 'mld-liste', 'data-scroll': 'mld-liste', 'aria-label': 'Meldungen', onkeydown: mldTaste }, mldZeilen())), h('section', { id: 'mld-detail', class: 'mld-detail', 'data-scroll': 'mld-detail', 'aria-label': 'Ausgewählte Meldung' })),
    h('div', { class: 'row top' }, h('span', { id: 'mld-stand', class: 'dim', role: 'status' }, mldStandText()), mldProfilKnopf()));
  /* Eine laufende Wiedergabe zieht ohne Unterbrechung in die neue Ansicht um: im selben Schritt, in dem die alte entfällt */
  const spielt = MLD_MEDIEN.eintrag(F.wahl);
  if (spielt) { const ziel = p.querySelector('#mld-detail'); ziel.dataset.k = MELDUNGEN.fassung(spielt) + mldZustand(spielt); ziel.replaceChildren(mldDetail(spielt)); }
  setTimeout(function () { if (mldSichtbar()) { mldDetailZeichnen(); void mldLaden(); } }, 0);
  return p;
}
function mldProfilKnopf() { return h('button', { type: 'button', id: 'mld-auswahl', onclick: function () { VIEW.profilReiter = 'meldungen'; dispatch({ type: 'NAVIGATION', modul: 'profil' }); } }, 'Quellen auswählen'); }

/* ---------- Profil ---------- */
function mldProfil() {
  const an = MELDUNGEN.freigegeben();
  const thema = function (t) {
    const q = MELDUNGEN.QUELLEN.filter(function (x) { return x.thema === t[0]; });
    const alle = function (wert) { return function () { MELDUNGEN.waehlen(q.map(function (x) { return x.id; }), wert); MLD_UI.liste = null; renderModule(); }; };
    return h('section', { class: 'top' }, h('div', { class: 'row' }, h('h3', { style: 'padding:0;flex:1 1 auto' }, t[1]), h('button', { type: 'button', id: 'mld-alle-' + t[0], onclick: alle(true) }, 'Alle'), h('button', { type: 'button', id: 'mld-keine-' + t[0], onclick: alle(false) }, 'Keine')),
      h('div', { class: 'pad mld-quellen' }, q.map(function (x) {
        return h('label', null, h('input', { type: 'checkbox', id: 'mld-q-' + x.id, checked: MELDUNGEN.gewaehlt(x.id), onchange: function (ev) { MELDUNGEN.waehlen(x.id, ev.target.checked); MLD_UI.liste = null; } }), h('span', null, x.name), h('small', { 'data-mld': x.id }, ''));
      })));
  };
  setTimeout(function () { void mldProfilStand(); }, 0);
  return [panel('Meldungen online', null, h('div', { class: 'row' }, h('input', { type: 'checkbox', id: 'mld-schalter', checked: an, onchange: function (ev) { if (ev.target.checked) mldEinschalten(); else { MELDUNGEN.freigabeSetzen(false); renderModule(); } } }), h('label', { for: 'mld-schalter' }, 'Meldungen aus dem Netz abrufen')), mldFreigabeText(),
    h('div', { class: 'row top' }, h('button', { type: 'button', id: 'mld-profil-abrufen', disabled: !an || MELDUNGEN.laeuft(), onclick: function (ev) { ev.currentTarget.disabled = true; void mldAbrufen().then(renderWennProfil); } }, 'Jetzt abrufen'),
      h('button', { type: 'button', id: 'mld-leeren', onclick: function () { bestaetigen('Zwischenspeicher leeren?', 'Alle abgerufenen Meldungen werden aus diesem Browser entfernt. Fällen zugeordnete Blätter bleiben erhalten. Bei eingeschaltetem Abruf füllt sich der Speicher wieder.', 'Leeren', function () { void MELDUNGEN.leeren().then(function () { MLD_UI.liste = null; MLD_UI.wahl = null; meldung('Zwischenspeicher der Meldungen geleert.'); renderWennProfil(); }, function () { meldung('Zwischenspeicher konnte nicht geleert werden.'); }); }); } }, 'Zwischenspeicher leeren'))),
  panel('Quellen', null, MLD_THEMEN.map(thema)), panel('Letzte Abrufe', null, h('div', { id: 'mld-protokoll', class: 'pad' }))];
}
function renderWennProfil() { if (STATE.ui.modul === 'profil' && VIEW.profilReiter === 'meldungen') renderModule(); }
function mldTakt(q) { return q.takt >= 60 ? (q.takt === 60 ? 'stündlich' : 'alle ' + q.takt / 60 + ' Stunden') : 'alle ' + q.takt + ' Minuten'; }
async function mldProfilStand() {
  let stand = [], prot = [];
  try { [stand, prot] = await Promise.all([MELDUNGEN.stand(), MELDUNGEN.protokoll()]); } catch (e) { return; }
  const nach = new Map(stand.map(function (s) { return [s.id, s]; }));
  document.querySelectorAll('small[data-mld]').forEach(function (el) {
    const q = MELDUNGEN.quelle(el.getAttribute('data-mld')), s = nach.get(q.id), da = MELDUNGEN.erreichbar(q.id);
    el.className = s && s.fehler ? 'warn' : '';
    el.textContent = mldTakt(q) + (!da ? ' · nur mit lokaler Brücke' : !s ? '' : s.fehler ? ' · ' + s.fehler + (s.erfolg ? ', zuletzt ' + mldKurz(s.erfolg) : '') : ' · ' + mldKurz(s.erfolg));
  });
  const ziel = $('mld-protokoll');
  if (ziel) ziel.replaceChildren(tabelle(['Zeit', 'Quelle', 'Ergebnis', 'Neu', 'Geändert'], prot.slice(-30).reverse().map(function (e) { return [td('nw', fmtZ(e.t)), mldName(e.quelle), e.ergebnis, String(e.neu), String(e.geaendert)]; }), 'Noch keine Abrufe.'));
}
/* Fristen laufen auch ohne Abruf ab: sichtbare Liste und offenes Formular jede Minute neu bewerten */
setInterval(function () { if (typeof STATE !== 'undefined' && STATE && document.visibilityState === 'visible' && mldSichtbar()) void mldLaden(); }, 60000);
document.addEventListener('meldungen', function () { if (mldSichtbar()) void mldLaden(); else if (STATE && STATE.ui.modul === 'profil' && VIEW.profilReiter === 'meldungen') void mldProfilStand(); });
