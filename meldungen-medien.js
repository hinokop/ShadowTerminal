'use strict';
/* Medien zu Meldungen (docs/meldungen.md, M6): Wiedergabe der Video- oder Tondatei, die ein Anbieter im eigenen Feed als Anlage nennt, im Detail der
   Ablage. Klassisches Skript nach meldungen-modul.js. Kein Abruf vor dem Klick auf "abspielen", kein Vorschaubild, keine Speicherung, kein Weg über
   die Brücke: Der Browser lädt unmittelbar vom Medienserver des Anbieters. Zugelassen sind nur dessen in meldungen-quellen.js genannte Server; die
   media-src-Vorgabe in index.html setzt das auch bei Weiterleitungen durch. Videos auf YouTube öffnen sich im offiziellen Player: in einem Rahmen mit
   einer Seite der lokalen Brücke (video_lokal.py), weil YouTube eine Herkunft verlangt, die file:// nicht hat. Übergeben wird nur die Kennung. Der Videobereich der Karte (video-v0.js) bleibt davon unberührt. */
const MLD_MEDIEN = (function () {
  const ART = { video: 'Video', audio: 'Ton' }, STILL = 30000;
  let lauf = null;   /* höchstens eine Wiedergabe: { m, fassung, generation, medium, knoten, el, stand, uhr, zuletzt } */
  function groesse(b) { return b ? ' (' + (b < 1e7 ? (b / 1e6).toFixed(1).replace('.', ',') : Math.round(b / 1e6)) + ' MB)' : ''; }
  function passt(m) { return !!lauf && !!m && lauf.m.k === m.k && lauf.fassung === MELDUNGEN.fassung(m); }
  function laeuft(k) { return !!lauf && lauf.m.k === k; }
  function eintrag(k) { return laeuft(k) ? lauf.m : undefined; }
  /* Freigabe, Auswahl, Entzug, Leeren, Sperre, Abmeldung und ein verlassenes Detail beenden die Wiedergabe, nichts davon setzt sie fort */
  function erlaubt(l) {
    return l.knoten.isConnected && !document.body.classList.contains('locked') && !Zugang.beendet() && MELDUNGEN.freigegeben() && MELDUNGEN.gewaehlt(l.m.quelle) && MELDUNGEN.generation() === l.generation;
  }
  function pruefen() { if (lauf && !erlaubt(lauf)) schliessen(); }
  function schliessen() {
    const l = lauf;
    if (!l) return;
    lauf = null;
    clearInterval(l.uhr); l.wacht.disconnect();
    if (l.medium.yt) l.el.remove();
    else { l.el.pause(); l.el.removeAttribute('src'); l.el.load(); }   /* beendet auch den laufenden Abruf */
    if (l.knoten.isConnected) l.knoten.replaceWith(start(l.m, l.medium)); else l.knoten.remove();
  }
  function fremd(ziel, text) { return h('a', { href: ziel, target: '_blank', rel: 'noopener noreferrer' }, text); }
  /* Adresse der Playerseite von der Brücke, oder null mit Hinweis */
  async function playerseite(yt) {
    const a = await terminalBrueckeSenden({ op: 'video-player', video: yt }), b = terminalBrueckenAdresse();
    const t = a && a.ok === true && /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})\/player\/[A-Za-z0-9_-]{32}\/([A-Za-z0-9_-]{11})$/.exec(a.url);
    if (t && b && t[2] === yt && t[1] !== b[1] && Number(t[1]) < 65536) return a.url;
    meldung(a && a.error ? a.error : 'Der lokale Player ist nicht verfügbar.');
    return null;
  }
  function start(m, x) {
    const wort = ART[x.art] + ' abspielen';
    return h('div', { id: 'mld-medium', class: 'mld-medium' }, h('button', { type: 'button', id: 'mld-abspielen', onclick: function (ev) { void abspielen(m, ev.currentTarget); } }, wort + groesse(x.bytes)),
      x.yt ? h('p', { class: 'note' }, 'Öffnet den offiziellen YouTube-Player. Google erhält dabei Verbindungsdaten und kann Cookies setzen. Es gelten die ', fremd('https://www.youtube.com/t/terms', 'YouTube-Bedingungen'), ' und die ', fremd('https://policies.google.com/privacy', 'Datenschutzhinweise'), '.') : h('p', { class: 'note' }, 'Der Browser lädt dabei unmittelbar von ' + x.host + '; der Anbieter sieht die Netzadresse dieses Anschlusses.'));
  }
  async function abspielen(m, knopf) {
    knopf.disabled = true;
    try {
      const r = MELDUNGEN.rechte(), gezeigt = MELDUNGEN.medium(m), seite = gezeigt && gezeigt.yt ? await playerseite(gezeigt.yt) : '';
      if (seite === null) return;
      const a = await mldAktuell(m), x = a && MELDUNGEN.medium(a), ort = $('mld-medium');
      if (!a || !x || x.hinweis || !ort || MLD_UI.wahl !== m.k || MELDUNGEN.rechte() !== r || (x.yt || '') !== (gezeigt.yt || '')) return;
      schliessen();
      if (x.yt) rahmen(m, x, MELDUNGEN.fassung(a), ort, seite); else aufbauen(m, x, MELDUNGEN.fassung(a), ort);
    } finally { if (knopf.isConnected) knopf.disabled = false; }
  }
  function zuKnopf() { return h('button', { type: 'button', id: 'mld-medium-zu', onclick: function () { schliessen(); const b = $('mld-abspielen'); if (b) b.focus(); } }, 'Schließen'); }
  /* Was im Rahmen geschieht, ist von hier aus nicht lesbar; der Zustand steht deshalb nur im Player selbst */
  function rahmen(m, x, fassung, ort, seite) {
    const el = h('iframe', { title: 'YouTube-Player: ' + m.titel, sandbox: 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation',
      allow: "autoplay; fullscreen; encrypted-media; camera 'none'; microphone 'none'; geolocation 'none'; display-capture 'none'" });
    el.referrerPolicy = 'no-referrer'; el.allowFullscreen = true;
    const knoten = h('div', { id: 'mld-medium', class: 'mld-medium' }, el, h('div', { class: 'row' }, h('output', { id: 'mld-medium-stand', class: 'dim' }, 'Status im Player'), zuKnopf()));
    const l = lauf = { m: m, medium: x, fassung: fassung, generation: MELDUNGEN.generation(), knoten: knoten, el: el, wacht: new MutationObserver(pruefen), uhr: setInterval(pruefen, 1000) };
    l.wacht.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    ort.replaceWith(knoten);
    el.src = seite; knoten.scrollIntoView({ block: 'nearest' });
  }
  /* Ein Rahmen verliert beim Aushängen seinen Inhalt. Beim Neuzeichnen wartet er deshalb einen Schritt lang an der Seite selbst (moveBefore,
     Edge und Chrome ab 133); ohne diese Funktion beginnt das Video dabei von vorn. */
  function rahmenHalten(l) {
    if (!l.medium.yt || !l.el.isConnected || !document.body.moveBefore) return;
    const park = h('div', { class: 'mld-park', 'aria-hidden': 'true' });
    document.body.append(park); park.moveBefore(l.el, null);
    queueMicrotask(function () {
      if (lauf === l && l.knoten.isConnected) l.knoten.moveBefore(l.el, l.knoten.firstChild); else if (lauf === l) schliessen();
      park.remove();
    });
  }
  function aufbauen(m, x, fassung, ort) {
    const el = document.createElement(x.art), stand = h('output', { id: 'mld-medium-stand', class: 'dim' }, ''), nochmal = h('button', { type: 'button', id: 'mld-erneut', hidden: true }, 'Erneut versuchen');
    el.controls = true; el.preload = 'none'; el.playsInline = true; el.disableRemotePlayback = true;
    el.setAttribute('controlslist', 'nodownload noremoteplayback'); el.setAttribute('aria-label', ART[x.art] + ': ' + m.titel);
    const knoten = h('div', { id: 'mld-medium', class: 'mld-medium' }, el, h('div', { class: 'row' }, stand, nochmal, zuKnopf()));
    const l = lauf = { m: m, medium: x, fassung: fassung, generation: MELDUNGEN.generation(), knoten: knoten, el: el, zuletzt: Date.now(), uhr: 0, wacht: new MutationObserver(pruefen) };
    const da = function () { return lauf === l; }, sagen = function (t) { if (da()) stand.textContent = t; };
    const fehler = function () {
      const c = el.error && el.error.code;
      sagen(c === 2 ? 'Netzwerkfehler. Der Anbieter liefert die Datei gerade nicht.' : c === 3 ? 'Die Datei ist nicht lesbar.' : 'Nicht abspielbar: Datei fehlt, Format unbekannt oder Server nicht zugelassen.');
      if (da()) { nochmal.hidden = false; knoten.scrollIntoView({ block: 'nearest' }); }
    };
    const los = function () {
      if (!da() || !erlaubt(l)) { if (da()) schliessen(); return; }
      nochmal.hidden = true; l.zuletzt = Date.now(); sagen('wird geladen …');
      el.src = x.url;
      Promise.resolve(el.play()).catch(function (e) { if (da() && e && e.name === 'NotAllowedError') sagen('Der Browser hat den Start angehalten. Bitte mit der Wiedergabetaste starten.'); });
    };
    nochmal.addEventListener('click', los);
    /* Der Zustand folgt ausschließlich dem Medienelement */
    el.addEventListener('play', function () { if (!da() || !erlaubt(l)) { el.pause(); pruefen(); } });
    el.addEventListener('playing', function () { l.zuletzt = Date.now(); nochmal.hidden = true; sagen('läuft'); });
    el.addEventListener('timeupdate', function () { l.zuletzt = Date.now(); });
    el.addEventListener('progress', function () { l.zuletzt = Date.now(); });
    el.addEventListener('waiting', function () { sagen('wartet auf Daten …'); });
    el.addEventListener('pause', function () { if (!el.ended && !el.error) sagen('angehalten'); });
    el.addEventListener('ended', function () { sagen('beendet'); });
    el.addEventListener('error', fehler);
    l.uhr = setInterval(function () {
      pruefen();
      if (da() && !el.paused && !el.ended && !el.error && el.readyState < 3 && Date.now() - l.zuletzt > STILL) { sagen('Seit 30 Sekunden keine Daten.'); nochmal.hidden = false; }
    }, 1000);
    l.wacht.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    ort.replaceWith(knoten);
    los(); el.focus({ preventScroll: true }); knoten.scrollIntoView({ block: 'nearest' });
  }
  document.addEventListener('meldungen', pruefen);
  /* Ein verdecktes Fenster hält Bilder an, Ton läuft weiter */
  document.addEventListener('visibilitychange', function () { if (lauf && !lauf.medium.yt && lauf.medium.art === 'video' && document.visibilityState === 'hidden') lauf.el.pause(); });
  window.addEventListener('pagehide', schliessen);
  /* Inhalt für das Detail: die laufende Wiedergabe derselben Fassung (dasselbe Element, sie läuft beim Neuzeichnen weiter), sonst der Knopf */
  function knoten(m) {
    const x = MELDUNGEN.medium(m);
    if (lauf && !passt(m)) schliessen();
    if (!x) return null;
    if (x.hinweis) return h('p', { class: 'note', id: 'mld-medium' }, 'Der Beitrag verweist auf ein ' + (x.art === 'video' ? 'Video' : 'Tonangebot') + ' beim Anbieter. Hier ist es nicht abspielbar' + (x.host ? ' (Server ' + x.host + ' ist nicht zugelassen)' : '') + '; „Original öffnen“ führt dorthin.');
    if (lauf) { rahmenHalten(lauf); return lauf.knoten; }
    if (x.yt && !terminalBrueckenAdresse()) return h('p', { class: 'note', id: 'mld-medium' }, 'Video auf YouTube. Hier abspielbar nur mit der lokalen Brücke; „Original öffnen“ führt dorthin.');
    return start(m, x);
  }
  function kurz(m) { const x = MELDUNGEN.medium(m); return x ? ART[x.art] + (x.hinweis ? ' beim Anbieter' : '') : ''; }
  return { knoten: knoten, kurz: kurz, laeuft: laeuft, eintrag: eintrag, schliessen: schliessen, _lauf: function () { return lauf; } };
})();
