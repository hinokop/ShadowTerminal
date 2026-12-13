'use strict';
/* Field Terminal: Modul 6, Lagekarte (2D-Renderer, Kachelspeicher, Zonen, Zugriffspunkte, Pins, Messen, 3D-Brücke).
   Klassisches Skript (kein ES-Modul, damit es auch von file:// geladen wird). Wird nach dem Hauptskript in index.html geladen und
   nutzt dessen globale Namen (STATE, VIEW, PROFIL, h, s, $, dispatch, SCENARIO, ...). Die Anwendung startet erst nach dem load-Ereignis. */
/* =====================================================================
   MODUL 6: LAGEKARTE
   Offline-Karte in Mercator-Projektion: Länderumrisse (karte.js), Flüsse, Seen, Siedlungen, Fernstraßen und Orte (karte2.js),
   Gitternetz, Standorte, Orte, Akteure, Anreiseroute und Zeitschieber für die Zeitfenster der Mission.
   Optional (standardmäßig aus): Online-Kacheln mit Straßen und Namen; dabei lädt der Browser Kacheln vom Anbieter.
   Ein Klick auf einen Akteur öffnet sein Dossier. Kartenpositionen setzt der Agent im Dossier (Koordinaten oder Klick auf die Karte).
   ===================================================================== */
const KW = 960, KH = 540, DEG = Math.PI / 180;
/* Shared V2 camera/working-state contract. The legacy logical zoom is
   the MapLibre zoom plus the historical offset, not a CSS-scale guarantee. */
const KARTE_V2_KAMERA = Object.freeze({ maxLat: 85.051129, minZoom: 1.1, maxZoom: 22, zoomOffset: 0.5 });
VIEW.karte = { cartoKey: '', cartoKeyQuelle: 'keine', onlineFreigabe: null, bildspeicher: true, vergleichOnline: false, cartoStil: 'dark_all', zoneSetzen: false, statusOffen: false, lat: 50.5, lon: 8, zoom: 5, dt: 0, auswahl: null, pick: null, init: false, messen: false, messPts: [], spiel: null, flug: null, suche: '', anbieter: 'osm', url: '', dunkel: true,
  ebenenOffen: true, quellenAus: {}, wetter: true,
  ebenen: { ausgang: true, standorte: true, orte: true, personen: true, organisationen: true, verbindungen: true, sichtungen: true, fenster: true, route: true, strecke: true, gelaende: true, strassen: true, namen: true, zonen: true, pins: true, kacheln: false } };
try {
  const gespeichert = JSON.parse(window.localStorage.getItem(STORAGE_KEY + '.kartenwahl') || 'null');
  if (gespeichert && typeof gespeichert === 'object') {
    const freigabe=gespeichert.onlineFreigabe;
    if(freigabe?.quelle==='nutzer'&&typeof freigabe.wert==='boolean')VIEW.karte.onlineFreigabe=freigabe.wert;
    // Decision Shadow 13.12.2026: local image archive on by default; only an
    // explicitly stored opt-out (false) switches it off.
    VIEW.karte.bildspeicher=gespeichert.bildspeicher!==false;
    const ebenen=gespeichert.ebenen&&typeof gespeichert.ebenen==='object'?gespeichert.ebenen:{};
    Object.keys(VIEW.karte.ebenen).forEach(function (k) { if (typeof ebenen[k] === 'boolean') VIEW.karte.ebenen[k] = ebenen[k]; });
    if (typeof ebenen.akteure === 'boolean' && typeof ebenen.personen !== 'boolean') { VIEW.karte.ebenen.personen = ebenen.akteure; VIEW.karte.ebenen.organisationen = ebenen.akteure; }
    if (['eigen', 'osm', 'carto', 'luftbild', 'hybrid'].indexOf(gespeichert.anbieter) >= 0) VIEW.karte.anbieter = gespeichert.anbieter;
    if (typeof gespeichert.url === 'string') VIEW.karte.url = gespeichert.url;
    if (typeof gespeichert.cartoKey === 'string' && gespeichert.cartoKey.trim()) {
      VIEW.karte.cartoKey = gespeichert.cartoKey.trim();
      VIEW.karte.cartoKeyQuelle = gespeichert.cartoKeyQuelle==='nutzer'?'nutzer':'browser-alt';
    }
    if (gespeichert.cartoStil === 'dark_all' || gespeichert.cartoStil === 'dark_nolabels') VIEW.karte.cartoStil = gespeichert.cartoStil;
    if (typeof gespeichert.dunkel === 'boolean') VIEW.karte.dunkel = gespeichert.dunkel;
    if (gespeichert.quellenAus && typeof gespeichert.quellenAus === 'object') VIEW.karte.quellenAus = gespeichert.quellenAus;
  }
  /* Schlüsseldatei kartenschluessel.js (optional, liegt neben index.html): setzt den Schlüssel, wenn im Browser keiner steht */
  const sd = window.KARTEN_SCHLUESSEL;
  if (sd && typeof sd.carto === 'string' && sd.carto.trim() && !(VIEW.karte.cartoKey || '').trim()) {
    VIEW.karte.cartoKey = sd.carto.trim();
    VIEW.karte.cartoKeyQuelle = 'datei';
    if (!gespeichert) { VIEW.karte.anbieter = 'carto'; VIEW.karte.ebenen.kacheln = true; }
  }
} catch (e) { /* ohne gespeicherte Wahl */ }
/* A technical V2 failure is a document-lifetime effective restriction,
   not a user's stored online/offline preference. */
function karteRueckfallOffline() { return typeof KARTE_V2_DEV !== 'undefined' && KARTE_V2_DEV.rueckfall; }
function karteV2RechercheAktiv(){return typeof KARTE_V2_DEV!=='undefined'&&KARTE_V2_DEV.aktiviert&&!karteAuftragsansicht();}
function karteKachelnAktiv() { return !!VIEW.karte.ebenen.kacheln && !karteRueckfallOffline() && (!karteV2RechercheAktiv()||VIEW.karte.vergleichOnline===true); }
function karteOnlineFreigegeben(){return VIEW.karte.onlineFreigabe===true&&!karteRueckfallOffline();}
function karteOnlineFreigabeWaehlen(wert){
  if(typeof wert!=='boolean'||karteRueckfallOffline())return false;
  VIEW.karte.onlineFreigabe=wert;
  if(!wert)wetterWiderrufen();
  if(typeof KARTE_V2_DEV!=='undefined'){KARTE_V2_DEV.parkEinstellungenPruefen();if(!wert)KARTE_V2_DEV.onlineWiderrufen();}
  return karteWahlSpeichern('online');
}
function karteOnlineHinweis(){
  return VIEW.karte.onlineFreigabe===true?'Online-Basiskarten freigegeben.':VIEW.karte.onlineFreigabe===false?'Online-Basiskarten deaktiviert.':'Online-Basiskarten noch nicht freigegeben.';
}
/* Only a deliberate key action may change the saved credential fields.
   Both ordinary settings and V2 filters share this writer. Old browser
   keys, even identical to the file, remain untouched until explicit choice. */
function karteWahlLesen() {
  const alt=JSON.parse(window.localStorage.getItem(STORAGE_KEY+'.kartenwahl')||'null');
  return alt&&typeof alt==='object'&&!Array.isArray(alt)?alt:{};
}
function karteWahlSpeichern(art='wahl') {
  try {
    const K=VIEW.karte,alt=karteWahlLesen();
    if(art==='filter'){
      if(!Object.keys(alt).length){alt.anbieter=K.anbieter;alt.ebenen={kacheln:!!K.ebenen.kacheln};}
      const ebenen=alt.ebenen&&typeof alt.ebenen==='object'&&!Array.isArray(alt.ebenen)?{...alt.ebenen}:{};
      for(const n of ['orte','personen','organisationen','verbindungen','ausgang','sichtungen','zonen','pins'])ebenen[n]=K.ebenen[n]!==false;
      alt.ebenen=ebenen;
    }else if(art==='wahl'){
      Object.assign(alt,{ebenen:{...K.ebenen},anbieter:K.anbieter,url:K.url,dunkel:K.dunkel,cartoStil:K.cartoStil,quellenAus:K.quellenAus});
    }else if(art==='online'){
      if(typeof K.onlineFreigabe!=='boolean')return false;
      alt.onlineFreigabe={wert:K.onlineFreigabe,quelle:'nutzer'};
    }else if(art==='bildspeicher'){
      alt.bildspeicher=K.bildspeicher===true;
    }else if(art==='schluessel'){
      if(K.cartoKeyQuelle==='nutzer'&&K.cartoKey){
        alt.cartoKey=K.cartoKey;alt.cartoKeyQuelle='nutzer';
      }else{
        delete alt.cartoKey;delete alt.cartoKeyQuelle;
      }
    }else return false;
    window.localStorage.setItem(STORAGE_KEY+'.kartenwahl',JSON.stringify(alt));
    return true;
  }catch(e){return false;}
}
function karteWahlSichern(){if(!karteWetterOnline())wetterWiderrufen();return karteWahlSpeichern('wahl');}
function karteRechercheFilterSichern(){return karteWahlSpeichern('filter');}
function karteDateiSchluessel(){const k=window.KARTEN_SCHLUESSEL?.carto;return typeof k==='string'?k.trim():'';}
function karteSchluesselWaehlen(wert){
  const K=VIEW.karte,k=typeof wert==='string'?wert.trim():'';
  // Empty input explicitly removes the browser override and returns to
  // the optional local file. A key is not itself an online permission.
  K.cartoKey=k||karteDateiSchluessel();
  K.cartoKeyQuelle=k?'nutzer':K.cartoKey?'datei':'keine';
  if(typeof KARTE_V2_DEV!=='undefined')KARTE_V2_DEV.parkEinstellungenPruefen();
  return karteWahlSpeichern('schluessel');
}
function karteSchluesselHinweis(){
  const K=VIEW.karte,d=karteDateiSchluessel();
  if(!K.cartoKey)return 'CARTO-Schlüssel: keiner hinterlegt.';
  if(K.cartoKeyQuelle==='datei')return 'CARTO-Schlüssel: lokale Datei (keine Browserkopie).';
  if(K.cartoKeyQuelle==='browser-alt'||K.cartoKeyQuelle==='nutzer')
    return 'CARTO-Schlüssel: '+(K.cartoKeyQuelle==='nutzer'?'ausdrückliche Browserwahl':'vorhandene Browserkopie (Herkunft nicht belegt)')+
      (d&&d===K.cartoKey?' · stimmt mit der Datei überein.':d?' · hat Vorrang vor abweichender Datei.':'.');
  return 'CARTO-Schlüssel: aktueller Sitzungswert.';
}
function merc(lat) { return Math.log(Math.tan(Math.PI / 4 + Math.max(-85.051129, Math.min(85.051129, lat)) * DEG / 2)); }
function mercInv(y) { return (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / DEG; }
function karteProj() {
  const K = VIEW.karte, Wd = 256 * Math.pow(2, K.zoom), my0 = merc(K.lat);
  return { Wd: Wd,
    px: function (lon) { return KW / 2 + (lon - K.lon) / 360 * Wd; },
    py: function (lat) { return KH / 2 - (merc(lat) - my0) / (2 * Math.PI) * Wd; },
    lon: function (x) { return K.lon + (x - KW / 2) / Wd * 360; },
    lat: function (y) { return mercInv(my0 - (y - KH / 2) / Wd * 2 * Math.PI); } };
}
function entpacke(flat, start) {
  const n = (flat.length - start) / 2, lon = new Float32Array(n), lat = new Float32Array(n);
  let x = flat[start], y = flat[start + 1], b = [x, y, x, y];
  lon[0] = x / 100; lat[0] = y / 100;
  for (let i = 1; i < n; i++) {
    x += flat[start + 2 * i]; y += flat[start + 2 * i + 1];
    lon[i] = x / 100; lat[i] = y / 100;
    if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y;
  }
  return { lon: lon, lat: lat, b: [b[0] / 100, b[1] / 100, b[2] / 100, b[3] / 100] };
}
let KARTE_RINGE = null, KARTE_EBENEN_C = null;
function karteRinge() {
  if (KARTE_RINGE) return KARTE_RINGE;
  const out = [];
  (typeof KARTE_LAND !== 'undefined' && Array.isArray(KARTE_LAND) ? KARTE_LAND : []).forEach(function (c) { c.p.forEach(function (flat) { out.push(entpacke(flat, 0)); }); });
  return (KARTE_RINGE = out);
}
function karteEbenenDaten() {
  if (KARTE_EBENEN_C) return KARTE_EBENEN_C;
  const E = typeof KARTE_EBENEN !== 'undefined' && KARTE_EBENEN ? KARTE_EBENEN : {};
  return (KARTE_EBENEN_C = {
    fluesse: (E.fluesse || []).map(function (f) { return entpacke(f, 0); }),
    seen: (E.seen || []).map(function (f) { return entpacke(f, 0); }),
    siedlung: (E.siedlung || []).map(function (f) { return entpacke(f, 0); }),
    strassen: (E.strassen || []).map(function (f) { const o = entpacke(f, 1); o.k = f[0]; return o; }),
    orte: (E.orte || []).slice().sort(function (a, b) { return b[3] - a[3]; })
  });
}
function karteKoord(id) {
  if (PROFIL.koord[id]) return PROFIL.koord[id];
  if (PROFIL.karteBlanko) return null;
  const k = SCENARIO.karte && SCENARIO.karte.koord ? SCENARIO.karte.koord[id] : null;
  return k || null;
}
function sichtungKoord(s) {
  const roh = String(s.ort || '').trim();
  if (!roh) return null;
  const kk = parseKoord(roh);                                     /* Koordinatenangabe (aus einem Entwurfs-Pin): genau dieser Punkt */
  if (kk) return { ll: kk, genau: 'Koordinate', bez: roh };
  const richtung = /^richtung\b/i.test(roh), name = erkFold(roh.replace(/^richtung\s+/i, '')).replace(/[^a-z0-9 ]/g, ' ').trim();
  if (name.length < 4) return null;
  const norm = function (t) { return erkFold(t).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim(); }, q = name.replace(/\s+/g, ' ');
  const orte = dossierRechercheBestand().filter(function (e) { return e.typ === 'Ort' && !dossierGesperrt(e) && karteKoord(e.id); });
  /* exakter Name zuerst; Teiltreffer nur, wenn genau ein Ort passt (mehrdeutige Angaben bekommen keinen geratenen Punkt) */
  const exakt = orte.filter(function (e) { return norm(e.name) === q; }), teil = orte.filter(function (e) { return norm(e.name).indexOf(q) >= 0; });
  const dmehr = exakt.length > 1 || (!exakt.length && teil.length > 1);          /* mehrdeutiger Dossier-Ort: kein Punkt, auch nicht aus dem Ortsverzeichnis */
  if (dmehr) return null;
  const ort = exakt.length === 1 ? exakt[0] : (teil.length === 1 ? teil[0] : null);
  if (ort) return { ll: karteKoord(ort.id), genau: richtung ? 'Richtung' : 'Ort im Dossier', bez: ort.id + ' ' + ort.name };
  const nn = function (o) { return erkFold(String(o[0])).replace(/[^a-z0-9 ]/g, ' ').trim(); }, verz = karteEbenenDaten().orte;
  const sx = verz.filter(function (o) { return nn(o) === name; }), sp = name.length >= 5 ? verz.filter(function (o) { return nn(o).indexOf(name) === 0; }) : [];
  /* im Ortsverzeichnis gilt dieselbe Regel: exakt eindeutig, sonst genau ein Präfixtreffer, sonst kein Punkt */
  const st = sx.length === 1 ? sx[0] : (!sx.length && sp.length === 1 ? sp[0] : null);
  if (st) return { ll: [st[2] / 100, st[1] / 100], genau: richtung ? 'Richtung' : 'Ortschaft', bez: st[0] };
  return null;
}
function karteAssetId(e) {
  const n = erkFold(kanalDef('asset').gegenstelle || '');
  return !!n && e.typ === 'Person' && (e.aliase || []).some(function (al) { return erkFold(al) === n; });
}
/* Missionsobjekte der Karte (Standorte, Zonen des Auftrags, Verbindungen, Zeitfenster) gibt es nur im Missionsbetrieb mit laufendem Auftrag */
function karteOhneMission() { return true; }   /* Phase 5b9: Missionsbetrieb stillgelegt (5b7) */
/* Darstellung getrennt von zDef() für den historischen Ablauf. Kein Wiederaufleben des Karten-UI aus Altdaten. */
function karteAuftragsansicht() { return VIEW.missionsansicht === STATE && !PROFIL.karteBlanko ? zDef() : null; }
/* Pin und Sichtung gehören nur zusammen, wenn beide Seiten dieselbe Paarung nennen: Pin im selben Dossier, pin.sichtung = Sichtungs-Nr., Sichtung.pin = Pin-Kennung.
   Eine bloße Nummer genügt nicht (Nummern werden nach dem Löschen wieder vergeben). */
function pinSichtung(x) {
  if (!x || !x.sichtung || !x.dossier) return null;
  const d = STATE.dossiers.entitaeten[x.dossier], l = d && d.sichtungen;
  return (l && l.find(function (y) { return y.id === x.sichtung && y.pin === x.id; })) || null;
}
function sichtungPin(si, entId) { return (PROFIL.pins || []).find(function (y) { return y.dossier === entId && y.sichtung === si.id && si.pin === y.id; }) || null; }
function karteMarker() {
  const Z = VIEW.karte.ebenen, def = karteAuftragsansicht(), out = [];
  if (Z.ausgang) PROFIL.ausgang.forEach(function (x) { if (x.ll) out.push({ id: x.id, kat: 'ausgang', name: x.name, ll: x.ll, art: x.art }); });
  if (def && Z.standorte && STATE.agent.checkin.standortId === 'AW' && STATE.agent.checkin.koord) out.push({ id: 'AW', kat: 'standort', name: 'Ausweichort ' + STATE.agent.checkin.name, ll: STATE.agent.checkin.koord, land: '' });
  if (def && Z.standorte) def.standorte.forEach(function (st) {
    const ll = karteKoord(st.id);
    if (ll) out.push({ id: st.id, kat: 'standort', name: st.name, ll: ll, land: st.land });
  });
  if (def && Z.route !== false) MS(def.id).zugriff.forEach(function (z) { if (z.ll) out.push({ id: z.id, kat: 'zugriff', name: z.typ + ' ' + z.id, ll: z.ll, r: z.r || 0, zp: z }); });
  if (Z.pins !== false) (PROFIL.pins || []).forEach(function (x) { if (x.ll && !pinGesperrt(x)) out.push({ id: x.id, kat: 'pin', name: x.name, ll: x.ll }); });   /* Pin eines gesperrten Dossiers wie dessen Sichtungen: nicht gezeichnet */
  const fokus = VIEW.karte.sichtungFokus || null;             /* gezielt angesprungene Sichtung: auch wenn älter als die letzten drei oder die Ebene ausgeblendet ist; Schlüssel enthält Dossierkontext */
  if (Z.sichtungen !== false || fokus) dossierRechercheBestand().forEach(function (e) {
    if (dossierGesperrt(e)) return;
    const d = STATE.dossiers.entitaeten[e.id], alle = (d && d.sichtungen) || [], sicht = Z.sichtungen !== false ? alle.slice(-3) : [];
    if (Z.sichtungen !== false) alle.forEach(function (si) { if (si.pin && sicht.indexOf(si) < 0 && sichtungPin(si, e.id)) sicht.push(si); });          /* Sichtung mit Ursprungspin wird immer gezeichnet, sonst fehlte beides */
    if (fokus) { const f = alle.find(function (x) { return karteRenderSchluessel('sichtung', x.id, e.id) === fokus; }); if (f && sicht.indexOf(f) < 0) sicht.push(f); }
    sicht.forEach(function (si) {
      const k = sichtungKoord(si);
      if (k) out.push({ id: si.id, kat: 'sichtung', typ: 'Sichtung', name: e.id + ' ' + e.name + (si.ort ? ' · ' + si.ort : ''), ll: k.ll, genau: k.genau, bez: k.bez, entId: e.id, si: si, guete: sichtungGuete(si), unM: sichtungRadiusM(si, k.genau) });
    });
  });
  const gez = {}; out.forEach(function (m) { if (m.kat === 'sichtung') gez[m.entId + '|' + m.id] = true; });
  for (let i = out.length - 1; i >= 0; i--) { const m = out[i]; if (m.kat !== 'pin') continue; const px = (PROFIL.pins || []).find(function (y) { return y.id === m.id; }); if (px && px.sichtung && px.dossier && pinSichtung(px) && gez[px.dossier + '|' + px.sichtung]) out.splice(i, 1); }   /* Pin nur ausblenden, wenn seine Sichtung tatsächlich gezeichnet wird */
  const zusatzIds = {};
  if (def) (MS(def.id).zusatz || []).forEach(function (x) { if (x.urteil !== 'abgelehnt') zusatzIds[x.id] = true; });
  dossierRechercheBestand().forEach(function (e) {
    const ll = karteKoord(e.id);
    if (!ll) return;
    if (dossierGesperrt(e)) return;
    const stufe = def ? bedrohung(e).stufe : 0;
    if (e.typ === 'Ort') { if (Z.orte) out.push({ id: e.id, kat: 'ort', typ: 'Ort', name: e.name, ll: ll, land: e.land, entitaet: true, stufe: stufe }); }
    else if (e.typ === 'Person' ? Z.personen : Z.organisationen) out.push({ id: e.id, kat: 'figur', typ: e.typ, name: e.name, ll: ll, land: e.land, entitaet: true, stufe: stufe, zusatz: zusatzIds[e.id] || false, asset: !!def && karteAssetId(e) });
  });
  return out;
}
function karteFenster(def = karteAuftragsansicht()) {
  if (!def) return [];
  const ms = MS(def.id), T = Date.now() + VIEW.karte.dt * 3600000, zuord = (SCENARIO.karte && SCENARIO.karte.fensterOrt) || {};
  return def.zeitfenster.map(function (w) {
    const z = ms.zeitfenster[w.id];
    if (!z) return null;
    const von = Date.parse(z.von), bis = Date.parse(z.bis);
    return { id: w.id, titel: w.titel, von: von, bis: bis, ort: zuord[w.id] || null, zustand: bis < T ? 'abgelaufen' : von <= T ? 'aktiv' : 'ausstehend', T: T };
  }).filter(Boolean);
}
function karteStrecke() {
  const def = karteAuftragsansicht();
  return def && def.route && Array.isArray(def.route.abschnitte) ? def.route : null;
}
function karteHerkunft() {
  const def = karteAuftragsansicht(), an = STATE.anreise;
  if (!def || !an || an.mission !== def.id || an.ohnePlan || !an.ortId) return null;
  const ag = an.ausgangId ? PROFIL.ausgang.find(function (x) { return x.id === an.ausgangId; }) : null;
  const hk = ag && ag.ll ? { koord: ag.ll, name: ag.name } : (SCENARIO.karte && SCENARIO.karte.herkunft && SCENARIO.karte.herkunft[def.id]), ziel = karteKoord(an.ortId);
  return hk && ziel ? { von: hk.koord, nach: ziel, name: hk.name, plan: an } : null;
}
function karteEinpassen(punkte) {
  const K = VIEW.karte;
  if (!punkte.length) return;
  let a = 90, b = -90, c = 180, d = -180;
  punkte.forEach(function (p) { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); });
  K.lon = (c + d) / 2; K.lat = mercInv((merc(a) + merc(b)) / 2);
  const dLon = Math.max(d - c, 0.004), dMy = Math.max(merc(b) - merc(a), 0.00008);
  const Wd = Math.min(0.8 * KW * 360 / dLon, 0.8 * KH * 2 * Math.PI / dMy);
  K.zoom = Math.max(2, Math.min(15, Math.log(Wd / 256) / Math.LN2));
}
function karteGrundansicht() {
  const K = VIEW.karte, def = karteAuftragsansicht();
  const pts = def ? def.standorte.map(function (s) { return karteKoord(s.id); }).filter(Boolean) : [];
  const hk = karteHerkunft();
  if (hk) pts.push(hk.von, hk.nach);
  if (pts.length) karteEinpassen(pts); else { K.lat = 30; K.lon = 40; K.zoom = 2.2; }
}
function karteSchritt(liste, minPx, proPx) {
  for (let i = 0; i < liste.length; i++) if (liste[i] * proPx >= minPx) return liste[i];
  return liste[liste.length - 1];
}
function kartePfad(arr, P, vb, geschlossen, minAbst, filter) {
  let d = '';
  for (let j = 0; j < arr.length; j++) {
    const r = arr[j];
    if (r.b[2] < vb.lonMin || r.b[0] > vb.lonMax || r.b[3] < vb.latMin || r.b[1] > vb.latMax) continue;
    if (filter && !filter(r)) continue;
    let lx = 1e9, ly = 1e9, seg = '';
    for (let i = 0; i < r.lon.length; i++) {
      const x = P.px(r.lon[i]), y = P.py(r.lat[i]);
      if (i > 0 && i < r.lon.length - 1 && Math.abs(x - lx) < minAbst && Math.abs(y - ly) < minAbst) continue;
      seg += (seg ? 'L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
      lx = x; ly = y;
    }
    if (seg) d += seg + (geschlossen ? 'Z' : '');
  }
  return d;
}
/* Amtliches Luftbild Berlin (TrueOrthophoto 2024, 20 cm; Datenlizenz Deutschland Zero 2.0, keine Auflagen): WMS-Abruf je Kachel in Web-Mercator.
   Außerhalb Berlins liefert der Dienst transparente Flächen, darunter bleibt die dunkle Karte sichtbar. */
const LUFTBILD_WMS = 'https://gdi.berlin.de/services/wms/truedop_2024';
const BERLIN_BOX = [13.07, 52.33, 13.78, 52.69];      /* Lage Berlins (Länge min, Breite min, Länge max, Breite max); außerhalb liefert der Dienst nichts */
const BERLIN_KERN = [13.25, 52.43, 13.58, 52.56];     /* Kerngebiet ohne Randflächen: hier genügt das kleinere JPEG */
/* Weitere freie Luftbild- und Satellitenquellen (zuschaltbar unter Grundlage). Die Dienstadressen stammen aus den Angaben der Betreiber
   (LGB Brandenburg: OSM-Wiki Geoportal Brandenburg; EOX: s2maps.eu); sie konnten in der Entwicklungsumgebung nicht abgerufen und daher nicht
   gegen die Dienste geprüft werden. Fällt ein Dienst aus, zeigt die Quellenzeile "nicht erreichbar" und die Karte bleibt benutzbar.
   Nicht aufgenommen: DOP-Dienst des BKG (für Dritte gebührenpflichtig). */
const SAT_QUELLEN = {
  sat: { name: 'Satellit weltweit (Sentinel-2, 10 m)', kurz: 'Sentinel-2 cloudless 2024, s2maps.eu by EOX IT Services GmbH (enthält modifizierte Copernicus-Sentinel-Daten 2024)',
    zmin: 3, zmax: 13, box: null,
    url: function (z, x, y) { return 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/' + z + '/' + y + '/' + x + '.jpg'; } },
  bb: { name: 'Brandenburg Luftbild (20 cm)', kurz: '© GeoBasis-DE/LGB, dl-de/by-2-0',
    zmin: 10, zmax: 19, box: [11.2, 51.35, 14.8, 53.6],
    url: function (z, x, y) {
      const gr = kachelGrenzen(z, x, y), b = SAT_QUELLEN.bb.box;
      if (gr[2] < b[0] || gr[0] > b[2] || gr[3] < b[1] || gr[1] > b[3]) return null;
      const g = 40075016.6856 / Math.pow(2, z), o = 20037508.3428, x0 = -o + x * g, y1 = o - y * g;
      return 'https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms?service=WMS&version=1.3.0&request=GetMap&layers=bebb_dop20c&styles=&crs=EPSG:3857&bbox='
        + [x0, y1 - g, x0 + g, y1].map(function (v) { return v.toFixed(3); }).join(',') + '&width=256&height=256&format=image/jpeg';
    } }
};
const KQ = {};            /* Ladestand je Kachelebene: { ok, fehler } */
let KACHEL_VERMERK = [];  /* Quellenangaben der im letzten Zeichenvorgang benutzten Zusatzquellen */
function kachelGrenzen(z, x, y) {
  const n = Math.pow(2, z), lat = function (yy) { return Math.atan(Math.sinh(Math.PI * (1 - 2 * yy / n))) / DEG; };
  return [x / n * 360 - 180, lat(y + 1), (x + 1) / n * 360 - 180, lat(y)];
}
function luftbildURL(z, x, y) {
  const gr = kachelGrenzen(z, x, y);
  if (gr[2] < BERLIN_BOX[0] || gr[0] > BERLIN_BOX[2] || gr[3] < BERLIN_BOX[1] || gr[1] > BERLIN_BOX[3]) return null;   /* außerhalb Berlins: keine Anfrage */
  const g = 40075016.6856 / Math.pow(2, z), o = 20037508.3428, x0 = -o + x * g, y1 = o - y * g;
  const innen = gr[0] >= BERLIN_KERN[0] && gr[2] <= BERLIN_KERN[2] && gr[1] >= BERLIN_KERN[1] && gr[3] <= BERLIN_KERN[3];
  return LUFTBILD_WMS + '?service=WMS&version=1.3.0&request=GetMap&layers=truedop_2024&styles=&crs=EPSG:3857&bbox=' + [x0, y1 - g, x0 + g, y1].map(function (v) { return v.toFixed(3); }).join(',') + '&width=256&height=256&' + (innen ? 'format=image/jpeg&bgcolor=0x0b1118' : 'format=image/png&transparent=true');
}
function cartoURL(stil, z, x, y) { return 'https://basemaps.cartocdn.com/rastertiles/' + stil + '/' + z + '/' + x + '/' + y + '.png?key=' + encodeURIComponent(VIEW.karte.cartoKey || ''); }
function kachelURL(z, x, y) {
  const u = VIEW.karte.url.trim();
  if (VIEW.karte.anbieter === 'eigen' && /^https:\/\//.test(u) && u.indexOf('{z}') >= 0) return u.replace('{s}', 'abcd'.charAt((x + y) % 4)).replace('{z}', z).replace('{x}', x).replace('{y}', y).replace('{r}', '');
  if (VIEW.karte.anbieter === 'carto') return 'https://basemaps.cartocdn.com/rastertiles/' + (VIEW.karte.cartoStil === 'dark_nolabels' ? 'dark_nolabels' : 'dark_all') + '/' + z + '/' + x + '/' + y + '.png?key=' + encodeURIComponent(VIEW.karte.cartoKey || '');
  return 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png';
}
/* Kachelspeicher: Bildelemente bleiben zwischen den Zeichenvorgängen erhalten. So blitzt beim Verschieben nichts auf,
   und noch nicht geladene Kacheln werden zunächst durch schon geladene gröbere (oder feinere) Nachbarebenen ersetzt. */
/* Zwischenspeicher für das Luftbild (IndexedDB, nur lokal): einmal geladene Kacheln kommen beim nächsten Besuch von der Platte.
   Der Dienst sendet "no-store"; der Browser-Cache hilft also nicht. Haltbarkeit 30 Tage, höchstens 4000 Kacheln. Fehlt der Speicher oder
   erlaubt der Dienst den Abruf nicht, lädt die Kachel wie bisher direkt. */
const KCACHE = {
  db: null, offen: null, kaputt: false, TTL: 30 * 86400000, MAX: 4000, puts: 0, epoch: 0,
  // Hard budget for the newly authorized Hamburg application library.
  // Existing public-source/SVG storage paths are unchanged.
  HH_PREFIX:'v2-amtlich-fest:hamburg2026:',HH_MAX:512,HH_BYTES:128*1024*1024,
  hhOffen:0,hhBytes:0,hhEpoch:0,hhTx:new Set(),
  hhAbbrechen:function(){
    KCACHE.hhEpoch++;
    for(const tx of KCACHE.hhTx)try{tx.abort();}catch(e){}
  },
  hhAuswahl:function(rows,size){
    const sort=rows.slice().sort((a,b)=>a.t-b.t||a.key.localeCompare(b.key));
    let bytes=size+sort.reduce((n,r)=>n+r.size,0),count=sort.length+1,i=0;
    while(count>KCACHE.HH_MAX||bytes>KCACHE.HH_BYTES){
      const row=sort[i++];if(!row)throw Error('HH archive budget');
      count--;bytes-=row.size;
    }
    return sort.slice(0,i).map(r=>r.key);
  },
  hhPut:function(key,blob,guard,epoch){
    const Q=typeof KARTE_V2_QUELLEN==='undefined'?null:KARTE_V2_QUELLEN,prefix=Q?.HH_ARCHIV_PREFIX;
    if(!prefix||!key.startsWith(prefix)||Q.bildSpeicherKey('hamburg2026',key.slice(prefix.length))!==key||
      !(blob instanceof Blob)||blob.type!=='image/png'||blob.size<24||blob.size>2*1024*1024||
      KCACHE.hhOffen>=32||KCACHE.hhBytes+blob.size>16*1024*1024)return Promise.resolve(false);
    const h=KCACHE.hhEpoch,valid=()=>h===KCACHE.hhEpoch&&epoch===KCACHE.epoch&&guard();
    if(!valid())return Promise.resolve(false);
    KCACHE.hhOffen++;KCACHE.hhBytes+=blob.size;
    return KCACHE.oeffnen().then(db=>{
      if(!valid())return false;
      return new Promise((ok,no)=>{
        // One serialized readwrite transaction counts, evicts and inserts.
        // Never evict another dataset to satisfy the HH-specific budget.
        const tx=db.transaction('k','readwrite'),st=tx.objectStore('k'),rows=[];
        KCACHE.hhTx.add(tx);
        let geschrieben=false;
        tx.oncomplete=()=>{KCACHE.hhTx.delete(tx);if(geschrieben&&++KCACHE.puts%40===0)KCACHE.aufraeumen();ok(geschrieben);};
        tx.onabort=()=>{KCACHE.hhTx.delete(tx);ok(false);};
        tx.onerror=()=>{}; // default IndexedDB error action aborts transaction
        const now=Date.now(),range=IDBKeyRange.bound(KCACHE.HH_PREFIX,KCACHE.HH_PREFIX+'\uffff');
        const req=st.openCursor(range);
        req.onsuccess=()=>{
          try{
            if(!valid()){tx.abort();return;}
            const cur=req.result;
            if(cur){
              const v=cur.value;
              if(!v||!(v.blob instanceof Blob)||!Number.isFinite(v.t)||now-v.t<0||now-v.t>=KCACHE.TTL||
                v.blob.size<24||v.blob.size>2*1024*1024||v.blob.type!=='image/png')cur.delete();
              else if(cur.key!==key)rows.push({key:cur.key,t:v.t,size:v.blob.size});
              cur.continue();return;
            }
            for(const k of KCACHE.hhAuswahl(rows,blob.size))st.delete(k);
            if(!valid()){tx.abort();return;}
            st.put({blob,t:now},key);geschrieben=true;
          }catch(e){try{tx.abort();}catch(err){no(e);}}
        };
      });
    }).catch(()=>false).finally(()=>{KCACHE.hhOffen--;KCACHE.hhBytes-=blob.size;});
  },
  oeffnen: function () {
    if(KCACHE.kaputt)return Promise.reject(Error('aus'));
    if(KCACHE.db)return Promise.resolve(KCACHE.db);
    if(KCACHE.offen)return KCACHE.offen;
    KCACHE.offen=new Promise(function (ok, nein) {
      let r;
      try { r = indexedDB.open('fieldterminal.kacheln', 1); } catch (x) { KCACHE.kaputt = true; nein(x); return; }
      r.onupgradeneeded = function () { const st = r.result.createObjectStore('k'); st.createIndex('t', 't'); };
      r.onsuccess = function () {
        const db=r.result;KCACHE.db=db;
        db.onversionchange=()=>{db.close();if(KCACHE.db===db)KCACHE.db=null;};
        ok(db);
      };
      r.onerror = function () { KCACHE.kaputt = true; nein(r.error); };
    }).finally(()=>{KCACHE.offen=null;});
    return KCACHE.offen;
  },
  get: function (key, ttl = KCACHE.TTL) {
    if(!Number.isFinite(ttl)||ttl<=0)return Promise.resolve(null);
    ttl=Math.min(ttl,KCACHE.TTL);
    return KCACHE.oeffnen().then(function (db) {
      return new Promise(function (ok) {
        const q = db.transaction('k').objectStore('k').get(key);
        q.onsuccess = function () { const v = q.result; ok(v && v.blob && Number.isFinite(v.t) && Date.now() - v.t >= 0 && Date.now() - v.t < ttl ? v.blob : null); };
        q.onerror = function () { ok(null); };
      });
    });
  },
  put: function (key, blob, guard = () => true, epoch = KCACHE.epoch) {
    if(typeof key==='string'&&key.startsWith(KCACHE.HH_PREFIX))return KCACHE.hhPut(key,blob,guard,epoch);
    return KCACHE.oeffnen().then(function (db) {
      if(epoch!==KCACHE.epoch||!guard())return false;
      return new Promise(function(ok,nein){
        const tx=db.transaction('k','readwrite');
        tx.oncomplete=()=>{if(++KCACHE.puts%40===0)KCACHE.aufraeumen();ok(true);};
        tx.onerror=tx.onabort=()=>nein(tx.error);
        tx.objectStore('k').put({blob:blob,t:Date.now()},key);
      });
    }).catch(function () {return false;});
  },
  aufraeumen: function () {
    KCACHE.oeffnen().then(function (db) {
      const st = db.transaction('k', 'readwrite').objectStore('k'), c = st.count();
      c.onsuccess = function () {
        let zuviel=c.result>KCACHE.MAX?c.result-Math.round(KCACHE.MAX*.9):0;
        const grenze=Date.now()-KCACHE.TTL;
        st.index('t').openCursor().onsuccess=function(ev){
          const cur=ev.target.result;if(!cur)return;
          if(cur.key<grenze||zuviel>0){cur.delete();zuviel--;cur.continue();}
        };
      };
    }).catch(function () {});
  },
  anzahl: function () { return KCACHE.oeffnen().then(function (db) { return new Promise(function (ok) { const c = db.transaction('k').objectStore('k').count(); c.onsuccess = function () { ok(c.result); }; c.onerror = function () { ok(0); }; }); }).catch(function () { return 0; }); },
  leeren: function () { KCACHE.epoch++; KCACHE.hhAbbrechen(); return KCACHE.oeffnen().then(function (db) { return new Promise(function (ok) {
    const tx=db.transaction('k','readwrite');tx.oncomplete=()=>ok(true);tx.onerror=tx.onabort=()=>ok(false);tx.objectStore('k').clear();
  }); }).catch(function () {return false;}); },
  laden: function (el, url) {
    const frei = function (u) { el.addEventListener('load', function () { try { URL.revokeObjectURL(u); } catch (x) {} }, { once: true }); };
    const direkt = function () { el.setAttribute('href', url); };
    const epoch=KCACHE.epoch;
    KCACHE.get(url).then(function (blob) {
      if (blob) { const u = URL.createObjectURL(blob); frei(u); el.setAttribute('href', u); return; }
      return fetch(url, { mode: 'cors', cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('http'); return r.blob(); }).then(function (b) {
        if (!b || b.size < 100 || !/^image\//.test(b.type)) throw new Error('inhalt');
        KCACHE.put(url, b, ()=>true, epoch);
        const u = URL.createObjectURL(b); frei(u); el.setAttribute('href', u);
      });
    }).catch(direkt);
  }
};
const KACHELN = new Map(); let kachelFrame = 0, kachelTimer = 0;
function kachelNachladen() {
  clearTimeout(kachelTimer);
  kachelTimer = setTimeout(function () { const svg = typeof $ === 'function' ? $('k-svg') : null; if (svg && !VIEW.karte.flug && !VIEW.karte.ziehen) zeichneKarte(svg); }, 350);   /* Ersatzkacheln wieder entfernen */
}
function kachelHolen(url, ebKey, z, x, y) {
  const k = ebKey + '|' + z + '|' + x + '|' + y;
  let c = KACHELN.get(k);
  if (!c || c.url !== url) {
    const luftK = url.indexOf(LUFTBILD_WMS) === 0 && typeof indexedDB !== 'undefined' && typeof fetch === 'function';
    const el = s('image', luftK ? { preserveAspectRatio: 'none' } : { href: url, preserveAspectRatio: 'none' });
    if (luftK) KCACHE.laden(el, url);
    c = { el: el, ok: false, fehler: false, url: url, z: z, x: x, y: y, eb: ebKey, f: 0 };
    const q = KQ[ebKey] || (KQ[ebKey] = { ok: 0, fehler: 0 });
    el.addEventListener('load', function () { c.ok = true; q.ok++; kachelNachladen(); });
    el.addEventListener('error', function () { c.fehler = true; q.fehler++; });
    KACHELN.set(k, c);
    if (KACHELN.size > 900) { const alt = []; KACHELN.forEach(function (v, kk) { if (v.f < kachelFrame - 40) alt.push(kk); }); alt.slice(0, 300).forEach(function (kk) { const v = KACHELN.get(kk); if (v && v.el.parentNode) v.el.parentNode.removeChild(v.el); KACHELN.delete(kk); }); }
  }
  c.f = kachelFrame;
  return c;
}
/* Dauerhafte Kachelgruppe: Die Bildelemente bleiben beim Neuzeichnen im Dokument und werden nur umgesetzt oder ein- und ausgeblendet.
   Dadurch entfällt das Entfernen und Wiedereinsetzen, das ein kurzes Schwarz verursachen kann. */
const KGRUPPE = { wurzel: null, teile: {}, sicht: new Set() };
function kachelTeil(key, rolle) {
  if (!KGRUPPE.wurzel) KGRUPPE.wurzel = s('g', { class: 'k-kachelgruppe' });
  const k = key + '|' + rolle;
  if (!KGRUPPE.teile[k]) { KGRUPPE.teile[k] = s('g', { class: 'k-kachelteil' }); KGRUPPE.wurzel.appendChild(KGRUPPE.teile[k]); }
  return KGRUPPE.teile[k];
}
function kachelAblegen(el, key, rolle, neuSicht) {
  const g = kachelTeil(key, rolle);
  if (el.parentNode !== g) g.appendChild(el);
  neuSicht.add(el);
}
function kachelnZeichnen(P, kids) {
  const K = VIEW.karte, z = Math.max(0, Math.min(19, Math.round(K.zoom))), n = Math.pow(2, z), ts = P.Wd / n;
  const tx = function (lon) { return Math.floor((lon + 180) / 360 * n); };
  const ty = function (lat) { const r = Math.max(-85, Math.min(85, lat)) * DEG; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n); };
  const x0 = tx(P.lon(0)), x1 = tx(P.lon(KW)), y0 = Math.max(0, ty(P.lat(0))), y1 = Math.min(n - 1, ty(P.lat(KH)));
  if ((x1 - x0 + 1) * (y1 - y0 + 1) > 60) return;
  kachelFrame++;
  KACHEL_VERMERK = [];
  const neuSicht = new Set();
  const hatKey = !!(K.cartoKey || '').trim(), luft = K.anbieter === 'luftbild' || K.anbieter === 'hybrid';
  /* Ganz in Berlin: die dunkle Unterlage wird nicht gebraucht und nicht geladen */
  const imBerlin = P.lon(0) >= BERLIN_BOX[0] && P.lon(KW) <= BERLIN_BOX[2] && P.lat(KH) >= BERLIN_BOX[1] && P.lat(0) <= BERLIN_BOX[3];
  /* Ebenen von unten nach oben */
  const ebenen = [];
  if (!luft) ebenen.push({ key: K.anbieter + (K.cartoStil || ''), u: kachelURL, dunkel: VIEW.karte.dunkel && K.anbieter !== 'carto' });
  else {
    if (hatKey && !(imBerlin && z >= 10)) ebenen.push({ key: 'cn', u: function (zz, xx, yy) { return cartoURL('dark_nolabels', zz, xx, yy); }, dunkel: false });
    Object.keys(SAT_QUELLEN).forEach(function (k) {
      const q = SAT_QUELLEN[k];
      if (z < q.zmin || z > q.zmax || (K.quellenAus || {})[k]) return;
      ebenen.push({ key: k, u: q.url, dunkel: false, quelle: k });
    });
    if (z >= 10) ebenen.push({ key: 'lb', u: luftbildURL, dunkel: false });
    if (K.anbieter === 'hybrid' && hatKey) ebenen.push({ key: 'cl', u: function (zz, xx, yy) { return cartoURL('dark_only_labels', zz, xx, yy); }, dunkel: false, beschr: true });
  }
  ebenen.forEach(function (eb) { if (eb.quelle) { const q = SAT_QUELLEN[eb.quelle], st = KQ[eb.key]; KACHEL_VERMERK.push(q.kurz + (st && st.fehler >= 3 && !st.ok ? ' (nicht erreichbar)' : '')); } });
  const gesetzt = new Set();
  const setze = function (c, zz, xx, yy, dunkel, beschr, ebk) {
    if (gesetzt.has(c.el)) return;
    gesetzt.add(c.el);
    const nn = Math.pow(2, zz), lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * yy / nn))) / DEG, ts2 = P.Wd / nn;
    const el = c.el;
    el.setAttribute('x', P.px(xx / nn * 360 - 180).toFixed(2)); el.setAttribute('y', P.py(lat).toFixed(2));
    el.setAttribute('width', (ts2 + 0.6).toFixed(2)); el.setAttribute('height', (ts2 + 0.6).toFixed(2));
    el.setAttribute('class', 'k-kachel' + (dunkel ? ' dunkel' : '') + (beschr ? ' beschriftung' : ''));
    kachelAblegen(el, ebk, 'u', neuSicht);
  };
  ebenen.forEach(function (eb) {
    const unten = [], oben = [];
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const xm = ((x % n) + n) % n, url = eb.u(z, xm, y);
      if (!url) continue;
      const c = kachelHolen(url, eb.key, z, xm, y);
      if (!c.ok && !eb.beschr) {
        /* Ersatz: gröbere Ebenen darüber, sonst die vier feineren darunter */
        let fand = false;
        for (let d = 1; d <= 3 && !fand && z - d >= 0; d++) {
          const k = eb.key + '|' + (z - d) + '|' + (xm >> d) + '|' + (y >> d), p = KACHELN.get(k);
          if (p && p.ok && !gesetzt.has(p.el)) { unten.push([p, z - d, xm >> d, y >> d]); fand = true; }
        }
        if (!fand) for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) {
          const k = eb.key + '|' + (z + 1) + '|' + (xm * 2 + dx) + '|' + (y * 2 + dy), p = KACHELN.get(k);
          if (p && p.ok && !gesetzt.has(p.el)) unten.push([p, z + 1, xm * 2 + dx, y * 2 + dy]);
        }
      }
      oben.push([c, z, xm, y, x]);
    }
    unten.forEach(function (u) { u[0].f = kachelFrame; setze(u[0], u[1], u[2], u[3], eb.dunkel, eb.beschr, eb.key); });
    oben.forEach(function (o) {
      /* Der Abstand über die Dateline hinaus: Position aus dem ungewrappten x, damit die Kachel am richtigen Ort liegt */
      const c = o[0], nn = n, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * o[3] / nn))) / DEG;
      if (gesetzt.has(c.el)) return;
      gesetzt.add(c.el);
      const el = c.el;
      el.setAttribute('x', P.px(o[4] / nn * 360 - 180).toFixed(2)); el.setAttribute('y', P.py(lat).toFixed(2));
      el.setAttribute('width', (ts + 0.6).toFixed(2)); el.setAttribute('height', (ts + 0.6).toFixed(2));
      el.setAttribute('class', 'k-kachel' + (eb.dunkel ? ' dunkel' : '') + (eb.beschr ? ' beschriftung' : ''));
      kachelAblegen(el, eb.key, 'o', neuSicht);
    });
  });
  /* Reihenfolge der Teilgruppen wie die Ebenen (nur bei Änderung wird umgesetzt), nicht benötigte ausblenden */
  const W = KGRUPPE.wurzel; let pos = 0;
  ebenen.forEach(function (eb) { ['u', 'o'].forEach(function (r) {
    const g = kachelTeil(eb.key, r); g.removeAttribute('display');
    if (W.childNodes[pos] !== g) W.insertBefore(g, W.childNodes[pos] || null);
    pos++;
  }); });
  Object.keys(KGRUPPE.teile).forEach(function (k) { const g = KGRUPPE.teile[k]; if (!ebenen.some(function (eb) { return k === eb.key + '|u' || k === eb.key + '|o'; })) g.setAttribute('display', 'none'); });
  KGRUPPE.sicht.forEach(function (el) { if (!neuSicht.has(el)) el.setAttribute('display', 'none'); });
  neuSicht.forEach(function (el) { el.removeAttribute('display'); });
  KGRUPPE.sicht = neuSicht;
  kids.push(W);
}
function karteSymbol(m, x, y) {
  const hoch = m.stufe >= 4 ? ' hoch' : '';
  let sym;
  if (m.kat === 'zugriff') sym = [s('circle', { cx: x, cy: y, r: 6, class: 'k-m zugriff' }), s('line', { x1: x - 4, y1: y - 4, x2: x + 4, y2: y + 4, class: 'k-kreuz' }), s('line', { x1: x - 4, y1: y + 4, x2: x + 4, y2: y - 4, class: 'k-kreuz' })];
  else if (m.kat === 'pin') sym = [s('circle', { cx: x, cy: y, r: 6.5, class: 'k-m pin' }), s('circle', { cx: x, cy: y, r: 2, class: 'k-pin-kern' })];
  else if (m.kat === 'ausgang') sym = [s('polygon', { points: [x, y - 6, x + 5.5, y + 4, x - 5.5, y + 4].join(' '), class: 'k-m ausgang' })];
  else if (m.kat === 'standort') sym = [s('circle', { cx: x, cy: y, r: 5.5, class: 'k-m standort' }), s('line', { x1: x - 3.2, y1: y, x2: x + 3.2, y2: y, class: 'k-kreuz' }), s('line', { x1: x, y1: y - 3.2, x2: x, y2: y + 3.2, class: 'k-kreuz' })];
  else if (m.kat === 'ort') sym = [s('polygon', { points: [x, y - 6.5, x + 6.5, y, x, y + 6.5, x - 6.5, y].join(' '), class: 'k-m ort' + hoch })];
  else if (m.typ === 'Organisation') sym = [s('rect', { x: x - 5, y: y - 5, width: 10, height: 10, rx: 1.5, class: 'k-m org' + hoch }), s('line', { x1: x - 2, y1: y - 2.5, x2: x - 2, y2: y + 2.5, class: 'k-glyph org' }), s('line', { x1: x + 2, y1: y - 2.5, x2: x + 2, y2: y + 2.5, class: 'k-glyph org' })];
  else if (m.asset) sym = [s('circle', { cx: x, cy: y, r: 10, class: 'k-asset-ring' }), s('circle', { cx: x, cy: y, r: 5.5, class: 'k-m asset' }), s('circle', { cx: x, cy: y, r: 1.8, class: 'k-asset-punkt' })];
  else sym = [s('circle', { cx: x, cy: y, r: 6.2, class: 'k-m person' + hoch }), s('circle', { cx: x, cy: y - 1.7, r: 1.7, class: 'k-glyph' }), s('path', { d: 'M ' + (x - 3.3) + ' ' + (y + 3.4) + ' Q ' + x + ' ' + (y - 0.6) + ' ' + (x + 3.3) + ' ' + (y + 3.4), class: 'k-glyph' })];
  /* Hohe Bedrohung: ruhige, feste Ringe in Warnfarbe, ohne Blinken */
  if (m.stufe >= 4) { sym.unshift(s('circle', { cx: x, cy: y, r: 11, class: 'k-hoch-ring' })); if (m.stufe >= 5) sym.unshift(s('circle', { cx: x, cy: y, r: 14.5, class: 'k-hoch-ring zwei' })); }
  return sym;
}
function karteFensterLage() {
  const L = karteFenster();
  return { liste: L, aktiv: L.filter(function (w) { return w.zustand === 'aktiv'; }), kommend: L.filter(function (w) { return w.zustand === 'ausstehend'; }).sort(function (a, b) { return a.von - b.von; }) };
}
/* K1b-1: rendererinterne Identität getrennt von gespeicherten Kennungen.
   Sichtungsnummern können im importierten Bestand je Dossier wiederkehren. JSON-Tupel
   verhindern Trennzeichenkollisionen und ändern keine Produkt-ID. */
function karteRenderSchluessel(art, id, entId) {
  return JSON.stringify(art === 'sichtung' ? [art, entId, id] : [art, id]);
}
function karteMarkerSchluessel(m) {
  return karteRenderSchluessel(m.kat === 'sichtung' ? 'sichtung' : m.entitaet ? 'dossier' : m.kat, m.id, m.entId);
}
/* Eine alte Produkt-ID darf nur dann ohne Schlüssel aufgelöst werden, wenn sie eindeutig ist. */
function karteMarkerFinden(id, key, marker) {
  if (!id) return null;
  const treffer = (marker || karteMarker()).filter(function (m) {
    return m.id === id && (!key || karteMarkerSchluessel(m) === key);
  });
  return treffer.length === 1 ? treffer[0] : null;
}
function karteAuswahlSchluessel() {
  const K = VIEW.karte, s = K.auswahlIdentitaet;
  return s && s.id === K.auswahl ? s.key : null;
}
function karteMarkerAuswahl(marker) {
  return karteMarkerFinden(VIEW.karte.auswahl, karteAuswahlSchluessel(), marker);
}
function karteAuswahlNachricht(marker) {
  const m = karteMarkerAuswahl(marker);
  return { typ: 'karte3d-auswahl', id: VIEW.karte.auswahl || null, renderKey: m ? karteMarkerSchluessel(m) : null };
}
function karteRenderModell() {
  const K = VIEW.karte;
  /* Vorhandene Zugangs-/Ebenenfilter bleiben die einzige Quelle. Keine Persistenz, kein Cache. */
  const marker = karteMarker().map(function (m) {
    return Object.assign({}, m, { renderKey: karteMarkerSchluessel(m), ll: m.ll.slice() });
  });
  const zonen = (K.ebenen.zonen === false ? [] : karteZonen()).map(function (z) {
    return Object.assign({}, z, { renderKey: karteRenderSchluessel('zone', z.id), ll: z.ll && z.ll.slice() });
  });
  const sichtbar = new Set(marker.filter(function (m) { return m.entitaet; }).map(function (m) { return m.id; }));
  const kanten = K.ebenen.verbindungen ? dossierRechercheKanten().filter(function (v) {
    return sichtbar.has(v.von) && sichtbar.has(v.nach);
  }).map(function (v) {
    return Object.assign({}, v, { renderKey: karteRenderSchluessel('verbindung', v.id) });
  }) : [];
  return { marker: marker, zonen: zonen, kanten: kanten };
}
/* K4c: local search over the exact authorized, layer-filtered map model.
   No external geocoder, persistent index, or raw dossier cache. */
function karteSuchTreffer(modell,frage,typ='alle') {
  const q=falten(frage||'').trim();
  if(!q||!['alle','pin','zone','sichtung','dossier','sonstige'].includes(typ))return [];
  const zeilen=modell.marker.map(o=>({o,typ:o.kat==='pin'?'pin':o.kat==='sichtung'?'sichtung':o.entitaet?'dossier':'sonstige',
    label:o.kat==='pin'?'Pin':o.kat==='sichtung'?'Sichtung':o.entitaet?'Dossier '+o.typ:o.kat==='ausgang'?'Ausgangsort':'Standort'}))
    .concat(modell.zonen.map(o=>({o,typ:'zone',label:'Zone'})));
  const anzahl=new Map();
  for(const x of zeilen)anzahl.set(x.o.renderKey,(anzahl.get(x.o.renderKey)||0)+1);
  return zeilen.filter(x=>x.o.renderKey&&anzahl.get(x.o.renderKey)===1&&Array.isArray(x.o.ll)&&x.o.ll.length===2&&x.o.ll.every(Number.isFinite)&&
    (typ==='alle'||typ===x.typ)).map(x=>{
    const o=x.o,name=sperreText(o.name||o.id),label=x.label;
    return {id:o.id,key:o.renderKey,typ:x.typ,label,name,entId:x.typ==='sichtung'?o.entId:null};
  }).map(x=>{
    const id=falten(x.id),name=falten(x.name),text=falten([x.id,x.name,x.label,x.entId||''].join(' '));
    if(!q.split(/\s+/).every(w=>text.includes(w)))return null;
    return {x,rank:id===q?0:name===q?1:id.startsWith(q)||name.startsWith(q)?2:3};
  }).filter(Boolean).sort((a,b)=>a.rank-b.rank||a.x.name.localeCompare(b.x.name,'de')||a.x.key.localeCompare(b.x.key))
    .slice(0,30).map(a=>a.x);
}
/* Analytic geographic bounds, fitted in the unrotated Mercator view.
   tileSize belongs to the target renderer (SVG 256, MapLibre 512).
   Keep a margin on both axes; cap zoom for small zones. No persistence. */
function karteZoneKamera(zn,breite,hoehe,tileSize=256,minZoom=1.6,maxZoom=19) {
  const n=KARTE_GEOMETRIE.normalisieren(zn);
  if(!n.ok||![breite,hoehe,tileSize,minZoom,maxZoom].every(Number.isFinite)||breite<=0||hoehe<=0||tileSize<=0||maxZoom<minZoom)return null;
  const [west,sued,ost,nord]=KARTE_GEOMETRIE.bounds(n.geometrie);
  const rad=Math.PI/180, mercator=lat=>Math.log(Math.tan(Math.PI/4+lat*rad/2));
  const ys=mercator(sued),yn=mercator(nord),dx=(ost-west)/360,dy=(yn-ys)/(2*Math.PI);
  const zoom=Math.max(minZoom,Math.min(maxZoom,Math.log2(Math.min(breite*.76/(tileSize*dx),hoehe*.76/(tileSize*dy)))));
  const lat=(2*Math.atan(Math.exp((ys+yn)/2))-Math.PI/2)/rad,lon=(west+ost)/2;
  return {lat,lon,zoom};
}
function karteZoneZentrieren(id,fertig) {
  const z=karteZoneFinden(id),K=VIEW.karte;
  if(!z||!z.profil||K.ebenen.zonen===false)return false;
  karteBezugSetzen(id);
  // The explicitly selected legacy iframe has no bounds-fit contract.
  // Keep its exact geographic reference and former zoom behavior.
  if(K.ansicht3d){karteFlug(z.ll[0],z.ll[1],Math.max(K.zoom,15),fertig,id);return true;}
  if(typeof KARTE_V2_DEV!=='undefined'&&KARTE_V2_DEV.kameraZone(id,fertig))return true;
  const ziel=karteZoneKamera(z,KW,KH,256,1.6,Math.max(K.zoom,15));
  if(!ziel)return false;
  karteFlug(ziel.lat,ziel.lon,ziel.zoom,fertig,id);
  return true;
}
function karteSuchSprung(id,key) {
  const K=VIEW.karte;
  if(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen)return false;
  const modell=karteRenderModell(),x=kartePanelObjekt(id,key,modell);
  if(!x||!['marker','zone'].includes(x.art)||!Array.isArray(x.objekt.ll)||!x.objekt.ll.every(Number.isFinite))return false;
  // Zones have their own render-key contract; marker lookup rejects zone keys.
  if(x.art==='zone'){
    if(!kartePanelObjekt(id,null,modell))return false;
    karteWaehlen(id,false);
    if(x.objekt.profil)return karteZoneZentrieren(id,karteAuswahlAnzeige);
  }else karteWaehlen(id,false,key);
  const ll=x.objekt.ll;
  karteFlug(ll[0],ll[1],Math.max(K.zoom,16.5),karteAuswahlAnzeige,id);
  return true;
}
/* Same geographic ring as MapLibre, projected into the local SVG view.
   Bounds use projected vertices, not a radius around the reference point. */
function karteZonenPfad(zn, P) {
  const geo = KARTE_GEOMETRIE.normalisieren(zn);
  if (!geo.ok) return null;
  const ring = KARTE_GEOMETRIE.ring(geo.geometrie).coordinates[0];
  // A continuous circle can straddle the date line. Draw its nearest
  // world copy, without changing geographic data or the persisted center.
  const shift=360*Math.round((P.lon(KW/2)-geo.ll[1])/360);
  const xy = ring.map(p => [P.px(p[0]+shift), P.py(p[1])]);
  let xmin=Infinity, ymin=Infinity, xmax=-Infinity, ymax=-Infinity;
  for(const [x,y] of xy){xmin=Math.min(xmin,x);ymin=Math.min(ymin,y);xmax=Math.max(xmax,x);ymax=Math.max(ymax,y);}
  return {d:xy.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ')+' Z', xmin,ymin,xmax,ymax, ll:[geo.ll[0],geo.ll[1]+shift], typ:geo.geometrie.typ};
}
/* Detached preview contract; never insert draft geometry into the
   authorized object model or attach data-id / hit classes. */
/* Screen <-> SVG viewBox for the geometry tool; preserve the real
   aspect ratio and letterboxing, not merely the element's bounding box. */
function karteEntwurfSVGKoordinaten(svg,xy,zurKarte){
  try{
    const matrix=svg.getScreenCTM();if(!matrix||!Array.isArray(xy)||xy.length!==2||!xy.every(Number.isFinite))return null;
    const p=new DOMPoint(xy[0],xy[1]).matrixTransform(zurKarte?matrix.inverse():matrix);
    return Number.isFinite(p.x)&&Number.isFinite(p.y)?[p.x,p.y]:null;
  }catch(e){return null;}
}
function karteEntwurfSVG(v,P) {
  if(!v)return null;
  const kinder=[],pfad=v.form&&karteZonenPfad(v.form,P);
  if(pfad)kinder.push(s('path',{d:pfad.d,fill:'#75d9e8','fill-opacity':.14,stroke:'#75d9e8','stroke-width':2,'stroke-dasharray':'4 4'}));
  const max=KARTE_GEOMETRIE.grenzen;
  for(const ll of (Array.isArray(v.punkte)?v.punkte:[]).slice(0,max.MAXPTS)){
    if(!Array.isArray(ll)||ll.length!==2||!ll.every(Number.isFinite)||Math.abs(ll[0])>max.MAXLAT||Math.abs(ll[1])>180)continue;
    const lon=ll[1]+360*Math.round((P.lon(KW/2)-ll[1])/360);
    kinder.push(s('circle',{cx:P.px(lon),cy:P.py(ll[0]),r:5,fill:'#75d9e8',stroke:'#101820','stroke-width':2}));
  }
  return s('g',{class:'k-entwurf',style:'pointer-events:none'},...kinder);
}
/* Advanced measurement projection. Same detached geometries as V2;
   no zone IDs, hit classes or interaction handlers. */
/* Advanced measurement: session-only result and snap provenance.
   Revoked/changed/hidden marker invalidates the entire derived result. */
function karteMessungVerwerfen(){if(VIEW.karte)VIEW.karte.messErweitert=null;}
function karteMessungAktuell(marker){
  const K=VIEW.karte,e=K.messErweitert;
  if(!e)return null;
  if(!APP_BEREIT||STATE.ui.modul!=='karte'||K.reiter==='protokoll'||K.pick||K.ansicht3d||K.formEditor||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.messen||document.body.classList.contains('locked')||Zugang.beendet()||K5_FREMDSPERRE){
    karteMessungVerwerfen();return null;
  }
  if(e.refs.some(Boolean)){
    const liste=marker||karteMarker();
    if(e.refs.some((ref,i)=>{
      if(!ref)return false;
      const m=karteMarkerFinden(ref.id,ref.key,liste),ll=e.messung.punkte[i];
      return !m||!ll||m.ll[0]!==ll[0]||m.ll[1]!==ll[1];
    })){karteMessungVerwerfen();return null;}
  }
  return e;
}
function karteMessungAktiv(){const e=karteMessungAktuell();return !!e&&!e.messung.fertig;}
function karteMessungStart(modus){
  const K=VIEW.karte;
  if(!APP_BEREIT||STATE.ui.modul!=='karte'||K.reiter==='protokoll'||K.pick||K.ansicht3d||K.formEditor?.busy||K.formEditor?.drag||document.body.classList.contains('locked')||Zugang.beendet()||K5_FREMDSPERRE)return false;
  const r=KARTE_MESSUNG.start(modus);if(!r.ok)return false;
  if(K.formEditor)karteEntwurfVerwerfen();
  Object.assign(K,{messErweitert:{messung:r.messung,refs:[],fehler:''},messen:false,messPts:[],pinSetzen:false,zoneSetzen:false,zugriffSetzen:false,mehr:[],mehrModus:false,auswahl:null,auswahlIdentitaet:null});
  if(!karteWerkzeugAktualisieren())renderModule();
  return true;
}
function karteMessungAktualisieren(){karteMessungAnzeige();karteRendererDatenAktualisieren();}
function karteMessungKlick(e,eingabe){
  if(karteMessungAktuell()!==e||e.messung.fertig)return false;
  let ll=eingabe.ll,ref=null;
  if(eingabe.markerId){
    const mk=karteMarkerFinden(eingabe.markerId,eingabe.markerKey);
    if(!mk){e.fehler='Messpunkt nicht mehr zugänglich oder nicht eindeutig.';karteMessungAnzeige();return false;}
    ll=mk.ll;ref={id:mk.id,key:karteMarkerSchluessel(mk)};
  }
  const r=KARTE_MESSUNG.punkt(e.messung,ll);
  if(!r.ok){e.fehler=r.grund;karteMessungAnzeige();return false;}
  e.messung=r.messung;e.refs=e.refs.concat([ref]);e.fehler='';
  karteMessungAktualisieren();return true;
}
function karteMessungAktion(e,art){
  if(karteMessungAktuell()!==e)return false;
  if(art==='loeschen'){karteMessungVerwerfen();karteMessungAktualisieren();return true;}
  const r=art==='fertig'?KARTE_MESSUNG.abschliessen(e.messung):art==='zurueck'?KARTE_MESSUNG.zurueck(e.messung):null;
  if(!r||!r.ok){e.fehler=r?.grund||'Messaktion unbekannt';karteMessungAnzeige();return false;}
  e.messung=r.messung;if(art==='zurueck')e.refs=e.refs.slice(0,-1);
  e.fehler='';karteMessungAktualisieren();return true;
}
function karteMessungWahl(prefix){
  return h('select',{id:prefix+'-mess-wahl','aria-label':'Erweiterte Messwerkzeuge',onchange:ev=>{
    const mod=ev.target.value;ev.target.value='';
    if(mod&&!karteMessungStart(mod))meldung('Messwerkzeug nicht verfügbar.');
  }},[['','Messwerkzeuge …'],['strecke','Mehrpunktstrecke'],['flaeche','Fläche'],['radius','Radius'],['winkel','Peilung / Winkel'],['koordinaten','Koordinaten']].map(([value,label])=>h('option',{value},label)));
}
function karteMessungAnzeige(){
  const K=VIEW.karte,e=karteMessungAktuell();
  const svg=$('k-svg');if(svg)svg.classList.toggle('messen',!!(K.messen||(e&&!e.messung.fertig)));
  for(const prefix of ['k','k-v2']){
    const slot=$(prefix+'-mess-editor'),wahl=$(prefix+'-mess-wahl');
    if(wahl)wahl.disabled=!!(K.pick||K.ansicht3d||K.formEditor?.busy||K.formEditor?.drag||K5_FREMDSPERRE||(prefix==='k-v2'&&!KARTE_V2_DEV.adapter()?.ready()));
    if(!slot)continue;
    slot.hidden=!e;
    if(!e){slot.replaceChildren();slot._messStand=null;continue;}
    const stand=[e,e.messung,e.fehler];
    if(slot._messStand?.every((v,i)=>v===stand[i]))continue;
    // Keep an expanded list expanded while the same measurement grows,
    // is finished or undone. A different measurement starts collapsed.
    const abschnitteOffen=slot._messStand?.[0]===e&&!!slot.querySelector('details')?.open;
    slot._messStand=stand;
    const s=e.messung,a=KARTE_MESSUNG.auswerten(s),id=x=>prefix+'-mess-'+x;
    const titel={strecke:'Mehrpunktstrecke',flaeche:'Fläche',radius:'Radius',winkel:'Peilung / Winkel',koordinaten:'Koordinaten'};
    const hilfe={strecke:'Messpunkte nacheinander wählen, dann fertigstellen.',flaeche:'Eckpunkte des Polygons wählen; die Fläche schließt sich automatisch.',radius:'Mittelpunkt und Randpunkt wählen.',winkel:'A und B für Peilung, optional C für den Winkel bei B.',koordinaten:'Einen Punkt wählen.'};
    const button=(key,label,art,disabled=false)=>h('button',{id:id(key),type:'button',disabled,onclick:()=>karteMessungAktion(e,art)},label);
    slot.replaceChildren(
      h('strong',null,titel[s.modus]+(s.fertig?' · abgeschlossen':' · '+s.punkte.length+' Punkte')),
      h('output',{id:id('ergebnis'),role:'status',style:'display:block;font-variant-numeric:tabular-nums;'},e.fehler||KARTE_MESSUNG.text(s)),
      h('small',{hidden:s.fertig},hilfe[s.modus]),
      a.ok&&s.modus==='strecke'?h('details',{id:id('abschnitte'),open:abschnitteOffen},h('summary',null,'Abschnitte ('+a.werte.abschnitte.length+')'),h('ol',{style:'max-height:160px;overflow:auto;'},a.werte.abschnitte.map((v,i)=>h('li',null,(i+1)+' → '+(i+2)+': '+KARTE_MESSUNG.dist(v))))):h('span',{hidden:true}),
      h('div',{class:'row',style:'flex-wrap:wrap;gap:6px;'},
        button('undo','Letzten Punkt zurück','zurueck',!s.punkte.length),
        button('fertig','Fertigstellen','fertig',s.fertig||!a.ok),
        button('clear','Messung löschen','loeschen')));
  }
}
function karteMessungSVG(messung,P){
  if(!messung)return null;
  const kids=[];
  for(const geo of KARTE_MESSUNG.renderGeometrien(messung)){
    const q=geo.type==='Point'?[geo.coordinates]:geo.type==='Polygon'?geo.coordinates[0]:geo.coordinates;
    if(!q.length)continue;
    const shift=360*Math.round((P.lon(KW/2)-q[0][0])/360),xy=q.map(p=>[P.px(p[0]+shift),P.py(p[1])]);
    if(geo.type==='Point')kids.push(s('circle',{cx:xy[0][0],cy:xy[0][1],r:4,class:'k-mess-p'}));
    else kids.push(s('path',{d:xy.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ')+(geo.type==='Polygon'?' Z':''),fill:geo.type==='Polygon'?'rgba(255,255,255,.10)':'none',stroke:'#fff','stroke-width':2,'stroke-dasharray':geo.type==='Polygon'?'4 4':'none'}));
  }
  return s('g',{class:'k-messung-erweitert',style:'pointer-events:none'},...kids);
}
function zeichneKarte(svg, renderModell) {
  const K = VIEW.karte, P = karteProj(), Z = K.ebenen, zm = K.zoom;
  const vb = { lonMin: P.lon(0), lonMax: P.lon(KW), latMin: P.lat(KH), latMax: P.lat(0) };
  const kids = [s('rect', { x: 0, y: 0, width: KW, height: KH, class: 'k-meer' })];
  const E = karteEbenenDaten();
  const kachelnOk = karteKachelnAktiv() && (K.anbieter !== 'carto' || !!(K.cartoKey || '').trim());   /* luftbild/hybrid: Luftbild ohne Schlüssel, Beschriftung und dunkle Unterlage nur mit Schlüssel */
  if (karteKachelnAktiv() && !kachelnOk) kids.push(s('rect', { x: 0, y: 0, width: KW, height: KH, class: 'k-meer' }));
  if (kachelnOk) kachelnZeichnen(P, kids);
  if (!kachelnOk) {
    const d = kartePfad(karteRinge(), P, vb, true, 0.8, function (r) { return (r.b[2] - r.b[0]) * P.Wd / 360 > 0.8 || (r.b[3] - r.b[1]) * P.Wd / 360 > 0.8; });
    if (d) kids.push(s('path', { d: d, class: 'k-land', 'fill-rule': 'evenodd' }));
    else if (!karteRinge().length) kids.push(s('text', { x: KW / 2, y: 24, class: 'k-hinweis', 'text-anchor': 'middle' }, 'Keine Länderumrisse geladen (karte.js fehlt). Markierungen und Gitternetz bleiben nutzbar.'));
    if (Z.gelaende) {
      if (zm >= 3) { const dd = kartePfad(E.seen, P, vb, true, 0.8); if (dd) kids.push(s('path', { d: dd, class: 'k-see' })); }
      if (zm >= 5.2) { const dd = kartePfad(E.siedlung, P, vb, true, 0.6); if (dd) kids.push(s('path', { d: dd, class: 'k-siedlung' })); }
      if (zm >= 3.2) { const dd = kartePfad(E.fluesse, P, vb, false, 0.8); if (dd) kids.push(s('path', { d: dd, class: 'k-fluss', style: 'stroke-width:' + Math.min(2.2, 0.5 + (zm - 3) * 0.2).toFixed(2) + 'px' })); }
    }
    if (Z.strassen && zm >= 5.6) {
      const a = kartePfad(E.strassen, P, vb, false, 0.8, function (r) { return r.k === 1 || zm >= 7; });
      if (a) { kids.push(s('path', { d: a, class: 'k-strasse-glow' })); kids.push(s('path', { d: a, class: 'k-strasse' })); }
    }
  }
  /* Gitternetz */
  const grad = 360 / P.Wd, gs = karteSchritt([0.0005, 0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30], 90, 1 / grad);
  for (let lo = Math.ceil(vb.lonMin / gs) * gs; lo <= vb.lonMax; lo += gs) kids.push(s('line', { x1: P.px(lo), y1: 0, x2: P.px(lo), y2: KH, class: 'k-gitter' }));
  for (let la = Math.ceil(vb.latMin / gs) * gs; la <= vb.latMax; la += gs) kids.push(s('line', { x1: 0, y1: P.py(la), x2: KW, y2: P.py(la), class: 'k-gitter' }));
  /* Ortsnamen */
  if (Z.namen && !kachelnOk) {
    const schwelle = zm < 3.6 ? 5e6 : zm < 4.6 ? 2e6 : zm < 5.6 ? 8e5 : zm < 6.6 ? 3e5 : zm < 7.6 ? 1.5e5 : 0;
    let n = 0;
    for (let i = 0; i < E.orte.length && n < 70; i++) {
      const o = E.orte[i];
      if (o[3] < schwelle) continue;
      const lo = o[1] / 100, la = o[2] / 100;
      if (lo < vb.lonMin || lo > vb.lonMax || la < vb.latMin || la > vb.latMax) continue;
      const x = P.px(lo), y = P.py(la);
      kids.push(s('circle', { cx: x, cy: y, r: o[3] > 1e6 ? 2.6 : 1.8, class: 'k-ortpunkt' }), s('text', { x: x + 5, y: y - 4, class: 'k-ortname' }, o[0]));
      n += 1;
    }
  }
  /* Zeitfenster: außerhalb aller aktiven Fenster wird die Fläche leicht abgedunkelt */
  const FL = Z.fenster ? karteFensterLage() : { liste: [], aktiv: [], kommend: [] };
  if (FL.liste.length && !FL.aktiv.length) kids.push(s('rect', { x: 0, y: 0, width: KW, height: KH, class: 'k-ausserhalb' }));
  kids.push(s('defs', null, s('radialGradient', { id: 'k-vig-g', cx: '50%', cy: '50%', r: '72%' }, s('stop', { offset: '55%', 'stop-color': '#000', 'stop-opacity': '0' }), s('stop', { offset: '100%', 'stop-color': '#000', 'stop-opacity': '.55' }))));
  kids.push(s('rect', { x: 0, y: 0, width: KW, height: KH, fill: 'url(#k-vig-g)', class: 'k-vignette' }));
  /* Route */
  const hk = Z.route ? karteHerkunft() : null;
  if (hk) {
    const x1 = P.px(hk.von[1]), y1 = P.py(hk.von[0]), x2 = P.px(hk.nach[1]), y2 = P.py(hk.nach[0]);
    kids.push(s('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'k-route' }), s('circle', { cx: x1, cy: y1, r: 4, class: 'k-start' }));
    const links = x1 > KW - 200;
    kids.push(s('text', { x: links ? x1 - 7 : x1 + 7, y: y1 - 8, class: 'k-text', 'text-anchor': links ? 'end' : 'start' }, hk.name + ' · Abfahrt'));
    kids.push(s('text', { x: (x1 + x2) / 2 + 6, y: (y1 + y2) / 2 - 6, class: 'k-text dim' }, hk.plan.mittelName + ', ' + dauerText(hk.plan.dauerMin)));
  }
  /* Vermutete Transportroute */
  const rt = Z.strecke ? karteStrecke() : null;
  if (rt) rt.abschnitte.forEach(function (a) {
    const pf = function (pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + P.px(p[1]).toFixed(1) + ' ' + P.py(p[0]).toFixed(1); }).join(' '); };
    if (a.alternative) kids.push(s('path', { d: pf(a.alternative.pts), class: 'k-strecke-alt' }, s('title', null, a.titel + ': Alternative, ' + a.alternative.km + ' km, ca. ' + a.alternative.min + ' min')));
    kids.push(s('path', { d: pf(a.haupt), class: 'k-strecke' }, s('title', null, a.titel + ' (' + a.bewertung + '): ' + a.km + ' km, ca. ' + a.min + ' min, vermutet')));
    const m = a.haupt[Math.floor(a.haupt.length / 2)], mx = P.px(m[1]), my = P.py(m[0]);
    if (mx > 0 && mx < KW && my > 0 && my < KH) kids.push(s('text', { x: mx + 6, y: my - 6, class: 'k-strecke-tag' }, a.id + ' · ' + a.bewertung));
  });
  /* Zeitfenster-Ringe */
  FL.liste.forEach(function (w) {
    const ll = w.ort && karteKoord(w.ort);
    if (!ll) return;
    const cx = P.px(ll[1]), cy = P.py(ll[0]), r = w.zustand === 'aktiv' ? 26 : 20;
    kids.push(s('circle', { cx: cx, cy: cy, r: r, class: 'k-fenster-fl ' + w.zustand }), s('circle', { cx: cx, cy: cy, r: r, class: 'k-fenster ' + w.zustand }, s('title', null, w.id + ' ' + w.titel + ' (' + w.zustand + ')')));
  });
  /* Markierungen und Verbindungen */
  /* SVG-Entflechtung darf den gemeinsamen autorisierten Snapshot nicht verändern.
     Nur die lokalen Zeichenkopien erhalten llV/llW und verschobene Koordinaten. */
  const modell = renderModell || karteRenderModell(), marker = modell.marker.map(m => ({ ...m, ll: m.ll.slice() })), def = karteAuftragsansicht(), pos = {};
  const ci = def && STATE.agent.checkin && STATE.agent.checkin.standortId, zielpersonen = def ? zielpersonenListe() : [];
  /* Markierungen, die sich überdecken, werden auf einem kleinen Kreis aufgefächert; ein Leitstrich führt zur wahren Lage */
  { const gruppen = [];
    marker.forEach(function (m) {
      if (m.kat === 'sichtung') return;
      const x = P.px(m.ll[1]), y = P.py(m.ll[0]);
      if (x < -30 || x > KW + 30 || y < -30 || y > KH + 30) return;
      const g = gruppen.find(function (q) { return Math.abs(q.x - x) < 13 && Math.abs(q.y - y) < 13; });
      if (g) g.m.push(m); else gruppen.push({ x: x, y: y, m: [m] });
    });
    gruppen.forEach(function (g) {
      if (g.m.length < 2) return;
      g.m.sort(function (a, b) { return a.id < b.id ? -1 : 1; });
      g.m.forEach(function (m, i) {
        const w = -Math.PI / 2 + i * 2 * Math.PI / g.m.length, r = 15 + g.m.length * 2;
        m.llV = [P.lat(g.y + Math.sin(w) * r), P.lon(g.x + Math.cos(w) * r)];
        kids.push(s('line', { x1: g.x, y1: g.y, x2: g.x + Math.cos(w) * r, y2: g.y + Math.sin(w) * r, class: 'k-leit' }));
      });
      kids.push(s('circle', { cx: g.x, cy: g.y, r: 1.6, class: 'k-leitpunkt' }));
    });
  }
  marker.forEach(function (m) { if (m.llV) { m.llW = m.ll; m.ll = m.llV; } });             /* Zeichenlage; ll bleibt für Popup und Zentrieren die wahre Lage */
  marker.forEach(function (m) { if (m.entitaet) pos[m.id] = m; });
  if (Z.verbindungen) {
    modell.kanten.forEach(function (v) {
      const a = pos[v.von], b = pos[v.nach];
      if (!a || !b) return;
      const x1 = P.px(a.ll[1]), y1 = P.py(a.ll[0]), x2 = P.px(b.ll[1]), y2 = P.py(b.ll[0]);
      if (Math.max(x1, x2) < -20 || Math.min(x1, x2) > KW + 20 || Math.max(y1, y2) < -20 || Math.min(y1, y2) > KH + 20) return;
      if (Math.abs(x1 - x2) + Math.abs(y1 - y2) < 6) return;
      const g = String(v.bewertung || 'F').charAt(0), st = g === 'A' || g === 'B' ? 'stark' : g === 'C' ? 'mittel' : 'schwach';
      const an = K.auswahl === v.id || K.auswahl === v.von || K.auswahl === v.nach;
      const titel = v.typ + ' · ' + bewertungText(bewertungEff(v).code) + ' · ' + anzeige(entitaet(v.von)) + (v.richtung === 'beidseitig' ? ' ↔ ' : ' → ') + anzeige(entitaet(v.nach));
      const gv = s('g', { class: 'k-verbg', 'data-vid': v.id, 'data-render-key': v.renderKey, 'data-von': v.von, 'data-nach': v.nach }, s('title', null, titel),
        s('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'k-verb ' + st + (an ? ' an' : '') + (K.auswahl === v.id ? ' sel' : '') }),
        s('line', { x1: x1, y1: y1, x2: x2, y2: y2, class: 'k-verb-hit', 'data-vid': v.id }));
      kids.push(gv);
      if (an || zm >= 12.5) kids.push(s('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 4, class: 'k-text dim', 'text-anchor': 'middle' }, v.typ + ' ' + bewertungEff(v).code));
    });
  }
  /* Lagezonen: je Standort eine Zone, dazu eigene; Radius in Metern, bewegen sich mit der Karte */
  if (Z.zonen !== false) {
    const mpx = 40075017 * Math.cos(K.lat * DEG) / P.Wd;
    modell.zonen.forEach(function (zn) {
      if(zn.profil){
        const p=karteZonenPfad(zn,P);
        if(!p||p.xmax< -12||p.xmin>KW+12||p.ymax< -12||p.ymin>KH+12)return;
        const x=P.px(p.ll[1]),y=P.py(p.ll[0]),sel=K.auswahl===zn.id,mehr=(K.mehr||[]).includes(zn.id);
        if(zm<8&&!sel&&Math.max(p.xmax-p.xmin,p.ymax-p.ymin)<18)return;
        const label=p.typ==='kreis'?'Radius '+zn.r+' m':p.typ==='rechteck'?'Rechteck':'Polygon';
        const g=s('g',{class:'k-zone profil eigen'+(sel?' sel':'')+(mehr?' mehr':''),'data-id':zn.id,'data-render-key':zn.renderKey},
          s('title',null,'Zone '+zn.name+' · '+label+' · Stand '+fmtZ(zn.stand||zn.t)),
          s('path',{d:p.d,class:'k-zone-fl'}),s('path',{d:p.d,class:'k-zone-ring'}),
          s('path',{d:p.d,class:'k-zone-hit',style:'fill:transparent;pointer-events:all'}));
        // Minimum hit target is interaction-only, never an inflated area.
        if(Math.max(p.xmax-p.xmin,p.ymax-p.ymin)<18)g.appendChild(s('circle',{cx:x,cy:y,r:9,class:'k-zone-hit',style:'fill:transparent;pointer-events:all'}));
        if(Math.max(p.xmax-p.xmin,p.ymax-p.ymin)>=32||sel)g.appendChild(s('text',{x:x,y:p.ymax+13,class:'k-zone-t','text-anchor':'middle'},zn.name));
        kids.push(g);return;
      }
      if(zm<8)return;
      const x = P.px(zn.ll[1]), y = P.py(zn.ll[0]), r = Math.max(zn.art === 'zugriff' ? 7 : 9, zn.r / mpx);
      if (x < -r || x > KW + r || y < -r || y > KH + r) return;
      const zg = zn.art === 'zugriff', lg = zg || zn.profil ? null : zoneLage(zn), kl = zg ? 'zugriff' : zn.profil ? 'profil' : zoneKlasse(zn, lg), sel = K.auswahl === zn.id, mehr = (K.mehr || []).indexOf(zn.id) >= 0;
      const g = s('g', { class: 'k-zone ' + kl + (zn.auto ? ' auto' : ' eigen') + (sel ? ' sel' : '') + (mehr ? ' mehr' : ''), 'data-id': zn.id, 'data-render-key': zn.renderKey },
        s('title', null, zn.profil ? 'Zone ' + zn.name + ' · Radius ' + zn.r + ' m · Stand ' + fmtZ(zn.stand || zn.t) : (zg ? 'Möglicher Zugriffspunkt ' + zn.id : zn.auto ? 'Lagezone ' + zn.standort : 'Zone ' + zn.id + ' ' + zn.name) + ': ' + zoneKurz(zn, lg) + ' · Radius ' + zn.r + ' m'),
        s('circle', { cx: x, cy: y, r: r, class: 'k-zone-fl' }), s('circle', { cx: x, cy: y, r: r, class: 'k-zone-ring' }), s('circle', { cx: x, cy: y, r: r, class: 'k-zone-hit' }));
      if (zg) { g.appendChild(s('line', { x1: x - 5, y1: y, x2: x + 5, y2: y, class: 'k-zone-kreuz' })); g.appendChild(s('line', { x1: x, y1: y - 5, x2: x, y2: y + 5, class: 'k-zone-kreuz' })); }
      if (r >= 16 || sel) g.appendChild(s('text', { x: x, y: zn.auto ? y - r - 5 : y + r + 13, class: 'k-zone-t', 'text-anchor': 'middle' }, zn.profil ? zn.name : zoneKurz(zn, lg)));
      kids.push(g);
    });
  }
  /* Beschriftungen kollisionsfrei: Reihenfolge der Marker, ausgewählter Marker hat Vorrang; verdeckte Namen bleiben im Tooltip und im Popup */
  const belegt = [], gez = {};
  const platz = function (x, y, text, erzwingen) {
    const b = { x1: x, y1: y - 8, x2: x + 6.4 * String(text).length + 4, y2: y + 5 };
    if (!erzwingen && belegt.some(function (o) { return b.x1 < o.x2 && b.x2 > o.x1 && b.y1 < o.y2 && b.y2 > o.y1; })) return false;
    belegt.push(b); return true;
  };
  const ausgewaehlt = karteMarkerAuswahl(marker), auswahlKey = ausgewaehlt && ausgewaehlt.renderKey;
  const reihe = marker.slice().sort(function (a, b2) { return (b2.renderKey === auswahlKey) - (a.renderKey === auswahlKey); });
  reihe.forEach(function (m) {
    const x = P.px(m.ll[1]), y = P.py(m.ll[0]);
    if (x < -20 || x > KW + 20 || y < -20 || y > KH + 20) return;
    const sel = auswahlKey === m.renderKey;
    if (m.kat === 'sichtung') {
      const gs = s('g', { class: 'k-marker' + (m.guete === 'veraltet' ? ' alt' : ''), 'data-id': m.id, 'data-render-key': m.renderKey, tabindex: '0', role: 'button', 'aria-label': 'Sichtung ' + m.name + ', ' + (SCENARIO.guete[m.guete] || {}).label });
      gs.appendChild(s('title', null, 'Sichtung ' + m.id + ' (' + (SCENARIO.guete[m.guete] || {}).label + '): ' + m.name + ' · Lage nach ' + m.genau + ', Position ungefähr'));
      { const mProPx = 40075016.69 * Math.cos(m.ll[0] * DEG) / P.Wd, rpx = Math.max(m.genau === 'Ortschaft' || m.genau === 'Richtung' ? 14 : 9, Math.min(420, m.unM.m / mProPx));
        gs.appendChild(s('circle', { cx: x, cy: y, r: rpx.toFixed(1), class: 'k-unsicher' + (m.guete === 'unbestaetigt' || m.guete === 'widerspruechlich' ? ' stark' : ''), style: 'opacity:' + Math.max(0.4, 1 - Math.min(m.unM.alter.verhaeltnis, 2) * 0.3).toFixed(2) })); }
      gs.appendChild(s('polygon', { points: [x, y - 5.5, x + 5, y + 4, x - 5, y + 4].join(' '), class: 'k-m sichtung' }));
      { const t = m.id + (m.guete !== 'gesichert' ? ' · ' + SCENARIO.guete[m.guete].label : ''); if ((sel || zm >= 8) && platz(x + 9, y + 4, t, sel)) gs.appendChild(s('text', { x: x + 9, y: y + 4, class: 'k-text' }, t)); }
      if (sel) gs.appendChild(s('circle', { cx: x, cy: y, r: 12, class: 'k-sel' }));
      gs.appendChild(s('circle', { cx: x, cy: y, r: 12, class: 'k-treffer' }));
      gez[m.renderKey] = gs;
      return;
    }
    const g = s('g', { class: 'k-marker', 'data-id': m.id, 'data-render-key': m.renderKey, tabindex: '0', role: 'button', 'aria-label': m.id + ' ' + m.name + (m.entitaet ? ', Kurzinfo' : '') });
    g.appendChild(s('title', null, m.id + ' ' + m.name));
    if (m.id === ci && Z.ausgang !== false) { g.appendChild(s('circle', { cx: x, cy: y, r: 10, class: 'k-checkin' })); g.appendChild(s('circle', { cx: x, cy: y, r: 16, class: 'k-checkin aussen' })); }
    if (m.kat === 'zugriff' && m.r) g.appendChild(s('circle', { cx: x, cy: y, r: Math.max(9, m.r / (40075016.69 * Math.cos(m.ll[0] * DEG) / P.Wd)).toFixed(1), class: 'k-zp-ring' }));
    if (m.zusatz) g.appendChild(s('circle', { cx: x, cy: y, r: 9, class: 'k-zusatz' }));
    if (m.entitaet && zielpersonen.indexOf(m.id) >= 0) g.appendChild(s('circle', { cx: x, cy: y, r: 9.5, class: 'k-ziel' }));
    if (sel) g.appendChild(s('circle', { cx: x, cy: y, r: 13, class: 'k-sel' }));
    karteSymbol(m, x, y).forEach(function (e) { g.appendChild(e); });
    g.appendChild(s('circle', { cx: x, cy: y, r: 12, class: 'k-treffer' }));
    if (sel || zm >= 6.5 || m.kat === 'standort') { const t = zm >= 7.5 || sel ? kuerzen(m.name, 24) : m.id; if (platz(x + 10, y + 4, t, sel)) g.appendChild(s('text', { x: x + 10, y: y + 4, class: 'k-text' }, t)); }
    gez[m.renderKey] = g;
  });
  marker.forEach(function (m) { if (gez[m.renderKey]) kids.push(gez[m.renderKey]); });
  /* Messung */
  const messung=karteMessungSVG(karteMessungAktuell(renderModell?.marker)?.messung||null,P);if(messung)kids.push(messung);
  if (!messung && K.messPts && K.messPts.length) {
    const q = K.messPts.map(function (ll) { return [P.px(ll[1]), P.py(ll[0])]; });
    if (q.length === 2) {
      kids.push(s('line', { x1: q[0][0], y1: q[0][1], x2: q[1][0], y2: q[1][1], class: 'k-mess' }));
      const t = karteMessText(K.messPts[0], K.messPts[1]), tx = (q[0][0] + q[1][0]) / 2, ty = (q[0][1] + q[1][1]) / 2;
      kids.push(s('text', { x: tx, y: ty - 8, class: 'k-text k-mess-t', 'text-anchor': 'middle' }, t));
    }
    q.forEach(function (p) { kids.push(s('circle', { cx: p[0], cy: p[1], r: 4, class: 'k-mess-p' })); });
  }
  const entwurf=karteEntwurfSVG(karteEntwurfVorschau()||renderModell?.entwurf,P);if(entwurf)kids.push(entwurf);
  /* Maßstab, Quellenangabe, Rahmen */
  const kmProPx = 40075.017 * Math.cos(K.lat * DEG) / P.Wd, km = karteSchritt([0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000], 90, 1 / kmProPx), len = km / kmProPx;
  kids.push(s('line', { x1: 16, y1: KH - 18, x2: 16 + len, y2: KH - 18, class: 'k-mass' }), s('text', { x: 16, y: KH - 24, class: 'k-text' }, km < 1 ? Math.round(km * 1000) + ' m' : km + ' km'));
  kids.push(s('text', { x: KW - 12, y: KH - 10, class: 'k-text dim', 'text-anchor': 'end' },
    (kachelnOk ? (K.anbieter === 'osm' ? '© OpenStreetMap-Mitwirkende' : K.anbieter === 'carto' ? '© CARTO © OpenStreetMap-Mitwirkende' : (K.anbieter === 'luftbild' || K.anbieter === 'hybrid') ? 'Luftbild: Geoportal Berlin, TrueDOP 2024' + (KACHEL_VERMERK.length ? ' · ' + KACHEL_VERMERK.join(' · ') : '') + (K.cartoKey ? ' · © CARTO © OSM' : '') : 'Kacheln: eigener Anbieter') + ' · ' : 'Natural Earth · ') + 'Breite ' + K.lat.toFixed(4) + ', Länge ' + K.lon.toFixed(4) + ' · Zoom ' + K.zoom.toFixed(1)));
  const kw = KGRUPPE.wurzel;
  if (kw && kids.indexOf(kw) >= 0) {
    /* Kachelgruppe bleibt im Dokument; alles andere wird ausgetauscht */
    Array.prototype.slice.call(svg.childNodes).forEach(function (n) { if (n !== kw) svg.removeChild(n); });
    let davor = true;
    kids.forEach(function (n) {
      if (n === kw) { davor = false; if (kw.parentNode !== svg) svg.appendChild(kw); return; }
      if (davor && kw.parentNode === svg) svg.insertBefore(n, kw); else svg.appendChild(n);
    });
  } else svg.replaceChildren.apply(svg, kids);
  kartePopupPos();
  karteStatusAkt();
}

/* ---------- Lagezonen ---------- */
function zDef() { return null; }   /* Phase 5b9: kein Auftragsrahmen mehr; Missionszonen entstehen nicht */
/* Abstand bis zur nächsten Ereignismeldung einer eigenen Zone (Minuten, je nach Bewertung; unruhige Zonen melden häufiger) */
const ZONEN_INTERVALL = { ruhig: [90, 180], leicht: [35, 70], bedroht: [20, 40], akut: [10, 20] };
function zoneNaechste(zn) {
  if (zn.art === 'zugriff') return;   /* Zugriffspunkte haben keine Lageereignisse */
  const I = ZONEN_INTERVALL[zn.wertung] || ZONEN_INTERVALL.ruhig;
  zn.naechste = new Date(Date.now() + (I[0] + Math.random() * (I[1] - I[0])) * 60000).toISOString();
}
const ZUGRIFF_RADIEN = [20, 40, 60, 100, 150];
const PIN_ZWECKE = ['Treffpunkt', 'Beobachtungspunkt', 'Übergabe', 'Unterstand', 'Fluchtweg', 'Parkmöglichkeit', 'Sammelpunkt', 'Sonstiges'];
const PIN_UMGEBUNG = [['zufahrt', 'Zufahrten und Wege'], ['sicht', 'Sichtlinien'], ['flucht', 'Fluchtmöglichkeiten'], ['publikum', 'Publikumsverkehr'], ['kameras', 'Kameras, Beleuchtung'], ['nachbarn', 'Nachbarschaft, Gewerbe']];
function pinEntfernungM(a, b) {
  const R = 6371000, r = Math.PI / 180, dl = (b[0] - a[0]) * r, dn = (b[1] - a[1]) * r;
  const q = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dn / 2) * Math.sin(dn / 2);
  return 2 * R * Math.asin(Math.sqrt(q));
}
/* Bekannte Punkte im Umkreis (Standorte, Orte, Personen mit Position, eigene Pins) für das Lageblatt */
function pinNaehe(x, maxM) {
  const L = [];
  try { karteMarker().forEach(function (m) { if (m.id === x.id || !m.ll || m.kat === 'sichtung') return; const d = pinEntfernungM(x.ll, m.ll); if (d <= maxM) L.push({ id: m.id, name: m.name, d: d }); }); } catch (e) { /* ohne Umgebungsdaten */ }
  return L.sort(function (p, q) { return p.d - q.d; }).slice(0, 8);
}
/* Beschriftung der Textblätter (Archivexport deutsch; /intel im Terminal übergibt eine englische Fassung, Paket 2 E5). Eine Aufbereitung, zwei Sprachen. */
const KARTE_TEXT_DE = {
  position: 'Position', zweck: 'Zweck', zweckLeer: 'nicht festgelegt', umgebung: function (u) { return u[1]; }, notiz: 'Notiz', angelegt: 'Angelegt',
  zeitAngelegt: function (t) { return dtg(new Date(t)); }, radius: 'Radius', stand: 'Stand', zeitStand: function (t) { return fmtZ(t); }, pruefung: 'Bemerkung zur Prüfung',
  kopfSichtung: function (si, e) { return si.id + ' · Dossier ' + e.id + ' ' + e.name; }, zeit: 'Zeit', zeitSichtung: function (t) { return fmtZ(t); },
  ortMeldung: 'Ort laut Meldung', ungefaehr: function (g) { return 'ungefähr, aus ' + g; }, guete: 'Güte', gueteLabel: function (k, d) { return d.label; },
  aktualitaet: 'Aktualität', stufe: function (s) { return s; }, beobachtung: 'Beobachtung', entwurf: 'Entwurf', leer: '–'
};
function pinText(x, L) {
  L = L || KARTE_TEXT_DE;
  const z = [x.id + ' ' + x.name, L.position + ': ' + x.ll[0].toFixed(5) + ', ' + x.ll[1].toFixed(5), L.zweck + ': ' + (x.zwecke && x.zwecke.length ? x.zwecke.map(L.zweckWert || function (w) { return w; }).join(', ') : L.zweckLeer), ''];
  PIN_UMGEBUNG.forEach(function (u) { z.push(L.umgebung(u) + ': ' + ((x.umgebung && x.umgebung[u[0]]) || L.leer)); });
  z.push('', L.notiz + ': ' + (x.notiz || L.leer), '', L.angelegt + ': ' + L.zeitAngelegt(x.t));
  return z.join('\n');
}
/* Nur Profilobjekte exportieren, ohne abgeleitete Missions- oder Umgebungsdaten. */
/* K5: shape-derived display, no placeholder radius. */
function zoneMassText(w, flaeche, englisch=false) {
  const gross=w>=(flaeche?1e6:1000),x=w/(gross?(flaeche?1e6:1000):1);
  const wert=Number(x.toPrecision(3)).toString();
  return (englisch?wert:wert.replace('.',','))+' '+(gross?'km':'m')+(flaeche?'²':'');
}
function zoneFormText(z, englisch=false) {
  const n=KARTE_GEOMETRIE.normalisieren(z);
  if(!n.ok)return englisch?'Not renderable':'Nicht darstellbar';
  const g=n.geometrie;
  if(g.typ==='kreis')return 'Radius '+g.r+' m';
  return (g.typ==='rechteck'?(englisch?'Rectangle':'Rechteck'):'Polygon')+' · '+zoneMassText(KARTE_GEOMETRIE.masse(g).flaeche,true,englisch);
}
function zoneKoordinatenText(z) {
  const n=KARTE_GEOMETRIE.normalisieren(z);
  return (n.ok?n.ll.map(x=>x.toFixed(5)).join(', ')+' · ':'')+zoneFormText(z);
}
function zoneNichtDarstellbarHinweis() {
  const ids=(PROFIL.zonen||[]).filter(z=>z&&!zoneGesperrt(z)&&!KARTE_GEOMETRIE.normalisieren(z).ok).map(z=>z.id).filter(id=>typeof id==='string'&&/^ZO-\d{3,15}$/.test(id));
  return ids.length?h('p',{class:'note pad',id:'k-zone-ungueltig',role:'status'},'Nicht darstellbare Zonen (Originaldaten erhalten): '+ids.join(', ')):null;
}
function eigeneZoneText(x, L) {
  L = L || KARTE_TEXT_DE;
  const n=KARTE_GEOMETRIE.normalisieren(x),en=L.englisch===true;
  const meta=[L.notiz + ': ' + (x.notiz || L.leer), L.stand + ': ' + L.zeitStand(x.stand || x.t), L.pruefung + ': ' + (x.standBemerkung || L.leer)];
  const kopf=[x.id+' '+x.name];
  if(!n.ok)return kopf.concat(zoneFormText(x,en),meta).join('\n');
  const g=n.geometrie;
  if(g.typ==='kreis')return kopf.concat(L.position+': '+n.ll[0].toFixed(5)+', '+n.ll[1].toFixed(5),L.radius+': '+g.r+' m',meta).join('\n');
  const q=KARTE_GEOMETRIE.masse(g),punkte=g.typ==='rechteck'?g.ecken:g.punkte;
  return kopf.concat(
    (en?'Shape: ':'Form: ')+(g.typ==='rechteck'?(en?'Rectangle':'Rechteck'):'Polygon'),
    (en?'Reference point: ':'Referenzpunkt: ')+n.ll.map(v=>v.toFixed(7)).join(', '),
    (en?'Area: ':'Fläche: ')+zoneMassText(q.flaeche,true,en),
    (en?'Perimeter: ':'Umfang: ')+zoneMassText(q.umfang,false,en),
    (g.typ==='rechteck'?(en?'Corners (SW, NE):':'Ecken (SW, NO):'):(en?'Vertices:':'Eckpunkte:')),
    punkte.map((ll,i)=>(i+1)+'. '+ll.map(v=>v.toFixed(7)).join(', ')),meta).join('\n');
}
/* Bestätigte Sichtung als Textblatt: Sichtungsdaten und, falls vorhanden, die Daten des Entwurfs-Pins, aus dem sie entstand */
function sichtungText(e, si) {
  const L = arguments[2] || KARTE_TEXT_DE;   /* Beschriftung als optionales drittes Argument; die Stelligkeit bleibt 2 (phase5c2b-sichtungtext) */
  const k = sichtungKoord(si), pin = sichtungPin(si, e.id);
  /* Güte = gespeicherte Bewertung der Sichtung (Beschriftung aus SCENARIO.guete, ohne Angabe „unbewertet“); Aktualität = Einstufung nach Alter (frische) */
  const gueteKey = Object.prototype.hasOwnProperty.call(SCENARIO.guete, si.guete) ? si.guete : 'unbewertet', gueteDef = SCENARIO.guete[gueteKey],
    aktualitaet = isFinite(Date.parse(si.t)) ? L.stufe(frische('E', si.t).stufe) : L.leer;
  const z = [L.kopfSichtung(si, e), L.zeit + ': ' + L.zeitSichtung(si.t), L.ortMeldung + ': ' + (si.ort || L.leer),
    L.position + ': ' + (k ? k.ll[0].toFixed(5) + ', ' + k.ll[1].toFixed(5) + ' (' + L.ungefaehr(k.genau) + ')' : L.leer),
    L.guete + ': ' + L.gueteLabel(gueteKey, gueteDef), L.aktualitaet + ': ' + aktualitaet, L.beobachtung + ': ' + (si.text || L.leer)];
  if (pin) z.push('', L.entwurf + ': ' + pinText(pin, L));
  return z.join('\n');
}
/* Paket 4 M4 (§9.6, §9.7): Ziel "Exportspeicher /exports" ist bevorzugt; Archivordner (mit Brücke) und Browserdownload bleiben ausdrückliche
   Alternativen. zielVorgabe 'download' startet den Download ohne Dialog (bisheriges Verhalten ohne Brücke, für Aufrufe aus dem Code). */
let karteArchivGeneration=0;
function karteArchivWiderrufen(){karteArchivGeneration++;}
function karteArchivSitzungAktuell(generation=karteArchivGeneration){
  return APP_BEREIT&&generation===karteArchivGeneration&&!document.body.classList.contains('locked')&&!Zugang.beendet()&&!K5_FREMDSPERRE;
}
function karteArchivZoneMoment(z){
  return z?{id:z.id,ref:z,text:JSON.stringify(z),generation:karteArchivGeneration}:null;
}
function karteArchivZoneAktuell(moment){
  if(!moment||!karteArchivSitzungAktuell(moment.generation)||Store.sperrgrund)return false;
  const z=(PROFIL.zonen||[]).find(x=>x.id===moment.id);
  return !!z&&z===moment.ref&&!zoneGesperrt(z)&&JSON.stringify(z)===moment.text;
}
function kartenTxtExport(art, id, entId, zielVorgabe) {
  const objekt = function () {
    if (art === 'sichtung') {
      const d = STATE.dossiers.entitaeten[entId], si = d && (d.sichtungen || []).find(function (y) { return y.id === id; });
      return si ? Object.assign({}, si, { dossier: entId }) : null;
    }
    return ((art === 'pin' ? PROFIL.pins : PROFIL.zonen) || []).find(function (x) { return x.id === id; });
  };
  const muster = art === 'pin' ? /^PIN-[0-9]{3,15}$/ : art === 'sichtung' ? /^SI-[0-9]{3,15}$/ : /^ZO-[0-9]{3,15}$/;
  const pruefen = function () {
    if(art==='zone'&&!karteArchivSitzungAktuell()){meldung('TXT-Export abgebrochen. Sitzung nicht verfügbar.');return null;}
    const x = objekt();
    if (!x || !muster.test(x.id)) { meldung('TXT-Export nicht möglich. Kartenobjekt nicht vorhanden.'); return null; }
    if (x.dossier && (PROFIL.gesperrt || []).includes(x.dossier)) {
      meldung('TXT-Export blockiert. Das verknüpfte Dossier ist gesperrt.'); return null;
    }
    /* Phase 5b1: Die historische Ansprechpartnerfreigabe ist kein Exportrecht.
       Das zugeordnete Dossier muss existieren und darf nicht manuell gesperrt sein. */
    if (art === 'sichtung' && (!entitaet(x.dossier) || dossierGesperrt(entitaet(x.dossier)))) {
      meldung('TXT-Export blockiert. Das Dossier ist gesperrt.'); return null;
    }
    return x;
  };
  const x = pruefen();
  if (!x) return;
  const generation=karteArchivGeneration;
  const dateiname = (art === 'pin' ? 'lageblatt-' : art === 'sichtung' ? 'sichtung-' + entId + '-' : 'zone-') + id + '.txt';   /* Sichtungsnummern gelten je Dossier, der Dateiname trägt deshalb das Dossier */
  const textVon = function (y) { return (art === 'pin' ? pinText(y) : art === 'sichtung' ? sichtungText(entitaet(entId), y) : eigeneZoneText(y)) + '\n'; };
  const herunterladen = function (y) {
    const a = h('a', { download: dateiname }), u = URL.createObjectURL(new Blob([textVon(y)], { type: 'text/plain;charset=utf-8' }));
    a.href = u; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
    meldung('TXT-Download gestartet.');
  };
  if (zielVorgabe === 'download') { herunterladen(x); return; }
  const bruecke = !!terminalBrueckenAdresse();
  /* §9.6: Archiv (nur mit Brücke) und Download sind beide ausdrückliche Alternativen (Review 3 zu #140) */
  const ordner = h('select', { id: 'k-txt-ordner' }, h('option', { value: 'exporte' }, 'Exportspeicher /exports'),
    bruecke ? [h('option', { value: 'dokumente' }, 'Archiv dokumente'), h('option', { value: 'ops' }, 'Archiv ops')] : null, h('option', { value: 'download' }, 'Download'));
  const bereinigen = kartenExportVerwaistKnopf('k-export-verwaist');
  bestaetigen('Als TXT exportieren', [h('p', { class: 'note' }, dateiname),
    h('div', { class: 'row' }, h('label', { for: 'k-txt-ordner' }, 'Ziel'), ordner),
    h('p', { class: 'note' }, 'Der Exportspeicher wird nicht gesichert (nicht in Profilexport, Fallpaket und home-backup) und bleibt im Browserprofil dieses Rechners.'),
    bereinigen],
    'TXT speichern', async function () {
      if (art === 'sichtung') {const r=await dispatch({type:'SICHTUNG_KENNUNG',id:entId,sid:id});if(PROFIL.v===3&&!r?.ok){meldung('Sichtungskennung nicht bestätigt; Export abgebrochen.');return;}}          /* Altbestand: Kennung einmalig vergeben; ein vorhandener Vermerk ohne Kennung kann nie passen */
      if(art==='zone'&&(!karteArchivSitzungAktuell(generation)||Store.sperrgrund)){meldung('TXT-Export abgebrochen. Sitzung oder Speicherstand geändert.');return;}
      const aktuell = pruefen();
      if (!aktuell) return;
      if (ordner.value === 'download') { herunterladen(aktuell); return; }
      if (ordner.value === 'exporte') { await kartenExportSpeichern(art, id, entId, textVon(aktuell)); return; }
      const si = art === 'sichtung' ? aktuell : null, schluessel = art === 'sichtung' ? 'sichtung:' + (si.uid || '') + ':' + ordner.value : art + ':' + id + ':' + ordner.value, gemerkt = si && !si.uid ? null : (PROFIL.exporte || {})[schluessel];   /* Sichtung: Ersetzen nur über die dauerhafte Kennung; ohne Kennung stets neue Version */
      const moment=art==='zone'?karteArchivZoneMoment(aktuell):null;
      const antwort = await terminalBruecke('export-txt', null, false, { art: art, id: art === 'sichtung' ? entId + '-' + id : id, ordner: ordner.value, text: textVon(aktuell), last: gemerkt && gemerkt.name && gemerkt.sha ? { name: gemerkt.name, sha: gemerkt.sha } : null });
      if(moment&&!karteArchivZoneAktuell(moment)){
        meldung(antwort.error?'Archivexport nicht bestätigt. Sitzung oder Objekt geändert.':'Archivexport abgeschlossen, aber nicht bereitgestellt. Sitzung oder Objekt geändert.');return;
      }
      if (antwort.error) { meldung('TXT-Export nicht gespeichert. ' + antwort.error); return; }
      if (antwort.sha256 && antwort.mode !== 'unveraendert' && (!si || si.uid)) {const r=await dispatch({type:'EXPORT_VERMERKT',schluessel,name:antwort.name,sha:antwort.sha256});if(PROFIL.v===3&&!r?.ok){meldung('Archivdatei gespeichert, Exportvermerk nicht bestätigt.');return;}}
      const ziel = '/' + TERMINAL_DB + '/' + antwort.folder + '/' + antwort.name;
      meldung(antwort.mode === 'ersetzt' ? 'TXT ersetzt · ' + ziel : antwort.mode === 'unveraendert' ? 'TXT unverändert, keine neue Datei · ' + ziel
        : antwort.mode === 'version' ? 'Vorhandene Datei wurde nicht ersetzt, da sie verändert wurde. Neue Version gespeichert · ' + ziel : 'TXT gespeichert · ' + ziel);
    });
}
/* D1: verwaiste Exporte (Objekt gelöscht oder Identität gewechselt, nicht gesperrt) gesammelt entfernen; Meldung nur mit der Anzahl. Derselbe
   Knopf steht im Exportdialog und dauerhaft in der Kartenleiste (Review 3 zu #140), sichtbar nur bei vorhandenen verwaisten Exporten. */
function kartenExportVerwaistKnopf(kennung) {
  const knopf = h('button', { type: 'button', class: 'link', id: kennung, hidden: true });
  EXPORTE.verwaiste().then(function (r) {
    if (r.fehler || !r.anzahl || !knopf.isConnected) return;
    knopf.textContent = 'Verwaiste Exporte entfernen (' + r.anzahl + ')'; knopf.hidden = false;
    knopf.onclick = async function () {
      if (!knopf.dataset.bestaetigt) { knopf.dataset.bestaetigt = '1'; knopf.textContent = 'Verwaiste Exporte wirklich entfernen?'; return; }
      knopf.hidden = true;
      const e = await EXPORTE.bereinigen();
      if (e.fehler) { meldung('Verwaiste Exporte nicht entfernt. Exportspeicher nicht verfügbar.'); return; }
      const proto = exportProtokoll('Verwaiste Exporte entfernt', String(e.geloescht));
      meldung('Verwaiste Exporte entfernt: ' + e.geloescht + '.' + (proto ? '' : ' Protokolleintrag nicht gespeichert.'));
    };
  });
  return knopf;
}
const KARTEN_EXPORT_FEHLER = { grenze: 'Speichergrenze erreicht.', gross: 'Export zu groß (maximal 64 KiB).', speicher: 'Browserspeicher voll.', herkunft: 'Herkunft des Objekts nicht eindeutig oder während des Speicherns geändert.',
  eio: 'Exportspeicher nicht verfügbar.', kollision: 'Name bereits vergeben; bitte erneut exportieren.', leer: 'Kein Inhalt.' };
/* Momentaufnahme im Exportspeicher (§9.6): Erfolg erst nach dem Abschluss der Transaktion; das Protokoll wird getrennt gemeldet */
async function kartenExportSpeichern(art, id, entId, text) {
  const moment=art==='zone'?karteArchivZoneMoment((PROFIL.zonen||[]).find(z=>z.id===id)):null;
  if(art==='zone'&&!karteArchivZoneAktuell(moment)){meldung('Export nicht gespeichert. Sitzung oder Objekt geändert.');return {fehler:'herkunft'};}
  let r = await EXPORTE.anlegen(art, id, art === 'sichtung' ? entId : null, text);
  // A committed export remains a bound snapshot; never publish its path
  // if the receipt crossed a session/data/authorization boundary.
  if(art==='zone'&&!r.fehler&&!karteArchivZoneAktuell(moment))r={fehler:'nachher',modus:r.modus};
  /* gespeichert, aber das Objekt wurde währenddessen geändert oder gesperrt: kein Pfad, keine Behauptung eines Rückbaus */
  if (r.fehler === 'nachher') { meldung('Export nicht bereitgestellt. Das Objekt wurde während des Speicherns geändert oder gesperrt.'); return r; }
  if (r.fehler) { meldung('Export nicht gespeichert. ' + (KARTEN_EXPORT_FEHLER[r.fehler] || 'Exportspeicher nicht verfügbar.')); return r; }
  const proto = r.modus === 'neu' ? exportProtokoll('Export gespeichert', (art === 'sichtung' ? entId + ', ' : '') + id) : true;
  meldung((r.modus === 'unveraendert' ? 'Export unverändert, keine neue Datei · ' : 'Export gespeichert · ') + r.rec.pfad + (proto ? '' : ' Protokolleintrag nicht gespeichert.'));
  document.querySelectorAll('[data-export-objekt="' + art + ':' + id + '"]').forEach(function (b) { kartenExportZaehlen(b, art, id, entId); });
  return r;
}
/* Knopf "Exporte löschen (n)" an einem zugänglichen Kartenobjekt (§9.7); gezählt werden nur zugängliche Exporte dieses Objekts */
function kartenExportZaehlen(knopf, art, id, entId) {
  EXPORTE.vonObjekt(art, id, art === 'sichtung' ? entId : null).then(function (r) {
    const n = r.fehler ? 0 : r.exporte.length;
    knopf.hidden = !n; knopf.textContent = 'Exporte löschen (' + n + ')';
  });
}
function kartenExportLoeschenKnopf(art, id, entId, kennung) {
  const knopf = h('button', { type: 'button', class: 'link', id: kennung, hidden: true, 'data-export-objekt': art + ':' + id, onclick: function () {
    EXPORTE.vonObjekt(art, id, art === 'sichtung' ? entId : null).then(function (r) {
      if (r.fehler || !r.exporte.length) { kartenExportZaehlen(knopf, art, id, entId); return; }
      bestaetigen('Exporte löschen', [h('p', null, 'Zugängliche Exporte dieses Objekts im Exportspeicher: ' + r.exporte.length + '. Sie werden gelöscht; Dateien im Archiv und Downloads bleiben.')],
        'Löschen', async function () {
          const e = await EXPORTE.loeschen(r.exporte.map(function (x) { return x.id; }));
          if (e.fehler) { meldung('Exporte nicht gelöscht. ' + (KARTEN_EXPORT_FEHLER[e.fehler] || 'Exportspeicher nicht verfügbar.')); return; }
          const proto = exportProtokoll('Exporte gelöscht', (art === 'sichtung' ? entId + ', ' : '') + id + ', ' + e.geloescht);
          meldung('Exporte gelöscht: ' + e.geloescht + '.' + (proto ? '' : ' Protokolleintrag nicht gespeichert.'));
          kartenExportZaehlen(knopf, art, id, entId);
        });
    });
  } });
  kartenExportZaehlen(knopf, art, id, entId);
  return knopf;
}
function pinFormular(x, ab, mitDossier) {
  return h('div', { class: 'pin-form' }, h('label', { for: 'pin-name' }, 'Name'), h('input', { type: 'text', id: 'pin-name', maxlength: '60', value: x.name, onchange: function (ev) { ab({ name: ev.target.value }); } }),
      h('span', { class: 'pin-kopf' }, 'Zweck (mehrere möglich)'),
      h('div', { class: 'pin-zwecke' }, PIN_ZWECKE.map(function (z) {
        const hat = (x.zwecke || []).indexOf(z) >= 0;
        return h('label', { class: 'pin-chip' + (hat ? ' an' : '') }, h('input', { type: 'checkbox', 'data-pin-zweck': z, checked: hat, onchange: function () { ab({ zwecke: PIN_ZWECKE.filter(function (y) { return y === z ? !hat : (x.zwecke || []).indexOf(y) >= 0; }) }); } }), h('span', null, z));
      })),
      PIN_UMGEBUNG.map(function (u) { return [h('label', { for: 'pin-u-' + u[0] }, u[1]), h('input', { type: 'text', id: 'pin-u-' + u[0], maxlength: '300', value: (x.umgebung && x.umgebung[u[0]]) || '', onchange: function (ev) { const o = {}; o[u[0]] = ev.target.value; ab({ umgebung: o }); } })]; }),
      mitDossier ? [h('label', { for: 'pin-dossier' }, 'Dossier'), h('select', { id: 'pin-dossier', 'aria-label': 'Dossier zum Pin', onchange: function (ev) { ab({ dossier: ev.target.value || null }); karteNeuZeichnen(); } },
        [h('option', { value: '' }, 'keines')].concat(dossierOptionen(x.dossier)))] : null,
      h('label', { for: 'pin-notiz' }, 'Notiz'), h('textarea', { id: 'pin-notiz', rows: '3', maxlength: '1500', onchange: function (ev) { ab({ notiz: ev.target.value }); } }, x.notiz || ''));
}
function pinPopup(x, fertig) {
  const K = VIEW.karte, ab = function (patch) { dispatch(Object.assign({ type: 'PIN_GEAENDERT', id: x.id }, patch)); karteNeuZeichnen(); };
  const n = pinNaehe(x, 1000);
  fertig(x.name, [   /* die interne Kennung PIN-nnn bleibt verborgen; sie dient nur den Verweisen */
    h('p', { class: 'k-pop-sub' }, x.ll[0].toFixed(5) + ', ' + x.ll[1].toFixed(5)),
    pinFormular(x, ab, true),
    h('p', { class: 'k-pop-meta' }, n.length ? 'In der Nähe: ' + n.map(function (q) { return q.id + ' ' + kuerzen(q.name, 24) + ' (' + Math.round(q.d) + ' m)'; }).join('; ') : 'Keine bekannten Punkte im Umkreis von 1 km.'),
    h('div', { class: 'k-pop-akt' },
      h('button', { type: 'button', class: 'link', id: 'pin-zentrum', onclick: function () { karteFlug(x.ll[0], x.ll[1], Math.max(K.zoom, 16.5), karteAuswahlAnzeige, x.id); } }, 'Zentrieren'),
      h('button', { type: 'button', class: 'link', id: 'pin-export', title: 'Lageblatt als Textdatei speichern', onclick: function () { kartenTxtExport('pin', x.id); } }, 'Als TXT exportieren'), kartenExportLoeschenKnopf('pin', x.id, null, 'pin-export-loeschen'),
      h('button', { type: 'button', class: 'link', id: 'pin-terminal', title: 'Im Terminal in /intel öffnen', onclick: function () { if (typeof terminalImTerminal === 'function') terminalImTerminal('pin', x.id); } }, 'Im Terminal'),
      VIEW.draft['pin-weg'] === x.id ? h('button', { type: 'button', id: 'pin-weg-ja', onclick: function () {
        // A detached confirmation must not delete a newly inaccessible or no
        // longer selected object. Dispatch remains the only deletion path.
        const aktuell=(PROFIL.pins||[]).find(p=>p.id===x.id);
        if(STATE.ui.modul!=='karte'||VIEW.draft['pin-weg']!==x.id||K.auswahl!==x.id||!aktuell||pinGesperrt(aktuell))return;
        delete VIEW.draft['pin-weg']; K.auswahl = null;
        dispatch({ type: 'PIN_ENTFERNT', id: x.id }, {karteLoeschung:true});
      } }, 'Wirklich entfernen')
        : h('button', { type: 'button', class: 'link', id: 'pin-weg', onclick: function () { VIEW.draft['pin-weg'] = x.id; karteAuswahlAnzeige(); } }, 'Entfernen'))]);
}
function naechsterRadius(liste, w) { return liste.reduce(function (b, r) { return Math.abs(r - w) < Math.abs(b - w) ? r : b; }, liste[0]); }
function zonenEigene(def) { const ms = def ? MS(def.id) : null; if (!ms) return []; if (!ms.zonen) ms.zonen = []; return ms.zonen; }
/* wirksame Stufe einer Standortzone: eigene, freigegebene Einstufung vor der berechneten */
function zoneStufe(zn, lg) { return zn.auto && zn.urteil && zn.urteil.stufe != null && zn.urteil.status === 'frei' ? zn.urteil.stufe : lg.stufe; }
function zielpersonenListe() {
  const def = zDef(), ms = def ? MS(def.id) : null;
  if (!ms) return [];
  if (!ms.zielpersonen) ms.zielpersonen = (def.zielpersonen || []).slice();
  return ms.zielpersonen;
}
function karteZonen() {
  const out = [];
  /* Phase 5b9: Missionszonen (ZA-/ZN-) entstanden nur mit Auftragsrahmen (zDef), der seit 5b7 nie besteht. */
  /* Eigene Zonen des Profils (ZO-nnn): unabhängig vom Auftrag, ohne Bewertung, Zeitgeber und Meldungen */
  (PROFIL.zonen || []).forEach(function (zn) {
    if (!zn || zoneGesperrt(zn)) return;
    const geo = KARTE_GEOMETRIE.normalisieren(zn);
    if (!geo.ok) return; // No fabricated geometry. The original profile record is untouched.
    const z = Object.assign({}, zn, { ll: geo.ll, auto: false, profil: true, art: 'ort' });
    if (geo.geometrie.typ !== 'kreis') z.geometrie = geo.geometrie; // Detached nested coordinates.
    out.push(z);
  });
  return out;
}
function karteZoneFinden(id) { return id ? (karteZonen().find(function (x) { return x.id === id; }) || null) : null; }
function zonePositionen(e) {
  const out = [], ll = karteKoord(e.id);
  if (ll) out.push(ll);
  const d = STATE.dossiers.entitaeten[e.id];
  ((d && d.sichtungen) || []).forEach(function (si) {
    if (frische('E', si.t).stufe === 'veraltet') return;
    const k = sichtungKoord(si);
    if (k) out.push(k.ll);
  });
  return out;
}
/* Lage einer Zone: höchste Bewertung der Dossiers im Bereich, offene Zeitfenster, Sichtungen der letzten 24 Stunden, Zielpersonen */
function zoneLage(zn) {
  const geo=zn.profil?KARTE_GEOMETRIE.normalisieren(zn):null;
  const nahe=ll=>{
    if(!geo)return karteDistanz(ll,zn.ll)*1000<=zn.r+100;
    if(!geo.ok)return false;
    const d=KARTE_GEOMETRIE.abstand(geo.geometrie,ll);
    return d!==null&&d<=100;
  };
  const ents = pool().filter(function (e) {
    if (wissen(e) === 'unbekannt') return false;
    if (zn.abwesend && zn.abwesend[e.id] && Date.now() - Date.parse(zn.abwesend[e.id]) < 43200000) return false;
    const d = STATE.dossiers.entitaeten[e.id];
    if (!zn.auto && d && (d.sichtungen || []).some(function (si) { return si.zone === zn.id && frische('E', si.t).stufe !== 'veraltet'; })) return true;
    return zonePositionen(e).some(function (ll) { return nahe(ll); });
  });
  const ortId = zn.auto ? (/\bL-\d{4}\b/.exec(zn.name) || [null])[0] : null;
  if (ortId && !ents.some(function (e) { return e.id === ortId; })) { const oe = entitaet(ortId); if (oe && wissen(oe) !== 'unbekannt') ents.push(oe); }
  let top = null;
  ents.forEach(function (e) { const b = bedrohung(e); if (!top || b.stufe > top.stufe) top = { stufe: b.stufe, e: e }; });
  const orte = ents.filter(function (e) { return e.typ === 'Ort'; }).map(function (e) { return e.id; }).concat(zn.auto ? [zn.standort] : []);
  const def = zDef(), fenster = karteFenster(PROFIL.karteBlanko ? null : def).filter(function (w) { return w.ort && orte.indexOf(w.ort) >= 0 && w.zustand !== 'abgelaufen'; });
  const si = karteMarker().filter(function (m) { return m.kat === 'sichtung' && nahe(m.ll); });
  const zp = zielpersonenListe();
  const sts = def ? def.standorte.filter(function (st) { const ll = karteKoord(st.id); return ll && nahe(ll); }).map(function (st) { return st.id; }) : [];
  return { standorte: sts, ents: ents, personen: ents.filter(function (e) { return e.typ !== 'Ort'; }), stufe: top ? top.stufe : null, quelle: top ? top.e : null, fenster: fenster, sichtungen: si.length,
           ziel: ents.filter(function (e) { return zp.indexOf(e.id) >= 0; }), asset: ents.some(function (e) { return karteAssetId(e); }) };
}
function zoneKlasse(zn, lg) {
  if (!zn.auto) return zn.wertung === 'akut' ? 'akut' : zn.wertung === 'bedroht' ? 'bedroht' : zn.wertung === 'leicht' ? 'leicht' : 'ruhig';
  const st = zoneStufe(zn, lg);
  return st == null || st <= 2 ? 'ruhig' : st === 3 ? 'leicht' : 'akut';
}
/* Frische einer selbst gesetzten Einstufung: akute Lagen veralten am schnellsten (24 h), leichte nach 72 h, ruhige nach 7 Tagen */
function zoneFrische(zn) {
  if (zn.auto) { const u = zn.urteil; if (!u || u.status !== 'frei' || u.stufe == null || !u.t) return null; return frische(u.stufe >= 4 ? 'E' : u.stufe === 3 ? 'D' : 'B', u.t); }
  const t = zn.stand || zn.t;
  return t ? frische(zn.wertung === 'akut' ? 'E' : zn.wertung === 'bedroht' || zn.wertung === 'leicht' ? 'D' : 'B', t) : null;
}
function zoneKurz(zn, lg) {
  if (zn.art === 'zugriff') return zn.id + ' · Zugriff' + (zn.typen && zn.typen.length ? ': ' + zn.typen.join(', ') : '');
  const fr = zoneFrische(zn), alt = fr && fr.stufe === 'veraltet' ? ' · veraltet' : '';
  if (!zn.auto) return zn.id + ' · ' + SCENARIO.zonen.wertungen[zn.wertung] + alt;
  const st = zoneStufe(zn, lg);
  return zn.standort + ' · ' + (st == null ? 'ohne Bewertung' : 'Stufe ' + st) + (zn.urteil && zn.urteil.status === 'frei' ? ' (eigen)' : '') + alt;
}
/* ---------- Sonne, Licht und Wetter ----------
   Sonnenstand und Zeiten werden offline berechnet (NOAA-Näherung, Genauigkeit etwa eine Minute; Brechung der Atmosphäre ist über -0,833 Grad
   berücksichtigt). Das Wetter ist dauerhaft aktiv (Open-Meteo, CC BY 4.0, nicht-kommerzielle Nutzung): je Kartenmitte (auf 0,1 Grad
   gerundet) höchstens eine Abfrage in 15 Minuten, nie öfter als alle 8 Sekunden. */
function sonneHoehe(lat, lon, t) {
  const n = t / 86400000 + 2440587.5 - 2451545.0, rad = Math.PI / 180;
  const L = (280.460 + 0.9856474 * n) % 360, g = ((357.528 + 0.9856003 * n) % 360) * rad;
  const lam = (L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * rad, eps = (23.439 - 0.0000004 * n) * rad;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)), dek = Math.asin(Math.sin(eps) * Math.sin(lam));
  const gmst = (18.697374558 + 24.06570982441908 * n) % 24, ha = ((gmst * 15 + lon) * rad) - ra;
  const phi = lat * rad;
  return Math.asin(Math.sin(phi) * Math.sin(dek) + Math.cos(phi) * Math.cos(dek) * Math.cos(ha)) / rad;
}
/* Aufgang, Untergang und bürgerliche Dämmerung für den Tag um t (Sonnenkulmination in der Nähe); null bei Polartag oder Polarnacht */
function sonneTag(lat, lon, t) {
  const rad = Math.PI / 180, jd = t / 86400000 + 2440587.5;
  const n = Math.round(jd - 2451545.0 + 0.0008 + lon / 360), Js = n - lon / 360;   /* Tageszähler und mittlere Kulmination (Länge Ost positiv) */
  const M = ((357.5291 + 0.98560028 * Js) % 360) * rad;
  const C = 1.9148 * Math.sin(M) + 0.0200 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M);
  const lam = ((M / rad + C + 180 + 102.9372) % 360) * rad;
  const Jt = 2451545.0 + Js + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * lam);
  const sd = Math.sin(lam) * Math.sin(23.4397 * rad), cd = Math.cos(Math.asin(sd)), phi = lat * rad;
  const zeit = function (h0) {
    const c = (Math.sin(h0 * rad) - Math.sin(phi) * sd) / (Math.cos(phi) * cd);
    if (c < -1 || c > 1) return null;
    const w = Math.acos(c) / rad / 360;
    return { auf: (Jt - w - 2440587.5) * 86400000, unter: (Jt + w - 2440587.5) * 86400000 };
  };
  return { sonne: zeit(-0.833), buerger: zeit(-6) };
}
function lichtPhase(el) { return el > -0.833 ? 'Tag' : el > -6 ? 'bürgerliche Dämmerung' : el > -12 ? 'nautische Dämmerung' : 'Nacht'; }
function lichtText(lat, lon, t) {
  const el = sonneHoehe(lat, lon, t), d = sonneTag(lat, lon, t), hm = function (ms) { return fmtZ(new Date(ms).toISOString()).slice(11, 16) + 'Z'; };
  const zeiten = d.sonne ? 'Aufgang ' + hm(d.sonne.auf) + ' · Untergang ' + hm(d.sonne.unter) : (el > 0 ? 'Polartag' : 'Polarnacht');
  return lichtPhase(el) + ' · ' + zeiten;
}
const WMO_TEXT = { 0: 'klar', 1: 'überwiegend klar', 2: 'teils bewölkt', 3: 'bedeckt', 45: 'Nebel', 48: 'Reifnebel', 51: 'leichter Nieselregen', 53: 'Nieselregen', 55: 'starker Nieselregen', 56: 'gefrierender Nieselregen', 57: 'gefrierender Nieselregen',
  61: 'leichter Regen', 63: 'Regen', 65: 'starker Regen', 66: 'gefrierender Regen', 67: 'gefrierender Regen', 71: 'leichter Schneefall', 73: 'Schneefall', 75: 'starker Schneefall', 77: 'Schneegriesel',
  80: 'leichte Regenschauer', 81: 'Regenschauer', 82: 'heftige Regenschauer', 85: 'Schneeschauer', 86: 'heftige Schneeschauer', 95: 'Gewitter', 96: 'Gewitter mit Hagel', 99: 'schweres Gewitter mit Hagel' };
const WETTER = { cache: Object.create(null), laufend: null, zuletzt: -Infinity, retry: null };
const WETTER_TIMEOUT=10000, WETTER_PAUSE=8000, WETTER_TTL=15*60000;
function windRichtung(grad) { return ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'][Math.round(((grad % 360) + 360) % 360 / 45) % 8]; }
/* Weather is on by default for an authorized online map. The local-only
   basemap choice, an ungranted permission and technical fallback remain
   network-free. No separate weather permission or persisted setting. */
function karteWetterOnline() {
  const K=VIEW.karte;
  if(karteRueckfallOffline())return false;
  if(karteV2RechercheAktiv())return karteOnlineFreigegeben();
  return !!K.ebenen&&K.ebenen.kacheln!==false;
}
// The existing permission contract is unchanged. The asynchronous
// operation additionally belongs to a visible authenticated map session.
function wetterErlaubt(){
  return VIEW.karte.wetter&&karteWetterOnline()&&STATE?.ui?.modul==='karte'&&
    !document.body.classList.contains('locked')&&!Zugang.beendet();
}
function wetterWiderrufen(cacheLoeschen=true){
  const job=WETTER.laufend;WETTER.laufend=null;
  if(job){clearTimeout(job.timer);job.controller.abort();}
  if(WETTER.retry!==null){clearTimeout(WETTER.retry);WETTER.retry=null;}
  if(cacheLoeschen)WETTER.cache=Object.create(null);
}
function wetterAntwort(j){
  const c=j?.current;
  if(!c||typeof c!=='object'||Array.isArray(c))return null;
  const zahl=(x,min=-Infinity,max=Infinity)=>Number.isFinite(x)&&x>=min&&x<=max;
  if(!zahl(c.temperature_2m,-100,70)||!zahl(c.precipitation,0)||
    !Number.isInteger(c.weather_code)||!Object.hasOwn(WMO_TEXT,c.weather_code)||
    !zahl(c.wind_speed_10m,0)||!zahl(c.wind_direction_10m,0,360))return null;
  for(const [name,max] of [['cloud_cover',100],['wind_gusts_10m',Infinity],['visibility',Infinity]])
    if(c[name]!=null&&!zahl(c[name],0,max))return null;
  if(typeof c.time!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?Z?$/.test(c.time))return null;
  const time=c.time.replace(/Z$/,''),iso=time+(time.length===16?':00':'')+'.000Z',ms=Date.parse(iso);
  if(!Number.isFinite(ms)||new Date(ms).toISOString()!==iso)return null;
  return {temperature_2m:c.temperature_2m,precipitation:c.precipitation,weather_code:c.weather_code,
    wind_speed_10m:c.wind_speed_10m,wind_direction_10m:c.wind_direction_10m,cloud_cover:c.cloud_cover??null,
    wind_gusts_10m:c.wind_gusts_10m??null,visibility:c.visibility??null,time};
}
function wetterStand(lat, lon) {
  if(!VIEW.karte.wetter||typeof fetch!=='function'){wetterWiderrufen();return null;}
  if(!wetterErlaubt()){wetterWiderrufen();return {offline:true};}
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)return {fehler:true};
  if(typeof AbortController!=='function')return {fehler:true};
  const key=lat.toFixed(1)+','+lon.toFixed(1),jetzt=Date.now(),c=WETTER.cache[key];
  if(c&&jetzt-c.t<WETTER_TTL)return c;
  if(!WETTER.laufend&&jetzt-WETTER.zuletzt>=WETTER_PAUSE){
    if(WETTER.retry!==null){clearTimeout(WETTER.retry);WETTER.retry=null;}
    const job={controller:new AbortController(),frist:jetzt+WETTER_TIMEOUT,timer:null};
    WETTER.laufend=job;WETTER.zuletzt=jetzt;
    // One idempotent completion covers timeout, headers, body and errors.
    // Invalidation precedes abort; an ignored abort cannot publish later.
    const fertig=(data,abbruch=false)=>{
      if(WETTER.laufend!==job)return;
      if(!wetterErlaubt()){wetterWiderrufen();return;}
      WETTER.laufend=null;clearTimeout(job.timer);
      if(abbruch||Date.now()>=job.frist){data=null;job.controller.abort();}
      WETTER.cache[key]=data?{t:Date.now(),c:data}:{t:Date.now(),fehler:true};
      karteStatusAkt();
    };
    job.timer=setTimeout(()=>fertig(null,true),WETTER_TIMEOUT);
    const gate=()=>WETTER.laufend===job&&wetterErlaubt()&&Date.now()<job.frist;
    Promise.resolve().then(()=>{
      if(!gate())return null;
      return fetch('https://api.open-meteo.com/v1/forecast?latitude='+(+lat.toFixed(1))+'&longitude='+(+lon.toFixed(1))+'&current=temperature_2m,precipitation,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,visibility&wind_speed_unit=kmh&timezone=UTC',
        {signal:job.controller.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
    }).then(r=>{
      if(!gate())return null;
      if(!r?.ok)throw Error('http');
      return r.json();
    }).then(j=>fertig(wetterAntwort(j))).catch(()=>fertig(null));
  }else if(!WETTER.laufend&&WETTER.retry===null){
    WETTER.retry=setTimeout(()=>{
      WETTER.retry=null;if(wetterErlaubt())karteStatusAkt();else wetterWiderrufen();
    },Math.max(1,WETTER_PAUSE-(jetzt-WETTER.zuletzt)));
  }
  // An expired observation is not presented as current during refresh.
  return {laden:true};
}
function wetterText(w) {
  if (!w) return '–';
  if (w.offline) return 'Offline, keine Abfrage';
  if (w.laden) return 'wird abgerufen …';
  if (w.fehler || !w.c) return 'nicht erreichbar';
  const c = w.c, sicht = c.visibility != null ? (c.visibility >= 10000 ? ' · Sicht ' + Math.round(c.visibility / 1000) + ' km' : ' · Sicht ' + (c.visibility / 1000).toFixed(1).replace('.', ',') + ' km') : '';
  return Math.round(c.temperature_2m) + ' °C, ' + (WMO_TEXT[c.weather_code] || 'Wettercode ' + c.weather_code) + ' · Wind ' + Math.round(c.wind_speed_10m) + ' km/h ' + windRichtung(c.wind_direction_10m)
    + (c.wind_gusts_10m > c.wind_speed_10m + 15 ? ', Böen ' + Math.round(c.wind_gusts_10m) : '') + (c.precipitation > 0 ? ' · Niederschlag ' + String(c.precipitation).replace('.', ',') + ' mm' : '') + sicht + ' · ' + String(c.time || '').slice(11, 16) + 'Z';
}
/* Objektkontext der Lage-Box: Kennung des Objekts, auf das gezielt gesprungen wurde (Zone, Pin, Sichtung, Dossierort, Ausgangsort). */
/* K3b: ein eindeutiger Treffer aus dem gefilterten Kartenmodell, kein
   Rückfall auf eine andere Objektart oder eine gleichnamige Sichtung. */
function kartePanelObjekt(id, key, modell) {
  if (!id) return null;
  const m = modell || karteRenderModell();
  const treffer = m.marker.map(objekt => ({art:'marker',objekt}))
    .concat(m.zonen.map(objekt => ({art:'zone',objekt})),m.kanten.map(objekt => ({art:'verbindung',objekt})))
    .filter(x => x.objekt.id === id && (!key || x.objekt.renderKey === key));
  return treffer.length === 1 ? treffer[0] : null;
}
function karteGemeinsamePaneele() { return !!$('k-v2-paneele'); }
function karteBezugModell(id,key,modell) {
  const x = kartePanelObjekt(id,key,modell);
  if (!x || !x.objekt.ll) return null;
  const o = x.objekt;
  const typ = x.art === 'zone' ? (o.art === 'zugriff' ? 'Zugriffspunkt' : 'Zone') :
    o.kat === 'pin' ? 'Pin' : o.kat === 'ausgang' ? 'Ausgangsort' :
    o.kat === 'sichtung' ? 'Sichtung' : o.entitaet ? 'Dossier ' + o.typ : 'Standort';
  return {id:o.id,typ,name:o.name||o.id,ll:o.ll,stand:x.art==='zone'&&o.profil?(o.stand||o.t):null,
    filter:o.kat==='pin'||(x.art==='zone'&&!!o.profil)};
}
function karteBezugVon(id, key) {
  if (karteGemeinsamePaneele()) return karteBezugModell(id,key);
  if (!id) return null;
  const zn = typeof karteZoneFinden === 'function' ? karteZoneFinden(id) : null;
  if (zn) return { id: id, typ: zn.art === 'zugriff' ? 'Zugriffspunkt' : 'Zone', name: zn.profil ? zn.name : (zn.name || zn.id), ll: zn.ll, stand: zn.profil ? (zn.stand || zn.t) : null, filter: !!zn.profil };
  const pn = (PROFIL.pins || []).find(function (x) { return x.id === id; });
  if (pn) return pn.ll && !pinGesperrt(pn) ? { id: id, typ: 'Pin', name: pn.name, ll: pn.ll, stand: null, filter: true } : null;
  const ao = (PROFIL.ausgang || []).find(function (x) { return x.id === id; });
  if (ao && ao.ll) return { id: id, typ: 'Ausgangsort', name: ao.name, ll: ao.ll, stand: null, filter: false };
  const m = karteMarkerFinden(id, key);
  if (m && m.ll) return { id: id, typ: m.kat === 'sichtung' ? 'Sichtung' : 'Standort', name: m.name || id, ll: m.ll, stand: null, filter: false };
  const e = entitaet(id), ll = e && !dossierGesperrt(e) ? karteKoord(id) : null;
  if (ll) return { id: id, typ: 'Dossier ' + e.typ, name: e.name, ll: ll, stand: null, filter: false };
  return null;
}
function karteBezugSetzen(id) {
  const K = VIEW.karte;
  const key = id && id === K.auswahl ? karteAuswahlSchluessel() : null;
  K.bezug = id && karteBezugVon(id, key) ? id : null;
  K.bezugRenderKey = K.bezug ? key : null;
  if (K.bezug) K.statusOffen = true;
  karteStatusAkt();                                   /* Anzeige sofort aktualisieren, auch im 3D-Pfad ohne eigenes Neuzeichnen */
}
function karteStatusAkt() {
  const box = $('k-status');
  if (!box) return;
  const K = VIEW.karte;
  const bz = K.bezug ? karteBezugVon(K.bezug, K.bezugRenderKey) : null;
  if (K.bezug && !bz) { K.bezug = null; K.bezugRenderKey = null; }
  const mitte = karteGemeinsamePaneele() && typeof KARTE_V2_DEV !== 'undefined' ? KARTE_V2_DEV.mitte() : null;
  const center = mitte || [K.lat,K.lon];
  const ref = bz ? bz.ll : center;
  const zeile = function (k, v, id) { return h('div', { class: 'k-st-z' }, h('span', { class: 'k-st-k' }, k), h('span', { class: 'k-st-v', id: id }, v)); };
  const kurz = bz ? bz.typ + ' · ' + bz.name : 'Kartenmitte';
  const zeilen = [];
  if (bz) {
    zeilen.push(zeile('Objekt', bz.typ + ' · ' + bz.name, 'k-st-objekt'), zeile('Position', bz.ll[0].toFixed(5) + ', ' + bz.ll[1].toFixed(5), 'k-st-pos'));
    if (bz.stand) zeilen.push(zeile('Stand', fmtZ(bz.stand), 'k-st-stand'));
    if (bz.filter) zeilen.push(h('div', { class: 'k-st-z' }, h('button', { type: 'button', class: 'link', id: 'k-st-protokoll', onclick: function () { K.kpObjekt = bz.id; K.kpFilter = ''; K.reiter = 'protokoll'; renderModule(); } }, 'Protokoll öffnen')));
  } else zeilen.push(zeile('Position', 'Kartenmitte ' + center[0].toFixed(3) + ', ' + center[1].toFixed(3), 'k-st-pos'));
  zeilen.push(zeile('Licht', lichtText(ref[0], ref[1], Date.now()), 'k-st-licht'));
  if (K.wetter) zeilen.push(zeile('Wetter', wetterText(wetterStand(ref[0], ref[1])), 'k-st-wetter'));
  box.classList.toggle('offen', !!K.statusOffen);
  box.replaceChildren.apply(box, [h('button', { type: 'button', class: 'k-st-kopf', id: 'k-st-t', 'aria-expanded': K.statusOffen ? 'true' : 'false', title: 'Lage am ausgewählten Objekt oder an der Kartenmitte ein- oder ausklappen', onclick: function () { K.statusOffen = !K.statusOffen; karteStatusAkt(); } },
      h('span', null, 'LAGE'), h('span', { class: 'k-st-kurz' }, kurz), h('span', { class: 'k-eb-pfeil' }, K.statusOffen ? '▴' : '▾')),
    K.statusOffen ? h('div', { class: 'k-st-body' }, zeilen) : null].filter(Boolean));
}
function karteFensterListe() {
  const wrap = $('k-fenster');
  if (!wrap) return;
  const liste = karteFenster(), K = VIEW.karte, T = Date.now() + K.dt * 3600000;
  wrap.replaceChildren(tabelle(['ID', 'Fenster', 'Ort', 'Zustand'], liste.map(function (w) {
    const lbl = w.zustand === 'aktiv' ? 's-accent' : w.zustand === 'ausstehend' ? 's-warn' : 's-dim';
    const rest = w.zustand === 'aktiv' ? 'noch ' + dauerText((w.bis - T) / 60000) : w.zustand === 'ausstehend' ? 'in ' + dauerText((w.von - T) / 60000) : 'seit ' + dauerText((T - w.bis) / 60000);
    const ll = (w.ort && karteKoord(w.ort)) || [K.lat, K.lon], p1 = lichtPhase(sonneHoehe(ll[0], ll[1], w.von)), p2 = lichtPhase(sonneHoehe(ll[0], ll[1], w.bis));
    return [td('nw', w.id), td('txt', [w.titel + ' (' + fmtZ(w.von).slice(0, 16) + 'Z bis ' + fmtZ(w.bis).slice(0, 16) + 'Z)', h('span', { class: 'dim' }, ' · Licht: ' + (p1 === p2 ? p1 : p1 + ' → ' + p2))]),
      w.ort && karteKoord(w.ort) ? h('button', { type: 'button', class: 'link', onclick: function () { karteWaehlen(w.ort, true); } }, w.ort) : td('dim', 'ohne Ort'),
      td('nw', [h('span', { class: 'label ' + lbl }, w.zustand), ' ' + rest])];
  }), 'Keine Zeitfenster.'));
  const z = $('k-zeit');
  if (z) z.textContent = (K.dt === 0 ? 'jetzt' : (K.dt > 0 ? '+' : '−') + Math.abs(K.dt) + ' h') + ' · ' + fmtZ(T).slice(0, 16) + 'Z';
}
/* Popup per Titelleiste verschieben (gilt bis zur nächsten Auswahl); verschiebt nur das Fenster, nie das Objekt */
function kartePopupZiehbar(kopf, box) {
  kopf.addEventListener('pointerdown', function (ev) {
    if (ev.button > 0 || (ev.target.closest && ev.target.closest('button'))) return;
    const K = VIEW.karte, gemeinsam = karteGemeinsamePaneele(), v0 = K.popupVersatz || { x: 0, y: 0 }, x0 = ev.clientX, y0 = ev.clientY;
    const start = gemeinsam ? {x: box.offsetLeft, y: box.offsetTop} : v0;
    try { kopf.setPointerCapture(ev.pointerId); } catch (e) { /* ohne Capture */ }
    const bew = function (e2) {
      if (gemeinsam) {
        box._v2FensterPos = { x: start.x + e2.clientX - x0, y: start.y + e2.clientY - y0 };
        kartePopupPos();
      } else {
        K.popupVersatz = { x: v0.x + e2.clientX - x0, y: v0.y + e2.clientY - y0 };
        box.style.translate = K.popupVersatz.x + 'px ' + K.popupVersatz.y + 'px';
      }
    };
    const ende = function () { kopf.removeEventListener('pointermove', bew); kopf.removeEventListener('pointerup', ende); kopf.removeEventListener('pointercancel', ende); };
    kopf.addEventListener('pointermove', bew); kopf.addEventListener('pointerup', ende); kopf.addEventListener('pointercancel', ende);
    ev.preventDefault();
  });
}
function kartePopupPos() {
  const box = $('k-auswahl'), K = VIEW.karte;
  if (box && karteGemeinsamePaneele()) {
    // Floating non-modal window in the overlay, independent of both cameras.
    // Preserve its position for the same object; clamp after drag/resize.
    if (box.hidden) return;
    box.style.visibility = 'visible'; box.style.translate = ''; box.style.transform = 'none';
    box.style.left = ''; box.style.right = ''; box.style.top = ''; box.style.bottom = '';
    box.classList.remove('links','unten');
    const p = box._v2FensterPos, rahmen = $('k-v2-paneele');
    if (p && rahmen && rahmen.clientWidth && rahmen.clientHeight) {
      const x = Math.max(8, Math.min(p.x, rahmen.clientWidth - box.offsetWidth - 8));
      const y = Math.max(8, Math.min(p.y, rahmen.clientHeight - box.offsetHeight - 8));
      box.style.left = x + 'px'; box.style.top = y + 'px'; box.style.bottom = 'auto';
      box._v2FensterPos = {x:x,y:y};
    }
    return;
  }
  if (box) box.style.translate = K.popupVersatz ? K.popupVersatz.x + 'px ' + K.popupVersatz.y + 'px' : '';
  if (box && K.ansicht3d) { if (box.hidden) return; box.style.visibility = 'visible'; box.style.left = 'auto'; box.style.right = '64px'; box.style.top = '64px'; box.style.transform = 'none'; return; }
  if (box) { box.style.right = ''; box.style.transform = ''; }
  const ref = K.auswahl || (K.mehr && K.mehr.length ? K.mehr[K.mehr.length - 1] : null);   /* Mehrfachauswahl: Popup an der zuletzt gewählten Zone */
  if (!box || box.hidden || !ref) return;
  let ll = null;
  const m = karteMarkerFinden(ref, ref === K.auswahl ? karteAuswahlSchluessel() : null);
  if (m) ll = m.ll;
  else if (karteZoneFinden(ref)) ll = karteZoneFinden(ref).ll;
  else {
    const v = dossierRechercheKanten().find(function (x) { return x.id === ref; });
    const a = v && karteKoord(v.von), b = v && karteKoord(v.nach);
    if (a && b) ll = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  }
  if (!ll) { box.style.visibility = 'hidden'; return; }
  const P = karteProj(), x = P.px(ll[1]), y = P.py(ll[0]);
  if (x < 0 || x > KW || y < 0 || y > KH) { box.style.visibility = 'hidden'; return; }
  box.style.visibility = 'visible';
  box.style.left = (x / KW * 100).toFixed(2) + '%'; box.style.top = (y / KH * 100).toFixed(2) + '%';
  box.classList.toggle('links', x > KW * 0.58); box.classList.toggle('unten', y > KH * 0.5);
}
function karteAuswahlAnzeige() {
  const box = $('k-auswahl'), id = VIEW.karte.auswahl;
  if (!box) return;
  const zu = h('button', { type: 'button', class: 'link k-pop-x', id: 'k-pop-x', 'aria-label': 'Schließen', onclick: function () { karteWaehlen(null, false); } }, '×');
  const fertig = function (kopf, nodes) {
    const gemeinsam = karteGemeinsamePaneele(), body = h('div', { class: 'k-pop-body' }, nodes);
    let klapp = null;
    if (gemeinsam) {
      // Only remember the collapsed state for the same visible selection in this DOM.
      // No new persistence, no changes to selection or weather/reference state.
      const key = JSON.stringify([id, karteAuswahlSchluessel(), VIEW.karte.mehr || []]);
      const neu = box.hidden || box._v2InspektorKey !== key;
      const offen = neu || box._v2InspektorOffen !== false;
      if (neu) box._v2FensterPos = null;
      box._v2InspektorKey = key;
      body.id = 'k-v2-inspektor-body';
      function zustand(wert) {
        box._v2InspektorOffen = wert;
        body.hidden = !wert;
        klapp.setAttribute('aria-expanded', String(wert));
        klapp.textContent = wert ? 'Einklappen' : 'Ausklappen';
        if (body.isConnected) kartePopupPos();
      }
      klapp = h('button', { type: 'button', class: 'link', id: 'k-v2-inspektor-klapp', 'aria-controls': body.id,
        onclick: function () { zustand(body.hidden); } });
      zustand(offen);
    }
    const kk = h('div', { class: 'k-pop-kopf', title: 'Zum Verschieben ziehen' },
      h('strong', null, kopf), gemeinsam ? h('span', {style:'display:flex;align-items:center;gap:8px;'}, klapp, zu) : zu);
    box.hidden = false;
    kartePopupZiehbar(kk, box);
    box.replaceChildren(kk, body); kartePopupPos();
  };
  if (VIEW.karte.mehr && VIEW.karte.mehr.length) { zonenMehrPanel(fertig); return; }
  if (!id) { box.hidden = true; box.replaceChildren(); return; }
  const gemeinsam = karteGemeinsamePaneele(), objekt = gemeinsam ? kartePanelObjekt(id,karteAuswahlSchluessel()) : null;
  if (gemeinsam && !objekt) { box.hidden = true; box.replaceChildren(); return; }
  const v = gemeinsam ? (objekt.art==='verbindung'?objekt.objekt:null) : dossierRechercheKanten().find(function (x) { return x.id === id; });
  if (v) {
    const a = entitaet(v.von), b = entitaet(v.nach);
    fertig('Verbindung ' + v.id, [h('dl', { class: 'fields' }, feld('Art', v.typ), feld('Richtung', v.richtung === 'beidseitig' ? 'beidseitig' : 'gerichtet'), feld('Bewertung', [bewertungAnzeige(v)]), feld('Stand', bewertungEff(v).fr.text + ' (' + bewertungEff(v).fr.stufe + ')'), feld('Quelle', v.quelle || '–', 'full')),
      h('div', { class: 'k-pop-akt' }, dossierLink(a, 'Karte', 'k-dl-' + a.id), dossierLink(b, 'Karte', 'k-dl-' + b.id),
        h('button', { type: 'button', class: 'link', id: 'k-kante-best', title: 'Bestätigt, dass die Verbindung weiterhin besteht (setzt den Stand zurück)', onclick: async function () { const r=await dispatch({ type: 'KANTE_BESTAETIGT', id: v.id }); if(PROFIL.v===3&&!r?.ok)meldung(r?.grund||'Bestätigung nicht gespeichert.'); } }, 'Bestand bestätigen'))]);
    return;
  }
  const pin = (!gemeinsam || objekt.art==='marker'&&objekt.objekt.kat==='pin') ? (PROFIL.pins || []).find(function (y) { return y.id === id; }) : null;
  if (pin) { if (pinGesperrt(pin)) { box.hidden = true; box.replaceChildren(); } else pinPopup(pin, fertig); return; }
  const zn = gemeinsam ? (objekt.art==='zone'?objekt.objekt:null) : karteZoneFinden(id);
  if (zn) { zonePopup(zn, fertig); return; }
  const m = gemeinsam ? (objekt.art==='marker'?objekt.objekt:null) : karteMarkerAuswahl();
  if (!m) { box.hidden = true; box.replaceChildren(); return; }
  if (m.kat === 'sichtung') {
    const e0 = entitaet(m.entId), pinX = sichtungPin(m.si, m.entId);
    fertig('Sichtung ' + m.id, [h('dl', { class: 'fields' }, feld('Dossier', e0 ? dossierLink(e0, 'Karte', 'k-dl-' + e0.id) : m.entId), feld('Zeit', fmtZ(m.si.t)), feld('Ort laut Meldung', m.si.ort || '–'),
      feld('Güte', gueteLabel(m.guete)), feld('Lage', 'Position ungefähr, abgeleitet aus ' + m.genau + (m.bez ? ' (' + m.bez + ')' : '') + '. Der gestrichelte Ring zeigt die Unschärfe: derzeit etwa ' + m.unM.m + ' m Radius, wachsend mit dem Alter der Sichtung (' + (m.unM.alter.text || 'jetzt') + ').', 'full'),
      feld('Beobachtung', m.si.text || '–', 'full')),
      h('div', { class: 'pin-form' }, h('label', { for: 'si-bewerten' }, 'Bewertung'), h('select', { id: 'si-bewerten', 'aria-label': 'Güte der Sichtung', onchange: function (ev) { dispatch({ type: 'SICHTUNG_BEWERTET', id: m.entId, sid: m.si.id, guete: ev.target.value }); karteNeuZeichnen(); } },
        SICHTUNG_BEWERTUNGEN.map(function (g) { return h('option', { value: g, selected: (m.si.guete || 'unbewertet') === g }, SCENARIO.guete[g].label + ' (' + SCENARIO.guete[g].text + ')'); }))),
      h('div', { class: 'k-pop-akt' }, h('button', { type: 'button', class: 'link', id: 'si-export', title: 'Sichtung als Textdatei speichern', onclick: function () { kartenTxtExport('sichtung', m.id, m.entId); } }, 'Als TXT exportieren'), kartenExportLoeschenKnopf('sichtung', m.id, m.entId, 'si-export-loeschen'),
        h('button', { type: 'button', class: 'link', id: 'si-terminal', title: 'Im Terminal in /intel öffnen', onclick: function () { if (typeof terminalImTerminal === 'function') terminalImTerminal('sichtung', m.id, m.entId); } }, 'Im Terminal')),
      pinX ? [h('h3', null, 'Aus Entwurf ' + pinX.name), pinFormular(pinX, function (patch) { dispatch(Object.assign({ type: 'PIN_GEAENDERT', id: pinX.id }, patch)); karteNeuZeichnen(); }, false)] : null]);
    return;
  }
  const e = m.entitaet ? entitaet(m.id) : null, w = karteFenster().filter(function (x) { return x.ort === m.id; });
  if (e) {
    const d = STATE.dossiers.entitaeten[e.id], vs = verbindungenVon(e.id), kurz = schutz(String(e.rolle || '').split(/(?<=\.)\s/)[0]);
    fertig(e.name, [h('p', { class: 'k-pop-sub' }, e.typ + (m.asset ? ' · Kontakt vor Ort' : '') + (istBeispiel(e) ? ' · Beispiel' : '') + (d && d.status ? ' · ' + statusDef(d.status).label : '')),
      h('p', { class: 'k-pop-text' }, kurz),
      h('p', { class: 'k-pop-meta' }, vs.length + ' Verbindung(en) · ' + ((d && d.sichtungen) || []).length + ' Sichtung(en)' + (w.length ? ' · Fenster ' + w.map(function (x) { return x.id + ' (' + x.zustand + ')'; }).join(', ') : '')),
      h('div', { class: 'k-pop-akt' }, dossierLink(e, 'Karte', 'k-dl-' + e.id), h('button', { type: 'button', class: 'link', id: 'k-pop-zentrum', onclick: function () { karteWaehlen(e.id, true); } }, 'Zentrieren'),
        h('button', { type: 'button', class: 'link', id: 'k-pop-messen', onclick: function () { karteMessungVerwerfen(); VIEW.karte.messen = true; VIEW.karte.messPts = [m.ll]; renderModule(); } }, 'Messen ab hier'))]);
    return;
  }
  if (m.kat === 'zugriff' && m.zp && LM()) {
    const def = LM(), f = zpFelder(def, m.zp, 'zpp-'), bz = m.zp.bezug ? entitaet(m.zp.bezug) : null;
    fertig(m.zp.typ + ' ' + m.id, [h('div', { class: 'pin-form' },
      h('label', { for: 'zpp-typ-' + m.id }, 'Art'), f[0], h('label', { for: 'zpp-r-' + m.id }, 'Radius'), f[1], h('label', { for: 'zpp-bz-' + m.id }, 'Dossier'), f[2], h('label', { for: 'zpp-tx-' + m.id }, 'Notiz'), f[3]),
      h('p', { class: 'k-pop-meta' }, m.ll[0].toFixed(4) + ', ' + m.ll[1].toFixed(4)),
      h('div', { class: 'k-pop-akt' }, bz ? dossierLink(bz, 'Karte', 'k-dl-' + bz.id) : null,
        h('button', { type: 'button', class: 'link', id: 'zpp-verschieben', onclick: function () { VIEW.karte.pick = m.id; VIEW.karte.auswahl = null; renderModule(); } }, 'Verschieben'),
        h('button', { type: 'button', class: 'link', id: 'zpp-weg', onclick: function () { dispatch({ type: 'ZUGRIFF_ENTFERNT', id: m.id }); VIEW.karte.auswahl = null; renderModule(); } }, 'Entfernen'))]);
    return;
  }
  fertig(m.name, [h('dl', { class: 'fields' }, feld('Kennung', m.id), feld('Art', m.kat === 'ausgang' ? 'Ausgangsort (privat)' : m.kat === 'standort' ? 'Standort des Auftrags' : m.kat === 'zugriff' ? 'Zugriffspunkt' : '–'),
    feld('Staat', m.land ? [land(m.land), ' ' + (SCENARIO.laender[m.land] || '')] : '–'), feld('Koordinaten (ungefähr)', m.ll[0].toFixed(4) + ', ' + m.ll[1].toFixed(4)),
    w.length ? feld('Zeitfenster', w.map(function (x) { return x.id + ' (' + x.zustand + ')'; }).join(', ')) : null)]);
}

/* Mehrfachauswahl: Umschalt- oder Strg-Klick auf Zonen, oder Schalter "Mehrfach" in der Kartenleiste */
function zonenMehrPanel(fertig) {
  const K = VIEW.karte, Zt = SCENARIO.zonen, alle = (K.mehr || []).map(function (id) { return karteZoneFinden(id); }).filter(Boolean), Z = alle.filter(function (z) { return !z.auto; });
  const nZ = Z.filter(function (z) { return z.art === 'zugriff'; }).length, nL = Z.length - nZ, nA = alle.length - Z.length;
  const radien = Zt.radien.concat(ZUGRIFF_RADIEN).filter(function (r, i, a) { return a.indexOf(r) === i; }).sort(function (x, y) { return x - y; });
  const ids = Z.map(function (z) { return z.id; });
  fertig(alle.length + ' Zonen gewählt', [
    h('p', { class: 'k-pop-sub' }, nL + ' Lagezone(n), ' + nZ + ' Zugriffspunkt(e)' + (nA ? ' · ' + nA + ' Standortzone(n) bleiben unverändert' : '')),
    h('div', { class: 'k-pop-form' }, h('label', { for: 'mz-r' }, 'Radius für alle'),
      h('select', { id: 'mz-r', 'aria-label': 'Radius für alle gewählten Zonen', onchange: function (ev) { if (ev.target.value) dispatch({ type: 'ZONEN_MEHRFACH', ids: ids, op: 'radius', wert: Number(ev.target.value) }); } },
        [h('option', { value: '' }, 'unverändert')].concat(radien.map(function (r) { return h('option', { value: String(r) }, r + ' m'); })))),
    h('p', { class: 'k-pop-meta' }, 'Zugriffspunkte kennen nur 20 bis 150 m, Lagezonen die üblichen Radien; nicht passende Werte werden auf den nächstliegenden erlaubten Radius gesetzt.'),
    h('div', { class: 'k-pop-akt' },
      h('button', { type: 'button', class: 'link', id: 'mz-zugriff', disabled: !nL, onclick: function () { dispatch({ type: 'ZONEN_MEHRFACH', ids: ids, op: 'art', wert: 'zugriff' }); } }, 'Als Zugriffspunkte'),
      h('button', { type: 'button', class: 'link', id: 'mz-lage', disabled: !nZ, onclick: function () { dispatch({ type: 'ZONEN_MEHRFACH', ids: ids, op: 'art', wert: 'lage' }); } }, 'Als Lagezonen'),
      VIEW.draft['mz-weg'] ? h('button', { type: 'button', id: 'mz-weg-ja', onclick: function () { delete VIEW.draft['mz-weg']; dispatch({ type: 'ZONEN_MEHRFACH', ids: ids, op: 'entfernen' }); } }, 'Wirklich ' + Z.length + ' entfernen')
        : h('button', { type: 'button', class: 'link', id: 'mz-weg', disabled: !Z.length, onclick: function () { VIEW.draft['mz-weg'] = '1'; karteAuswahlAnzeige(); } }, 'Entfernen'),
      h('button', { type: 'button', class: 'link', id: 'mz-aus', onclick: function () { K.mehr = []; delete VIEW.draft['mz-weg']; K.auswahl = null; renderModule(); } }, 'Auswahl aufheben'))]);
}
/* Änderungen an Pin und eigener Zone sofort in 2D und 3D zeigen (die Aktionen sind „leicht“ und zeichnen die Karte nicht selbst) */
/* K1c-2a: ein frischer, gefilterter Snapshot für beide Renderer.
   Kamera-Redraws und Kachelnachladen bleiben beim SVG; keine 3D-Datenflut beim Ziehen. */
function karteRendererDatenAktualisieren() {
  const svgAktiv=!!KARTE_ST&&KARTE_ST.aktiv();
  if (!svgAktiv&&!karteGemeinsamePaneele()) return;
  const modell = karteRenderModell();
  karteMessungAktuell(modell.marker);karteMessungAnzeige();
  if(svgAktiv)KARTE_ST.setData(modell);
  KARTE_3D_ADAPTER.setData(modell);
  if (typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.sync(modell);
  if (karteGemeinsamePaneele()) {
    if (VIEW.karte.auswahl && !kartePanelObjekt(VIEW.karte.auswahl,karteAuswahlSchluessel(),modell)) karteAuswahlAnzeige();
    karteStatusAkt();
  }
}
function karteNeuZeichnen() {
  karteRendererDatenAktualisieren();
  karteStatusAkt();
}
function dossierOptionen(gewaehlt) {
  const liste = dossierRechercheBestand().slice().sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'de'); });
  return liste.map(function (e) { return h('option', { value: e.id, selected: e.id === gewaehlt }, dossierGesperrt(e) ? e.id : kuerzen(e.name, 40) + ' (' + e.id + ')'); });
}
/* Zone oder Pin auf der Karte zeigen (aus Dossier, Unterlage und Terminal); wählt das Objekt und zentriert. false: kein Ziel mit
   Position oder Pin eines gesperrten Dossiers (zielZugang) */
function kartenObjektZeigen(id) {
  if(PROFIL.v===3){
    const lesen=()=>{
      const z=zielZugang(id);
      if(!z||z.gesperrt||!['pin','zone'].includes(z.art))return null;
      const geo=z.art==='zone'?KARTE_GEOMETRIE.normalisieren(z.objekt):null;
      if(geo&&!geo.ok)return null;
      const ll=geo?geo.ll:z.objekt.ll;
      return ll?{geo,ll}:null;
    };
    if(!lesen())return false;
    return v3ModulDanach('karte',()=>!!lesen(),()=>{
      const K=VIEW.karte,{geo,ll}=lesen();
      Object.assign(K,{pick:null,lat:ll[0],lon:ll[1],zoom:Math.max(K.zoom,15),reiter:'karte',auswahl:id,popupVersatz:null,init:true});
      if(typeof karteBezugSetzen==='function')karteBezugSetzen(id);
      renderModule();
      if(geo&&K.ebenen.zonen!==false)karteZoneZentrieren(id,karteAuswahlAnzeige);
      else if(K.ansicht3d)karteFlug(ll[0],ll[1],K.zoom,null,id);
    });
  }
  const K = VIEW.karte, ziel = (PROFIL.zonen || []).concat(PROFIL.pins || []).find(function (x) { return x.id === id; });
  if (!ziel || !zielZugang(id) || zielZugang(id).gesperrt) return false;
  const geo=zielZugang(id).art==='zone'?KARTE_GEOMETRIE.normalisieren(ziel):null;
  if(geo&&!geo.ok){meldung('Zone nicht darstellbar; Originaldaten bleiben erhalten.');return false;}
  const ll=geo?geo.ll:ziel.ll;
  if(!ll)return false;
  K.pick = null; K.lat = ll[0]; K.lon = ll[1]; K.zoom = Math.max(K.zoom, 15); K.reiter = 'karte'; K.auswahl = id; K.popupVersatz = null;
  K.init = true;                  /* der Sprung legt die Ansicht fest; sonst ersetzte die Grundansicht beim ersten Öffnen der Karte Mitte und Zoom */
  const vorherKarte=STATE.ui.modul==='karte';
  dispatch({ type: 'NAVIGATION', modul: 'karte' });
  if (typeof karteBezugSetzen === 'function') karteBezugSetzen(id);
  // The navigation render already attached a map when coming from another
  // module; same-module navigation still needs a fresh panel/camera update.
  if (vorherKarte) renderModule();
  if(geo&&K.ebenen.zonen!==false)karteZoneZentrieren(id,karteAuswahlAnzeige);
  else if (K.ansicht3d) karteFlug(ll[0], ll[1], K.zoom, null, id);
  return true;
}
/* Eigene Zone (Profil): neutrale Darstellung ohne Bewertung, Handler und Zeitgeber; Schaltflächen benennen ihre tatsächliche Wirkung */
function eigeneZonePopup(zn, fertig) {
  const K = VIEW.karte, ab = function (patch) {
    dispatch(Object.assign({ type: 'OZONE_GEAENDERT', id: zn.id }, patch)); karteNeuZeichnen();
    // Resolve the current authorized zone; zn is a render snapshot.
    const aktuell = karteGemeinsamePaneele()
      ? kartePanelObjekt(zn.id,karteAuswahlSchluessel())?.objekt
      : karteZoneFinden(zn.id);
    const sub = $('oz-koordinaten'), title = $('k-auswahl')?.querySelector('.k-pop-kopf strong');
    if (K.auswahl === zn.id && aktuell) {
      if (sub) sub.textContent = zoneKoordinatenText(aktuell);
      if (title) title.textContent = aktuell.name;
    }
  };
  const R = PROFIL.recherche || { beobachtungen: [] };
  const unterlageText = function (id) {
    const z = typeof rchZuBeobachtung === 'function' ? rchZuBeobachtung(id) : null;
    if (!z) return id + ' (nicht mehr vorhanden)';
    if((z.b.dossiers||[]).some(id=>dossierGesperrt(entitaet(id))))return 'Unterlage nicht verfügbar';
    const titel = (z.f && z.f.dateiname) || kuerzen(String(z.b.zitat || '').replace(/\s+/g, ' '), 40) || (z.q && z.q.herkunft) || id, ft = z.b.fundstelle && z.b.fundstelle.typ && typeof rchFundstelleText === 'function' ? ', ' + rchFundstelleText(z.b.fundstelle) : '';
    return titel + (z.fall ? ' (' + kuerzen(z.fall.titel || z.fall.id, 30) + ft + ')' : '');
  };
  const frei = (R.beobachtungen || []).filter(function (b) {
    const dossiers = b.dossiers || [];
    return (zn.unterlagen || []).indexOf(b.id) < 0 &&
      !dossiers.some(function (id) { return typeof dossierGesperrt === 'function' && dossierGesperrt(entitaet(id)); });
  });
  const auswahl = frei.filter(function (b) { return zn.dossier && (b.dossiers || []).indexOf(zn.dossier) >= 0; });
  const andere = frei.filter(function (b) { return auswahl.indexOf(b) < 0; });
  const optionen = function (L) { return L.map(function (b) { return h('option', { value: b.id }, unterlageText(b.id)); }); };
  fertig(zn.name, [
    h('p', { class: 'k-pop-sub', id: 'oz-koordinaten' }, zoneKoordinatenText(zn)),
    h('div', { class: 'k-pop-form' },
      h('label', { for: 'oz-name' }, 'Name'), h('input', { type: 'text', id: 'oz-name', maxlength: '60', value: zn.name, onchange: function (ev) { ab({ name: ev.target.value }); } }),
      !zn.geometrie ? h('label', { for: 'oz-r' }, 'Radius') : null, !zn.geometrie ? h('select', { id: 'oz-r', 'aria-label': 'Radius der Zone', onchange: function (ev) { ab({ r: Number(ev.target.value) }); } }, (OZONE_RADIEN.includes(zn.r)?OZONE_RADIEN:OZONE_RADIEN.concat(zn.r).sort((a,b)=>a-b)).map(function (r) { return h('option', { value: String(r), selected: r === zn.r }, r + ' m'); })) : null,
      h('label', { for: 'oz-dossier' }, 'Dossier'), h('select', { id: 'oz-dossier', 'aria-label': 'Dossier zur Zone', onchange: function (ev) { ab({ dossier: ev.target.value || null }); } },
        [h('option', { value: '' }, 'keines')].concat(dossierOptionen(zn.dossier))),
      h('label', { for: 'oz-notiz' }, 'Notiz'), h('textarea', { id: 'oz-notiz', rows: '3', maxlength: '1500', onchange: function (ev) { ab({ notiz: ev.target.value }); } }, zn.notiz || '')),
    h('p', { class: 'k-pop-meta', id: 'oz-stand-text' }, 'Stand: ' + fmtZ(zn.stand || zn.t) + (zn.standBemerkung ? ' · ' + zn.standBemerkung : '') + '. Der Stand hält fest, wann Sie die Zone zuletzt selbst geprüft haben; er löst keine Meldung aus.'),
    h('div', { class: 'k-pop-form' }, h('label', { for: 'oz-bem' }, 'Bemerkung zur Prüfung'), h('input', { type: 'text', id: 'oz-bem', maxlength: '300', placeholder: 'optional', value: VIEW.draft['oz-bem-' + zn.id] || '', oninput: function (ev) { VIEW.draft['oz-bem-' + zn.id] = ev.target.value; } })),
    (zn.unterlagen || []).length ? h('ul', { class: 'k-pop-meta', id: 'oz-unterlagen' }, zn.unterlagen.map(function (u) {
      const z=typeof rchZuBeobachtung==='function'?rchZuBeobachtung(u):null;
      if(z&&(z.b.dossiers||[]).some(id=>dossierGesperrt(entitaet(id))))return h('li',null,'Unterlage nicht verfügbar');
      return h('li', null, unterlageText(u) + ' ', h('button', { type: 'button', class: 'link', 'data-oz-los': u, onclick: function () { dispatch({ type: 'OZONE_UNTERLAGE', id: zn.id, unterlage: u, op: 'loesen' }); } }, 'lösen'));
    })) : h('p', { class: 'k-pop-meta' }, 'Keine Unterlage verknüpft.'),
    frei.length ? h('details', { id: 'oz-unt-details' },
      h('summary', null, 'Unterlage verknüpfen'),
      h('div', { class: 'k-pop-form' }, h('label', { for: 'oz-unt' }, 'Unterlage'),
        h('select', { id: 'oz-unt', 'aria-label': 'Unterlage zur Zone', onchange: function (ev) { $('oz-unt-ja').disabled = !ev.target.value; } },
          h('option', { value: '', selected: true }, '– Unterlage wählen –'),
          auswahl.length ? h('optgroup', { label: 'Dieses Dossier' }, optionen(auswahl)) : null,
          andere.length ? h('optgroup', { label: auswahl.length ? 'Andere Unterlagen' : 'Vorhandene Unterlagen' }, optionen(andere)) : null),
        h('span', null), h('button', { type: 'button', id: 'oz-unt-ja', disabled: true, onclick: function () {
          const id = $('oz-unt').value;
          if (id) dispatch({ type: 'OZONE_UNTERLAGE', id: zn.id, unterlage: id, op: 'verknuepfen' });
        } }, 'Verknüpfen'))) : null,
    h('div', { class: 'k-pop-akt' },
      h('button',{type:'button',id:'oz-geometrie',disabled:!!K.ansicht3d,onclick:()=>{if(!karteEntwurfStart(null,zn.id))meldung(k5EditorFremdhinweis()||'Geometriewerkzeug nicht verfügbar.');}},'Geometrie bearbeiten'),
      h('button', { type: 'button', id: 'oz-stand', onclick: function () { const t = VIEW.draft['oz-bem-' + zn.id] || ''; delete VIEW.draft['oz-bem-' + zn.id]; dispatch({ type: 'OZONE_STAND', id: zn.id, bemerkung: t }, {karteAnlage:true}); } }, 'Stand aktualisieren'),
      h('button', { type: 'button', class: 'link', id: 'oz-protokoll', onclick: function () { K.kpObjekt = zn.id; K.kpFilter = ''; K.reiter = 'protokoll'; renderModule(); } }, 'Protokoll öffnen'),
      h('button', { type: 'button', class: 'link', id: 'oz-zentrum', onclick: function () { karteZoneZentrieren(zn.id,karteAuswahlAnzeige); } }, 'Zentrieren'),
      h('button', { type: 'button', class: 'link', id: 'oz-export', onclick: function () { kartenTxtExport('zone', zn.id); } }, 'Als TXT exportieren'), kartenExportLoeschenKnopf('zone', zn.id, null, 'oz-export-loeschen'),
      h('button', { type: 'button', class: 'link', id: 'oz-terminal', title: 'Im Terminal in /intel öffnen', onclick: function () { if (typeof terminalImTerminal === 'function') terminalImTerminal('zone', zn.id); } }, 'Im Terminal'),
      VIEW.draft['oz-weg'] === zn.id ? h('button', { type: 'button', id: 'oz-weg-ja', onclick: function () {
        const aktuell=(PROFIL.zonen||[]).find(z=>z.id===zn.id);
        if(STATE.ui.modul!=='karte'||VIEW.draft['oz-weg']!==zn.id||K.auswahl!==zn.id||!aktuell||zoneGesperrt(aktuell))return;
        delete VIEW.draft['oz-weg']; K.auswahl=null; dispatch({type:'OZONE_ENTFERNT',id:zn.id},{karteLoeschung:true});
      } }, 'Wirklich entfernen')
        : h('button', { type: 'button', class: 'link', id: 'oz-weg', onclick: function () { VIEW.draft['oz-weg'] = zn.id; karteAuswahlAnzeige(); } }, 'Entfernen'))].filter(Boolean));
}
function zonePopup(zn, fertig) {
  /* Phase 5b9: Ohne Auftragsrahmen liefert karteZonen() ausschließlich Profilzonen; die Popups der Missionszonen (ZN-/ZA-) und Zugriffspunkte entfallen. */
  if (zn.profil) return eigeneZonePopup(zn, fertig);
}
function karteWaehlen(id, zentrieren, renderKey) {
  const K = VIEW.karte, key = typeof renderKey === 'string' ? renderKey : null;
  const marker = karteMarkerFinden(id, key);
  /* Veraltete oder gesperrte Renderer-Treffer niemals auf eine gleichnamige Sichtung umleiten. */
  if (key && !marker) return;
  const m = id ? (marker || (karteKoord(id) ? { ll: karteKoord(id) } : null) || (karteZoneFinden(id) ? { ll: karteZoneFinden(id).ll } : null)) : null;
  const neuKey = marker ? karteMarkerSchluessel(marker) : null;
  if (K.auswahl !== id || karteAuswahlSchluessel() !== neuKey) K.popupVersatz = null;
  if (K.sichtungFokus && K.sichtungFokus !== neuKey) K.sichtungFokus = null;
  K.auswahl = id; K.auswahlIdentitaet = neuKey ? { id: id, key: neuKey } : null; K.mehr = [];
  const svg = $('k-svg');
  if(zentrieren&&karteZoneFinden(id)?.profil)karteZoneZentrieren(id,karteAuswahlAnzeige);
  else if (zentrieren && m) { karteFlug(m.ll[0], m.ll[1], Math.max(K.zoom, 11), karteAuswahlAnzeige, id); }
  else if (svg) zeichneKarte(svg);
  karteAuswahlAnzeige();
  if (K.ansicht3d) KARTE_3D_ADAPTER.setSelection(karteAuswahlNachricht());
  if (typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.sync();
}
/* Gezielter Sprung aus anderen Modulen: erst Berechtigung und tatsächlichen Eintrag prüfen,
   dann die Ansicht öffnen. Bei gleicher SI-Nummer niemals ein anderes Dossier wählen. */
function karteSichtungZeigen(entId, sid, zoom) {
  if(PROFIL.v===3){
    const lesen=()=>{
      const e=entitaet(entId);
      if(!e||dossierGesperrt(e))return null;
      const treffer=(STATE.dossiers.entitaeten[entId]?.sichtungen||[]).filter(x=>x.id===sid);
      return treffer.length===1?sichtungKoord(treffer[0])?.ll:null;
    };
    if(!lesen())return false;
    return v3ModulDanach('karte',()=>!!lesen(),()=>{
      const K=VIEW.karte,ll=lesen(),key=karteRenderSchluessel('sichtung',sid,entId);
      Object.assign(K,{pick:null,reiter:'karte',sichtungFokus:key,init:true,lat:ll[0],lon:ll[1],zoom:Math.max(K.zoom,zoom||14),auswahl:sid,auswahlIdentitaet:{id:sid,key},popupVersatz:null});
      renderModule();
      if(!karteMarkerFinden(sid,key))return false;
      karteWaehlen(sid,true,key);
    });
  }
  const e = entitaet(entId);
  if (!e || dossierGesperrt(e)) return false;
  const d = STATE.dossiers.entitaeten[entId], treffer = ((d && d.sichtungen) || []).filter(function (x) { return x.id === sid; });
  if (treffer.length !== 1) return false;
  const ort = sichtungKoord(treffer[0]);
  if (!ort || !ort.ll) return false;
  const K = VIEW.karte, key = karteRenderSchluessel('sichtung', sid, entId);
  K.pick = null; K.reiter = 'karte'; K.sichtungFokus = key;
  K.init = true; K.lat = ort.ll[0]; K.lon = ort.ll[1]; K.zoom = Math.max(K.zoom, zoom || 14);
  K.auswahl = sid; K.auswahlIdentitaet = { id: sid, key: key }; K.popupVersatz = null;
  dispatch({ type: 'NAVIGATION', modul: 'karte' });
  renderModule();
  if (!karteMarkerFinden(sid, key)) return false;
  karteWaehlen(sid, true, key);
  return true;
}
/* Weiche Kamerafahrt (550 ms); ohne Bewegungsreduktion */
function karteFlug(lat, lon, zoom, fertig, bezugId) {
  karteBezugSetzen(bezugId);                      /* gezielter Sprung setzt den Objektkontext der Lage-Box; Region, Europa und Welt löschen ihn */
  if (typeof KARTE_V2_DEV !== 'undefined' && KARTE_V2_DEV.kameraSetzen(lat,lon,zoom,true,fertig,bezugId)) return;
  if (VIEW.karte.ansicht3d) { KARTE_3D_ADAPTER.flyTo([lon, lat], Math.max(15, zoom || 15)); if (fertig) fertig(); return; }
  const K = VIEW.karte, a = { lat: K.lat, lon: K.lon, zoom: K.zoom }, t0 = performance.now();
  if (K.flug) cancelAnimationFrame(K.flug);
  const reduziert = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dauer = reduziert ? 1 : 550;
  const schritt = function (t) {
    const u = Math.min(1, (t - t0) / dauer), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    K.lat = a.lat + (lat - a.lat) * e; K.lon = a.lon + (lon - a.lon) * e; K.zoom = a.zoom + (zoom - a.zoom) * e;
    const svg = $('k-svg'); if (svg) zeichneKarte(svg);
    if (u < 1) K.flug = requestAnimationFrame(schritt); else { K.flug = null; if (fertig) fertig(); }
  };
  K.flug = requestAnimationFrame(schritt);
}
function karteDistanz(a, b) {
  const R = 6371, dLa = (b[0] - a[0]) * DEG, dLo = (b[1] - a[1]) * DEG;
  const x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * DEG) * Math.cos(b[0] * DEG) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
/* Messung: Luftlinie, Straßenstrecke geschätzt (Faktor 1,25) und Fahrzeit bei durchschnittlich 70 km/h */
function karteMessText(a, b) {
  const luft = karteDistanz(a, b), strasse = luft * 1.25, min = Math.round(strasse / 70 * 60);
  const km = function (v) { return (v < 10 ? v.toFixed(1) : String(Math.round(v))).replace('.', ',') + ' km'; };
  return km(luft) + ' Luftlinie · Straße ca. ' + km(strasse) + ' · ca. ' + (min >= 90 ? Math.floor(min / 60) + ' h ' + (min % 60) + ' min' : min + ' min');
}
/* Fokus beim Überfahren: Nachbarn und Kanten bleiben hell, der Rest tritt zurück */
function karteFokus(svg, id, key) {
  if (!id) { svg.classList.remove('hat-fokus'); svg.querySelectorAll('.k-nah').forEach(function (n) { n.classList.remove('k-nah'); }); return; }
  const nah = {}; nah[id] = 1;
  dossierRechercheKanten().forEach(function (v) { if (v.von === id) nah[v.nach] = 1; else if (v.nach === id) nah[v.von] = 1; });
  svg.classList.add('hat-fokus');
  svg.querySelectorAll('.k-marker').forEach(function (g) { const mid = g.getAttribute('data-id'); g.classList.toggle('k-nah', mid === id && key ? g.getAttribute('data-render-key') === key : !!nah[mid]); });
  svg.querySelectorAll('.k-verbg').forEach(function (g) { g.classList.toggle('k-nah', g.getAttribute('data-von') === id || g.getAttribute('data-nach') === id); });
}
/* 3D-Ansicht: eingebettete Seite karte3d.html (MapLibre). Das Terminal liefert Markierungen, Zonen und die Kamera per postMessage;
   die Kamera der 3D-Ansicht wird gemerkt, damit ein Neuaufbau des Moduls sie nicht zurücksetzt. */
function karte3dDaten(renderModell) {
  const K = VIEW.karte;
  const modell = renderModell || karteRenderModell();
  const marker = modell.marker.filter(function (m) { return m.ll; }).map(function (m) { return { id: m.id, renderKey: m.renderKey, kat: m.kat, typ: m.typ, stufe: m.stufe || 0, name: typeof sperreText === 'function' ? sperreText(m.name) : m.name, ll: m.ll }; });
  const zonen = modell.zonen.flatMap(function (z) {
    if (!z.ll) return [];
    const basis={id:z.id,renderKey:z.renderKey,name:typeof sperreText==='function'?sperreText(z.name):z.name,ll:z.ll.slice()};
    // Profile geometry uses the same canonical model in all three renderers.
    // Do not leak dossier, note or attachment data into the frame.
    if(z.profil||Object.prototype.hasOwnProperty.call(z,'geometrie')){
      const n=KARTE_GEOMETRIE.normalisieren(z);
      if(!n.ok)return [];
      return [{...basis,profil:true,ll:n.ll.slice(),...(n.geometrie.typ==='kreis'?{r:n.geometrie.r}:{geometrie:n.geometrie})}];
    }
    return [{...basis,r:z.r}];
  });
  /* Ohne gemerkte Kamera: bei weiter Ausgangsansicht auf den ersten Standort (sonst erste Markierung) gehen, sonst die aktuelle Mitte nehmen */
  const ziel = K.zoom < 9 ? (marker.find(function (m) { return m.kat === 'standort'; }) || marker[0]) : null;
  const kamera = K.kamera3d || (ziel
    ? { center: [ziel.ll[1], ziel.ll[0]], zoom: 15.5, pitch: 60, bearing: -20 }
    : { center: [K.lon, K.lat], zoom: Math.max(14, Math.min(17.5, K.zoom - 0.5)), pitch: 60, bearing: -20 });
  return { typ: 'karte3d-daten', marker: marker, zonen: zonen, kamera: kamera, auswahl: K.auswahl || null, auswahlRenderKey: karteAuswahlNachricht(modell.marker).renderKey, fadenkreuz: !!(K.pick || K.pinSetzen || K.zoneSetzen || K.zugriffSetzen || K.messen), mess: K.messPts || [] };
}
function webglVorhanden() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
/* Zoom und Mitte der beiden Ansichten bleiben beim Umschalten gekoppelt (feste Differenz von 0,5 Stufen in beide Richtungen, damit Hin- und Rückwechsel stabil sind) */
const KARTE_ZOOM_3D = 0.5;
function karteKameraUebernehmen(kamera) {
  const K = VIEW.karte;
  if (!kamera || !Array.isArray(kamera.center)) return;
  K.kamera3d = kamera;
  K.lon = kamera.center[0]; K.lat = kamera.center[1];
  if (isFinite(kamera.zoom)) K.zoom = Math.max(1.6, Math.min(19, kamera.zoom + KARTE_ZOOM_3D));
}
function karte3dUmschalten() {
  if(karteRueckfallOffline())return;
  if(typeof KARTE_V2_DEV !== 'undefined' && KARTE_V2_DEV.ansichtUmschalten()) return;
  const K = VIEW.karte;
  if (K.ansicht3d) { if (K.kamera3d) karteKameraUebernehmen(K.kamera3d); }                       /* zurück nach 2D: letzte 3D-Kamera übernehmen */
  else if (K.kamera3d) {                                                                         /* nach 3D: aktuelle 2D-Ansicht als Kamera, Neigung und Richtung bleiben (erster Aufruf: Ausgangslogik in karte3dDaten) */
    const alt = K.kamera3d;
    K.kamera3d = { center: [K.lon, K.lat], zoom: Math.max(1, K.zoom - KARTE_ZOOM_3D), pitch: alt.pitch != null ? alt.pitch : 60, bearing: alt.bearing != null ? alt.bearing : -20 };
  }
  if(K.formEditor)karteEntwurfVerwerfen(); // legacy iframe only; V2 tilt retains draft
  karteMessungVerwerfen();
  K.ansicht3d = !K.ansicht3d; renderModule();
}
function karte3dSenden(nachricht) {
  const fr = document.getElementById('k-3d-frame');
  if (fr && fr.contentWindow) { try { fr.contentWindow.postMessage(nachricht, '*'); } catch (e) { /* ohne 3D */ } }
}
/* Klick in der 3D-Ansicht: läuft durch denselben Klick-Handler wie in 2D (Auswahl, Pin, Zone, Zugriffspunkt, Messen, Positionswahl) */
function karte3dKlick(d) {
  const st = KARTE_ST;
  if (!st || !st.aktiv() || !d || !Number.isFinite(d.lat) || !Number.isFinite(d.lon) || Math.abs(d.lat) > 90) return;
  /* MapLibre liefert geografische Koordinaten direkt; kein Umweg über ein unsichtbares SVG und künstliche DOM-Treffer. */
  /* Weltkopien in MapLibre können Längengrade außerhalb ±180° liefern. Nur diese normalisieren,
     damit gültige Koordinaten ihre Präzision behalten. */
  const lon = d.lon >= -180 && d.lon <= 180 ? d.lon : ((d.lon % 360 + 540) % 360) - 180;
  st.klickGeo({ ll: [d.lat, lon], markerId: d.id || null, markerKey: d.renderKey || null, kanteId: null,
    zoneId: d.id ? null : d.zid || null, mehr: !!d.umschalt }, function () { karteRendererDatenAktualisieren(); });
  KARTE_3D_ADAPTER.setSelection(karteAuswahlNachricht());
}
let KARTE_ST = null;
const KARTE3D = { host: null, frame: null, platz: null, bereit: false, aktiv: false, sitzung: 0, folge: null, groesse: null, fehlerOffen: null, fehlerGemeldet: false };
/* Derselbe Datenvertrag wie beim SVG-Adapter; der Frame bezieht beim Bereit-Signal
   stets einen frischen Snapshot, statt Daten aus einer früheren Sitzung zu puffern. */
const KARTE_3D_ADAPTER = {
  art: 'maplibre-iframe',
  aktiv: function () { return KARTE3D.aktiv; },
  camera: function () {
    const k = VIEW.karte.kamera3d;
    return k ? { center: k.center.slice(), zoom: k.zoom, pitch: k.pitch, bearing: k.bearing } : null;
  },
  setData: function (modell) {
    if (KARTE3D.aktiv && KARTE3D.bereit) karte3dSenden(karte3dDaten(modell));
  },
  setSelection: function (nachricht) {
    if (KARTE3D.aktiv) karte3dSenden(nachricht);
  },
  flyTo: function (center, zoom) {
    if (KARTE3D.aktiv) karte3dSenden({ typ: 'karte3d-flug', center: center, zoom: zoom });
  },
  /* Keine Stilbehauptung: der alte Frame hat ausschließlich Liberty.
     Style-/Projektionsparität folgt im neuen MapLibre-Renderer (K2/K4). */
  resize: function (breite, hoehe) {
    if (!KARTE3D.aktiv || !KARTE3D.bereit || !Number.isFinite(breite) || !Number.isFinite(hoehe) || breite <= 0 || hoehe <= 0) return false;
    const g = KARTE3D.groesse;
    if (g && g[0] === breite && g[1] === hoehe) return false;
    KARTE3D.groesse = [breite, hoehe];
    karte3dSenden({ typ: 'karte3d-resize', sitzung: KARTE3D.sitzung });
    return true;
  }
};
/* K1c: SVG-Adapter wird vor jedem Modul-Neuaufbau freigegeben; der 3D-Frame
   bleibt geladen, erhält aber für jede Aktivierung eine neue Ereignisgeneration. */
function karte3dNachrichtZulaessig(d) {
  if (!d || typeof d.typ !== 'string') return false;
  if (d.typ === 'karte3d-bereit') return true;
  if (d.typ === 'karte3d-fehler' || d.typ === 'karte3d-erholt') return true;  /* Frame-Status unabhängig von der Sitzung; Quelle prüft der Listener */
  return KARTE3D.aktiv && d.sitzung === KARTE3D.sitzung;
}
function karte3dAktivSetzen(aktiv) {
  if (KARTE3D.aktiv === aktiv) return;
  KARTE3D.aktiv = aktiv; KARTE3D.sitzung++; KARTE3D.groesse = null;
  karte3dSenden({ typ: 'karte3d-aktiv', aktiv: aktiv, sitzung: KARTE3D.sitzung });
  if (!aktiv) {
    if (KARTE3D.folge !== null) cancelAnimationFrame(KARTE3D.folge);
    KARTE3D.folge = null;
    if (KARTE3D.host) KARTE3D.host.hidden = true;
    KARTE3D.platz = null;
  } else { karte3dFolgen(); karte3dFehlerAnzeigen(); }
}
function karte3dFehlerAnzeigen() {
  if (!KARTE3D.aktiv || !KARTE3D.fehlerOffen || KARTE3D.fehlerGemeldet) return;
  KARTE3D.fehlerGemeldet = true;
  meldung('3D-Ansicht: ' + KARTE3D.fehlerOffen + '. Die 2D-Karte bleibt nutzbar.');
}
function karte3dFolgen() {
  const pl = KARTE3D.platz, host = KARTE3D.host;
  if (!KARTE3D.aktiv || !host || !pl || !pl.isConnected) { KARTE3D.folge = null; return; }
  const r = pl.getBoundingClientRect();
  host.hidden = false;
  host.style.left = r.left + 'px'; host.style.top = r.top + 'px'; host.style.width = r.width + 'px'; host.style.height = r.height + 'px';
  KARTE_3D_ADAPTER.resize(r.width, r.height);
  KARTE3D.folge = requestAnimationFrame(karte3dFolgen);
}
function karteRendererVorRender(modul) {
  VIEW.karte.formEditor?.drag?.cancel();
  if (typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.vorRender(modul === 'karte' && VIEW.karte.reiter !== 'protokoll');
  if (KARTE_ST) { KARTE_ST.unmount(); KARTE_ST = null; }
  const K = VIEW.karte;
  const karteOffen = modul === 'karte' && K.reiter !== 'protokoll';
  if (!karteOffen || !K.ansicht3d) karte3dAktivSetzen(false);
  if ((!karteOffen || K.ansicht3d) && K.flug) { cancelAnimationFrame(K.flug); K.flug = null; }
}
function karteRendererNachRender() {
  const K = VIEW.karte;
  const aktiv = !!(STATE.ui.modul === 'karte' && K.reiter !== 'protokoll' && K.ansicht3d && KARTE3D.platz && KARTE3D.platz.isConnected);
  karte3dAktivSetzen(aktiv);
  if (aktiv) {
    if (KARTE3D.folge === null) karte3dFolgen();
    KARTE_3D_ADAPTER.setData();
  }
  if (typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.mount();
  karteEntwurfAnzeige();karteMessungAnzeige();
}
/* Die 3D-Seite lebt dauerhaft außerhalb des Moduls (fest am Seitenende) und wird über den Platzhalter in der Karte positioniert.
   Ein Neuaufbau des Moduls (Pin setzen, Messen, Ebenen) lädt sie so nicht neu; kein Weißblitz, die Kamera bleibt erhalten. */
function karte3dHost() {
  if (!KARTE3D.host) {
    const fr = h('iframe', { class: 'k-3d-frame', id: 'k-3d-frame', title: '3D-Ansicht der Lagekarte', src: 'karte3d.html?eingebettet=1' });
    const host = h('div', { class: 'k-3d-host', id: 'k-3d-host', hidden: true }, fr);
    document.body.appendChild(host);
    KARTE3D.host = host; KARTE3D.frame = fr;
  }
  return KARTE3D.host;
}
function karte3dRahmen() {
  if (!webglVorhanden()) return h('div', { class: 'k-3d k-3d-hinweis', id: 'k-3d-hinweis' },
    h('p', null, 'Die 3D-Ansicht benötigt Grafikbeschleunigung (WebGL). In diesem Fenster ist sie abgeschaltet.'),
    h('p', { class: 'dim' }, 'Der reguläre Start über START_TERMINAL.bat (Windows) bzw. START.sh (Linux) nutzt Grafikbeschleunigung.'));
  karte3dHost();
  const platz = h('div', { class: 'k-3d-platz' });
  KARTE3D.platz = platz;
  return platz;
}
if (typeof window !== 'undefined' && !window.__karte3dHoerer) {
  window.__karte3dHoerer = true;
  window.addEventListener('message', function (ev) {
    const fr = document.getElementById('k-3d-frame'); if (!fr || ev.source !== fr.contentWindow) return;
    if (karte3dNachrichtZulaessig(ev.data)) karte3dEingang(ev.data, fr);
  });
}
/* Nachrichten der 3D-Ansicht (eigene Funktion, damit sie ohne gerenderte 3D-Ansicht geprüft werden kann) */
function karte3dEingang(d, fr) {
  {
    if (d.typ === 'karte3d-bereit') {
      KARTE3D.bereit = true; KARTE3D.groesse = null;
      KARTE3D.fehlerOffen = null; KARTE3D.fehlerGemeldet = false;
      try {
        fr.contentWindow.postMessage({ typ: 'karte3d-aktiv', aktiv: KARTE3D.aktiv, sitzung: KARTE3D.sitzung }, '*');
        if (KARTE3D.aktiv) fr.contentWindow.postMessage(karte3dDaten(), '*');
      } catch (e) { /* ohne 3D */ }
    }
    else if (d.typ === 'karte3d-klick') karte3dKlick(d);
    else if (d.typ === 'karte3d-fehler') {
      if (typeof d.grund !== 'string' || !d.grund.trim()) return;
      const grund = d.grund.trim().slice(0, 200);
      if (KARTE3D.fehlerOffen !== grund) KARTE3D.fehlerGemeldet = false;
      KARTE3D.fehlerOffen = grund;
      karte3dFehlerAnzeigen();
    }
    else if (d.typ === 'karte3d-erholt') { KARTE3D.fehlerOffen = null; KARTE3D.fehlerGemeldet = false; }
    else if (d.typ === 'karte3d-nutzer-bewegt') { if (VIEW.karte.bezug) { VIEW.karte.bezug = null; karteStatusAkt(); } }   /* eigenes Ziehen in 3D: Rückfall auf die Kartenmitte */
    else if (d.typ === 'karte3d-kamera' && d.kamera) {
      karteKameraUebernehmen(d.kamera);
      karteStatusAkt();                                /* Kartenmitte und Wetter nachziehen; der Bezug bleibt, solange der Nutzer nicht gezogen hat */
    }
  }
}
/* Gemeinsame Klicksemantik (K1a): Renderer liefern echte [lat, lon] und Trefferkennungen.
   Persistente IDs, Dispatch-Aktionen und bisherige Moduspriorität bleiben unverändert.
   Keine Abhängigkeit von Bildschirmkoordinaten, DOM-Treffern oder Renderer-API; die bestehenden
   Anwendungsaktionen können die Oberfläche aktualisieren. neu ist der Redraw-Callback des Adapters. */
/* Gemeinsame Werkzeugwahl für die alte und neue Lagekarte. Die
   eigentliche Objektanlage/Messung bleibt im Klickvertrag. */
/* V2: reine Werkzeugzustände ohne Modul-/MapLibre-Neuaufbau aktualisieren. */
/* Shared, transient geometry editor; never part of STATE or PROFIL. */
function karteEntwurfVerwerfen(){if(VIEW.karte){const e=VIEW.karte.formEditor;VIEW.karte.formEditor=null;e?.drag?.cancel();}}
/* Clear the rendered preview even when the subsequent import is denied
   before its normal render path. */
function karteEntwurfVorDatenwechsel(){
  if(!VIEW.karte?.formEditor&&!VIEW.karte?.messErweitert)return;
  karteEntwurfVerwerfen();karteMessungVerwerfen();karteMessungAnzeige();
  if(STATE.ui.modul==='karte'&&!document.body.classList.contains('locked'))karteEntwurfAktualisieren();
}
/* One gesture = at most one undo record. The transient candidate is
   rendered during the drag, while the actual draft remains unchanged
   until pointerup. Pointer capture belongs to the surface, never a
   persistent object or a worker-rendered feature. */
function karteEntwurfDragFabrik(surface,{aktiv,akzeptiert,project,unproject}){
  let g=null,frame=null,clickBlock=false;
  const on=(typ,fn)=>surface.addEventListener(typ,fn,{capture:true,passive:false});
  const off=(typ,fn)=>surface.removeEventListener(typ,fn,true);
  const stop=ev=>{ev.preventDefault();ev.stopImmediatePropagation();};
  function position(ev){return [ev.clientX,ev.clientY];}
  function release(){
    if(frame!==null){cancelAnimationFrame(frame);frame=null;}
    const alt=g;g=null;
    if(!alt)return null;
    if(alt.e.drag===alt)alt.e.drag=null;
    try{if(surface.hasPointerCapture(alt.pointer))surface.releasePointerCapture(alt.pointer);}catch(ex){}
    return alt;
  }
  function cancel(redraw=false){
    const alt=release();
    if(alt&&redraw&&aktiv()&&karteEntwurfAktuell()===alt.e)karteEntwurfAktualisieren();
  }
  function candidate(ev){
    const alt=g;
    if(!alt||!aktiv()||karteEntwurfAktuell()!==alt.e||g!==alt||alt.e.draft!==alt.base||alt.e.busy)return false;
    const pos=position(ev),dx=pos[0]-g.start[0],dy=pos[1]-g.start[1];
    if(!g.moved&&Math.hypot(dx,dy)<3)return true;
    g.moved=true;
    const ll=unproject([g.origin[0]+dx,g.origin[1]+dy]);
    const r=KARTE_GEOMETRIE_ENTWURF.schritt(g.base,{art:'punkt',index:g.index,ll});
    g.candidate=r.ok?r.entwurf:null;
    return true;
  }
  function down(ev){
    if(g){stop(ev);return;}
    clickBlock=false;
    if(!aktiv()||!akzeptiert(ev)||ev.button!==0||ev.isPrimary===false||ev.pointerType!=='mouse')return;
    const e=karteEntwurfAktuell();if(!e||e.busy||e.drag||!e.draft.punkte.length)return;
    const start=position(ev);
    let index=-1,origin=null,dist=10;
    for(let i=0;i<e.draft.punkte.length;i++){
      const p=project(e.draft.punkte[i]);if(!p||!p.every(Number.isFinite))continue;
      const v=Math.hypot(p[0]-start[0],p[1]-start[1]);
      if(v<dist||(v===dist&&i===e.index)){dist=v;index=i;origin=p;}
    }
    if(index<0)return;
    try{surface.setPointerCapture(ev.pointerId);}catch(ex){return;}
    stop(ev);clickBlock=true;
    g={e,base:e.draft,index,origin,start,pointer:ev.pointerId,moved:false,candidate:null,cancel};
    e.drag=g;e.index=index;e.verschieben=false;e.fehler='';e.speicherDetail='';
    karteEntwurfAnzeige();
  }
  function move(ev){
    if(!g||ev.pointerId!==g.pointer)return;
    stop(ev);
    if(!candidate(ev)){cancel(true);return;}
    if(frame===null)frame=requestAnimationFrame(()=>{
      frame=null;const alt=g;if(alt&&aktiv()&&karteEntwurfAktuell()===alt.e&&g===alt)karteRendererDatenAktualisieren();
    });
  }
  function up(ev){
    if(!g||ev.pointerId!==g.pointer)return;
    stop(ev);const ok=candidate(ev),alt=release();
    if(!alt||!ok||karteEntwurfAktuell()!==alt.e)return;
    if(alt.moved&&alt.candidate)alt.e.draft=alt.candidate;
    if(alt.moved&&!alt.candidate)alt.e.fehler='Punkt außerhalb des zulässigen Kartenbereichs.';
    karteEntwurfAktualisieren();
  }
  function lost(ev){if(g&&ev.pointerId===g.pointer)cancel(true);}
  function click(ev){if(clickBlock){clickBlock=false;stop(ev);}}
  function blur(){cancel(true);}
  const wheel=ev=>{if(g)stop(ev);};
  const handlers=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',lost],['lostpointercapture',lost],['click',click],['wheel',wheel]];
  handlers.forEach(([typ,fn])=>on(typ,fn));window.addEventListener('blur',blur);
  return {cancel,dispose(){cancel();handlers.forEach(([typ,fn])=>off(typ,fn));window.removeEventListener('blur',blur);}};
}

function karteEntwurfGueltig(e){
  const K=VIEW.karte;
  if(!e||!APP_BEREIT||STATE.ui.modul!=='karte'||K.reiter==='protokoll'||K.pick||K.ansicht3d||document.body.classList.contains('locked')||Zugang.beendet()||Store.sperrgrund||K5_FREMDSTAND)return false;
  if(e.draft.art==='bearbeiten'){
    const z=zielZugang(e.draft.id);
    if(!z||z.art!=='zone'||z.gesperrt||(z.dossier&&(!entitaet(z.dossier)||dossierGesperrt(entitaet(z.dossier))))||K.ebenen.zonen===false||KARTE_GEOMETRIE_PROFIL.zoneRevision(z.objekt)!==e.draft.revision)return false;
  }
  return true;
}
function karteEntwurfAktuell(){
  const e=VIEW.karte.formEditor;
  if(e&&!karteEntwurfGueltig(e)){karteEntwurfVerwerfen();return null;}
  return e||null;
}
function karteEntwurfVorschau(){
  const e=karteEntwurfAktuell();return e?KARTE_GEOMETRIE_ENTWURF.vorschau(e.drag?.candidate||e.draft):null;
}
function karteEntwurfAktualisieren(){
  const K=VIEW.karte,svg=$('k-svg');
  if(svg)svg.classList.toggle('pick',!!(K.pick||K.pinSetzen||K.zoneSetzen||K.zugriffSetzen||K.formEditor));
  karteEntwurfAnzeige();karteRendererDatenAktualisieren();
}
function karteEntwurfStart(typ,id){
  const K=VIEW.karte;
  if(K.formEditor?.busy||K.formEditor?.drag||K.pick||K.ansicht3d||!Store.schreibenErlaubt()||!['geteilt','exklusiv'].includes(K5_SCHREIBZUGRIFF.modus))return false;
  let r;
  if(id){
    const z=zielZugang(id);if(!z||z.art!=='zone'||z.gesperrt)return false;
    r=KARTE_GEOMETRIE_ENTWURF.bearbeiten(z.objekt);
  }else r=KARTE_GEOMETRIE_ENTWURF.anlegen(typ);
  if(!r.ok){meldung(r.grund);return false;}
  const e={draft:r.entwurf,index:0,verschieben:false,busy:false,fehler:''};
  if(!karteEntwurfGueltig(e))return false;
  karteMessungVerwerfen();
  Object.assign(K,{formEditor:e,pinSetzen:false,zoneSetzen:false,zugriffSetzen:false,messen:false,messPts:[],mehr:[],mehrModus:false,auswahl:null,auswahlIdentitaet:null});
  if(!karteWerkzeugAktualisieren())renderModule();
  return true;
}
function karteEntwurfSchritt(e,a){
  if(karteEntwurfAktuell()!==e||e.busy||e.drag)return false;
  const r=KARTE_GEOMETRIE_ENTWURF.schritt(e.draft,a);
  e.speicherDetail='';
  if(r.ok){e.draft=r.entwurf;e.index=Math.min(e.index,Math.max(0,e.draft.punkte.length-1));e.fehler='';}
  else e.fehler=r.grund;
  karteEntwurfAktualisieren();return r.ok;
}
async function karteEntwurfSpeichern(e){
  if(karteEntwurfAktuell()!==e||e.busy||e.drag)return;
  const r=KARTE_GEOMETRIE_ENTWURF.auftrag(e.draft);
  if(!r.ok){e.fehler=r.grund;karteEntwurfAktualisieren();return;}
  e.busy=true;e.fehler='';e.speicherDetail='';karteEntwurfAnzeige();
  let erg;
  try{erg=await zoneGeometrieExklusiv(r.aktion,()=>VIEW.karte.formEditor===e&&karteEntwurfGueltig(e));}
  catch(ex){erg={ok:false,grund:'Speicherung nicht bestätigt; Speicherstand prüfen'};}
  // Successful publication may already have invalidated the old revision.
  if(erg.ok||erg.gespeichert){
    if(VIEW.karte.formEditor===e)karteEntwurfVerwerfen();
    meldung(erg.gespeichert?erg.grund:erg.status==='unveraendert'?'Geometrie unverändert.':'Geometrie gespeichert.');
  }else if(VIEW.karte.formEditor===e){e.busy=false;e.fehler=erg.grund||'Speicherung nicht bestätigt';e.speicherDetail=erg.speicherDetail||'';}
  else return;
  if(STATE.ui.modul==='karte'&&!document.body.classList.contains('locked')){
    if(!karteWerkzeugAktualisieren())renderModule();
  }
}
function karteEntwurfAbbrechen(){
  karteEntwurfVerwerfen();if(!karteWerkzeugAktualisieren())renderModule();
}
/* The editor itself may hold keyboard focus rather than the canvas.
   Scope Escape to the active card, before fullscreen/legacy shortcuts. */
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Escape'||ev.defaultPrevented||(!VIEW.karte?.formEditor&&!VIEW.karte?.messErweitert)||STATE.ui.modul!=='karte'||document.body.classList.contains('locked')||$('dlg')?.open||$('regie')?.open)return;
  if(!$('main')?.contains(ev.target)&&ev.target!==document.body)return;
  ev.preventDefault();ev.stopImmediatePropagation();
  if(VIEW.karte.formEditor)karteEntwurfAbbrechen();else {karteMessungVerwerfen();karteMessungAktualisieren();}
},true);
function karteEntwurfWahl(prefix){
  return h('select',{id:prefix+'-form-wahl','aria-label':'Neue Zone als Form entwerfen',disabled:!!(VIEW.karte.pick||VIEW.karte.ansicht3d||VIEW.karte.formEditor?.busy),onchange:ev=>{
    const typ=ev.target.value;ev.target.value='';
    if(typ&&!karteEntwurfStart(typ))meldung(k5EditorFremdhinweis()||'Geometriewerkzeug nicht verfügbar.');
  }},[['','Form entwerfen …'],['kreis','Kreis'],['rechteck','Rechteck'],['polygon','Polygon']].map(([value,label])=>h('option',{value},label)));
}
function karteEntwurfAnzeige(){
  const e=karteEntwurfAktuell(),K=VIEW.karte;
  for(const prefix of ['k','k-v2']){
    const slot=$(prefix+'-form-editor'),wahl=$(prefix+'-form-wahl');
    if(wahl){wahl.disabled=!!(K.pick||K.ansicht3d||e?.busy||e?.drag||Store.sperrgrund||K5_FREMDSTAND||!['geteilt','exklusiv'].includes(K5_SCHREIBZUGRIFF.modus));const hinweis=k5EditorFremdhinweis();if(hinweis)wahl.title=hinweis;else wahl.removeAttribute('title');}
    if(!slot)continue;
    slot.hidden=!e;
    if(!e){slot.replaceChildren();slot._formStand=null;continue;}
    const stand=[e,e.draft,e.index,e.verschieben,e.busy,e.fehler,!!e.drag,e.speicherDetail];
    if(slot._formStand?.every((v,i)=>v===stand[i]))continue;
    slot._formStand=stand;
    const d=e.draft,n=KARTE_GEOMETRIE_ENTWURF.pruefen(d),id=x=>prefix+'-form-'+x,gesperrt=e.busy||!!e.drag;
    const button=(key,label,fn,disabled=false)=>h('button',{id:id(key),type:'button',disabled:disabled||gesperrt,onclick:()=>{if(karteEntwurfAktuell()===e&&!gesperrt&&!e.drag&&!e.busy)fn();}},label);
    const pt=d.punkte[e.index],lat=h('input',{id:id('lat'),type:'number',step:'any',value:pt?pt[0]:'',disabled:gesperrt,'aria-label':'Breitengrad',style:'width:125px;'});
    const lon=h('input',{id:id('lon'),type:'number',step:'any',value:pt?pt[1]:'',disabled:gesperrt,'aria-label':'Längengrad',style:'width:125px;'});
    const radius=h('input',{id:id('radius'),type:'number',step:'any',min:1,max:1000000,value:d.radius??'',disabled:gesperrt,'aria-label':'Radius in Metern',style:'width:125px;'});
    const coords=()=>[lat.valueAsNumber,lon.valueAsNumber];
    slot.replaceChildren(
      h('strong',null,({kreis:'Kreis',rechteck:'Rechteck',polygon:'Polygon'})[d.typ]+' · '+(d.art==='bearbeiten'?'Geometrie bearbeiten':'Neue Zone')),
      h('p',{class:'note',id:id('status'),role:'status',title:e.fehler?e.speicherDetail||'':''},e.busy?'Speicherung läuft …':e.drag?'Punkt wird verschoben …':e.fehler||(!n.ok?n.grund:'Fläche: '+zoneMassText(n.masse.flaeche,true)+' · Umfang: '+zoneMassText(n.masse.umfang,false))),
      h('small',null,e.verschieben?'Nächster Kartenklick verschiebt den gewählten Punkt.':d.typ==='kreis'?'Mittelpunkt per Maus ziehen; Radius per Kartenklick oder Eingabe.':'Eckpunkte setzen, direkt mit der Maus ziehen oder Koordinaten eingeben.'),
      h('div',{class:'row',style:'flex-wrap:wrap;gap:6px;'},
        h('select',{id:id('punkt'),'aria-label':'Bearbeitungspunkt',value:String(e.index),disabled:gesperrt,onchange:ev=>{e.index=Number(ev.target.value);e.verschieben=false;karteEntwurfAnzeige();}},(d.punkte.length?d.punkte:[null]).map((x,i)=>h('option',{value:String(i)},d.typ==='kreis'?'Mittelpunkt':'Punkt '+(i+1)))),
        lat,lon,button('anwenden','Punkt übernehmen',()=>karteEntwurfSchritt(e,{art:'punkt',index:e.index,ll:coords()})),
        button('hinzu','Punkt hinzufügen',()=>karteEntwurfSchritt(e,{art:'punkt',index:d.punkte.length,ll:coords()}),d.punkte.length>=(d.typ==='kreis'?1:d.typ==='rechteck'?2:256)),
        button('verschieben',e.verschieben?'Verschieben aktiv':'Auf Karte verschieben',()=>{e.verschieben=!e.verschieben;karteEntwurfAnzeige();},!pt),
        button('entfernen','Punkt entfernen',()=>karteEntwurfSchritt(e,{art:'entfernen',index:e.index}),!pt)),
      d.typ==='kreis'?h('div',{class:'row'},radius,button('radius-anwenden','Radius übernehmen',()=>karteEntwurfSchritt(e,{art:'radius',radius:radius.valueAsNumber}))):null,
      h('div',{class:'row',style:'flex-wrap:wrap;gap:6px;'},
        button('undo','Rückgängig',()=>karteEntwurfSchritt(e,{art:'zurueck'}),!d.verlauf.length),
        button('save','Speichern',()=>karteEntwurfSpeichern(e),!n.ok),
        h('button',{id:id('cancel'),type:'button',onclick:()=>{if(VIEW.karte.formEditor===e)karteEntwurfAbbrechen();}},'Abbrechen')));
  }
}
function karteWerkzeugAktualisieren() {
  if (typeof KARTE_V2_DEV === 'undefined' || !KARTE_V2_DEV.adapter() || karteAuftragsansicht()) return false;
  const K = VIEW.karte, svg = $('k-svg');
  if (svg) {
    svg.classList.toggle('pick', !!(K.pick || K.pinSetzen || K.zoneSetzen || K.zugriffSetzen || K.formEditor));
    svg.classList.toggle('messen', !!K.messen);
  }
  [
    ['k-pin-neu', K.pinSetzen, K.pinSetzen ? 'Pin: auf Karte klicken' : 'Pin setzen'],
    ['k-ozone-neu', K.zoneSetzen === 'eigen', K.zoneSetzen === 'eigen' ? 'Zone: auf Karte klicken' : 'Zone markieren'],
    ['k-messen', K.messen, K.messen ? 'Messen beenden' : K.messPts.length ? 'Messung löschen' : 'Messen']
  ].forEach(function (x) {
    const b = $(x[0]); if (!b) return;
    b.classList.toggle('aktiv', !!x[1]); b.setAttribute('aria-pressed', String(!!x[1])); b.textContent = x[2];
  });
  if(typeof karteEntwurfAnzeige==='function')karteEntwurfAnzeige(); karteRendererDatenAktualisieren(); karteAuswahlAnzeige();
  return true;
}
/* Narrow in-place path after a successfully dispatched ordinary creation.
   Legacy navigation, draft placement and mission UI retain full rendering. */
function karteAnlageAktualisieren(action) {
  const K = VIEW.karte;
  if (STATE.ui.modul !== 'karte' || K.reiter === 'protokoll' || K.pick ||
      karteAuftragsansicht() || !karteGemeinsamePaneele() ||
      typeof KARTE_V2_DEV === 'undefined' || !KARTE_V2_DEV.adapter()?.ready()) return false;
  if (action.type === 'OZONE_STAND') {
    if (K.auswahl !== action.id || !kartePanelObjekt(action.id,karteAuswahlSchluessel())) return false;
  } else {
    K.auswahlIdentitaet = null; K.popupVersatz = null; K.mehr = []; K.mehrModus = false;
  }
  return karteWerkzeugAktualisieren();
}
/* Only the confirmed inspector deletion may use this narrow post-dispatch
   path. It must not bypass persistence, protection or case-link cleanup. */
function karteLoeschungAktualisieren(action) {
  const K=VIEW.karte;
  if(!['PIN_ENTFERNT','OZONE_ENTFERNT'].includes(action.type)||STATE.ui.modul!=='karte'||K.reiter==='protokoll'||K.pick||K.auswahl||
     karteAuftragsansicht()||!karteGemeinsamePaneele()||typeof KARTE_V2_DEV==='undefined'||!KARTE_V2_DEV.adapter()?.ready()||
     (action.type==='PIN_ENTFERNT'?(PROFIL.pins||[]):(PROFIL.zonen||[])).some(p=>p.id===action.id))return false;
  K.auswahlIdentitaet=null;K.popupVersatz=null;K.mehr=[];K.mehrModus=false;
  if(K.bezug===action.id){K.bezug=null;K.bezugRenderKey=null;}
  if(!karteWerkzeugAktualisieren())return false;
  // The old complete render also recreated this async export control.
  // Replace only that control, so orphan counts and confirmation stay fresh.
  const exportKnopf=$('k-export-verwaist-leiste');
  if(exportKnopf)exportKnopf.replaceWith(kartenExportVerwaistKnopf('k-export-verwaist-leiste'));
  // The temporary comparison SVG has its own independent search results.
  const suche=$('k-suche');if(suche&&suche.value)suche.dispatchEvent(new Event('input'));
  return true;
}
function karteWerkzeugWaehlen(art) {
  const K = VIEW.karte;
  if(K.formEditor)karteEntwurfVerwerfen();
  if(K.messErweitert)karteMessungVerwerfen();
  if (art === 'pin') {
    K.pinSetzen = !K.pinSetzen; K.zoneSetzen = false; K.zugriffSetzen = false; K.messen = false; K.messPts = [];
  } else if (art === 'zone') {
    K.zoneSetzen = K.zoneSetzen === 'eigen' ? false : 'eigen'; K.pinSetzen = false; K.zugriffSetzen = false; K.messen = false; K.messPts = [];
  } else if (art === 'messen') {
    if (K.messen || K.messPts.length) { K.messen = false; K.messPts = []; }
    else { K.messen = true; K.auswahl = null; K.pinSetzen=false; K.zoneSetzen=false; K.zugriffSetzen=false; }
  } else return;
  if (!karteWerkzeugAktualisieren()) renderModule();
}
function karteKlickVerarbeiten(eingabe, neu) {
  const K = VIEW.karte, ll = eingabe.ll;
  if (!Array.isArray(ll) || ll.length !== 2 || !ll.every(Number.isFinite)) return;
  if(K.pick&&K.formEditor)karteEntwurfVerwerfen();
  if(K.pick&&K.messErweitert)karteMessungVerwerfen();
  if (K.pick === 'CI-AUS') {                                          /* Ausweichort für den Check-in */
    K.pick = null;
    VIEW.draft['aw-koord'] = ll[0].toFixed(5) + ', ' + ll[1].toFixed(5);
    dispatch({ type: 'NAVIGATION', modul: 'profil' });
    renderModule();
    return;
  }
  if (typeof K.pick === 'string' && K.pick.indexOf('SI:') === 0) {      /* Sichtung platzieren: Entwurfs-Pin zum Dossier */
    const eid = K.pick.slice(3), de = entitaet(eid);
    if(PROFIL.v===3){
      const pick=K.pick;
      if(!de||dossierGesperrt(de))return;
      return v3AktionDanach({type:'PIN_ANGELEGT',ll,name:sichtungsPinName(),dossier:eid,notiz:''},
        ()=>STATE.ui.modul==='karte'&&K.pick===pick&&!!entitaet(eid)&&!dossierGesperrt(entitaet(eid)),()=>{K.pick=null;renderModule();});
    }
    K.pick = null;
    if (de && (typeof dossierGesperrt !== 'function' || !dossierGesperrt(de))) {
      dispatch({ type: 'PIN_ANGELEGT', ll: ll, name: sichtungsPinName(), dossier: de.id, notiz: '' });
    }
    renderModule();
    return;
  }
  if (typeof K.pick === 'string' && K.pick.startsWith('X:')) {
    const id = K.pick.slice(2);
    if(PROFIL.v===3)return xPinSetzen(id,ll);
    K.pick = null;
    xPinSetzen(id, ll);
    return;
  }
  if (K.pick) {                                                      /* Position für ein Dossier festlegen */
    const id = K.pick;
    if(PROFIL.v===3)return v3AktionDanach({type:id.startsWith('AO-')?'AUSGANG_ORT':id.startsWith('ZP-')?'ZUGRIFF_ORT':'DOSSIER_ORT',id,ll},
      ()=>STATE.ui.modul==='karte'&&K.pick===id,()=>{K.pick=null;K.auswahl=id;renderModule();});
    K.pick = null;
    dispatch({ type: id.indexOf('AO-') === 0 ? 'AUSGANG_ORT' : id.indexOf('ZP-') === 0 ? 'ZUGRIFF_ORT' : 'DOSSIER_ORT', id: id, ll: ll });
    K.auswahl = id;
    renderModule();
    return;
  }
  if(K.formEditor){
    const e=karteEntwurfAktuell();
    if(e&&!e.busy&&!e.drag){const a=e.verschieben?{art:'punkt',index:e.index,ll}:{art:'klick',ll};e.verschieben=false;karteEntwurfSchritt(e,a);}
    else if(!e)karteEntwurfAktualisieren();
    return;
  }
  if(K.messErweitert&&!K.messErweitert.messung.fertig){
    const e=karteMessungAktuell();if(e)karteMessungKlick(e,eingabe);else karteMessungAktualisieren();return;
  }
  const t = eingabe.markerId, vt = !t && eingabe.kanteId;
  if (K.zugriffSetzen && !K.messen) {                              /* Zugriffspunkte markieren: bleibt aktiv, bis es beendet wird */
    dispatch({ type: 'ZONE_ANGELEGT', art: 'zugriff', ll: ll });
    renderModule();
    return;
  }
  if (K.pinSetzen && !K.messen) {                                  /* Pin setzen: einmalig */
    K.pinSetzen = false;
    dispatch({ type: 'PIN_ANGELEGT', ll: ll }, {karteAnlage:true});
    return;
  }
  if (K.zoneSetzen) {                                              /* Zone markieren: einmalig, danach normales Verhalten */
    const eigen = K.zoneSetzen === 'eigen';
    K.zoneSetzen = false;
    dispatch({ type: eigen ? 'OZONE_ANGELEGT' : 'ZONE_ANGELEGT', ll: ll }, {karteAnlage:eigen});
    return;
  }
  const zt = !t && !vt && eingabe.zoneId;
  if (zt && !K.messen) {
    const zid = zt;
    const zo = karteZoneFinden(zid), vorher = K.auswahl ? karteZoneFinden(K.auswahl) : null;
    if (!zo || (K.ebenen && K.ebenen.zonen === false)) return;  /* veralteter/ausgeblendeter Renderer-Treffer */
    /* Mehrfachbearbeitung gilt nur für Zonen des Auftrags; eigene Zonen werden einzeln bearbeitet */
    if ((eingabe.mehr || K.mehrModus) && !(zo && zo.profil)) {   /* Mehrfachauswahl: Zone zur Auswahl hinzufügen oder entfernen */
      K.mehr = K.mehr || [];
      if (!K.mehr.length && K.auswahl && K.auswahl !== zid && vorher && !vorher.profil) K.mehr.push(K.auswahl);   /* die bisher gewählte Zone zählt mit */
      const i = K.mehr.indexOf(zid); if (i >= 0) K.mehr.splice(i, 1); else K.mehr.push(zid);
      K.auswahl = null; delete VIEW.draft['mz-weg'];
      karteAuswahlAnzeige(); neu();
      return;
    }
    karteWaehlen(zid, false); return;
  }
  if (K.messen) {                                                  /* Messwerkzeug: Punkte setzen, an Markierungen einrasten */
    const mk = t ? karteMarkerFinden(t, eingabe.markerKey) : null;
    if (t && eingabe.markerKey && !mk) return;
    const messLl = mk ? mk.ll : ll;
    K.messPts = (K.messPts.length >= 2 ? [] : K.messPts).concat([messLl]);
    if (K.messPts.length >= 2) { K.messen = false; if (!karteWerkzeugAktualisieren()) renderModule(); return; }      /* Messung ist einmalig: danach arbeiten Markierungen und Popups wieder normal */
    neu();
    return;
  }
  karteWaehlen(t || vt || null, false, t ? eingabe.markerKey : null);
}
function karteSteuerung(svg) {
  const K = VIEW.karte;
  let entfernt = false, ausstehend = false, frame = null;
  const hoerer = [];
  const aktiv = function () { return !entfernt && svg.isConnected !== false; };
  const on = function (name, fn, option) {
    const handler = function (ev) { if (aktiv()) fn(ev); };
    hoerer.push([name, handler, option]); svg.addEventListener(name, handler, option);
  };
  const neu = function () {
    if (!aktiv() || ausstehend) return;
    ausstehend = true; frame = requestAnimationFrame(function () { frame = null; ausstehend = false; if (aktiv()) zeichneKarte(svg); });
  };   /* höchstens ein Neuzeichnen je Bild */
  const unmount = function () {
    if (entfernt) return;
    entfernt = true;
    formDrag?.dispose();
    if (frame !== null && frame !== undefined) cancelAnimationFrame(frame);
    frame = null; ausstehend = false; zug = null;
    hoerer.forEach(function (x) { svg.removeEventListener(x[0], x[1], x[2]); }); hoerer.length = 0;
  };
  const zoomUm = function (dz, cx, cy) {
    if (!aktiv()) return;
    const P = karteProj(), gl = P.lon(cx), gb = P.lat(cy);
    K.zoom = Math.max(1.6, Math.min(19, K.zoom + dz));
    const Wd = 256 * Math.pow(2, K.zoom);
    K.lon = gl - (cx - KW / 2) / Wd * 360;
    K.lat = Math.max(-80, Math.min(80, mercInv(merc(gb) + (cy - KH / 2) * 2 * Math.PI / Wd)));
    if (typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.kameraSetzen(K.lat,K.lon,K.zoom);
    neu();
  };
  const koordUm = function (ev) {
    const r = svg.getBoundingClientRect();
    return [(ev.clientX - r.left) * KW / r.width, (ev.clientY - r.top) * KH / r.height];
  };
  let zug = null;
  // Mouse-only handles. Convert screen coordinates using the current SVG
  // viewBox and nearest world copy. Ordinary pan/click listeners stay intact.
  const formDrag=typeof karteEntwurfDragFabrik==='function'?karteEntwurfDragFabrik(svg,{
    aktiv,akzeptiert:()=>true,
    project:ll=>{const P=karteProj(),lon=ll[1]+360*Math.round((P.lon(KW/2)-ll[1])/360);return karteEntwurfSVGKoordinaten(svg,[P.px(lon),P.py(ll[0])],false);},
    unproject:xy=>{const P=karteProj(),v=karteEntwurfSVGKoordinaten(svg,xy,true);if(!v||v[0]<0||v[0]>KW||v[1]<0||v[1]>KH)return null;const lon=P.lon(v[0]);return [P.lat(v[1]),lon>=-180&&lon<=180?lon:((lon+180)%360+360)%360-180];}
  }):null;
  on('wheel', function (ev) { ev.preventDefault(); const c = koordUm(ev); zoomUm(ev.deltaY < 0 ? 0.5 : -0.5, c[0], c[1]); }, { passive: false });
  on('pointerdown', function (ev) {
    if (ev.button > 0) return;
    zug = { x: ev.clientX, y: ev.clientY, bewegt: false, ziel: ev.target };
    try { svg.setPointerCapture(ev.pointerId); } catch (e) { /* ohne Capture */ }
  });
  on('pointermove', function (ev) {
    if (!zug) return;
    const r = svg.getBoundingClientRect(), f = KW / r.width, dx = (ev.clientX - zug.x) * f, dy = (ev.clientY - zug.y) * f;
    if (!zug.bewegt && Math.abs(dx) + Math.abs(dy) < 4) return;
    zug.bewegt = true; zug.x = ev.clientX; zug.y = ev.clientY;
    if (K.bezug) { K.bezug = null; karteStatusAkt(); }          /* eigenes Verschieben: die Box fällt auf die Kartenmitte zurück (die Zentrieranimation löst das nicht aus) */
    const Wd = 256 * Math.pow(2, K.zoom);
    K.lon -= dx / Wd * 360; K.lat = Math.max(-80, Math.min(80, mercInv(merc(K.lat) + dy * 2 * Math.PI / Wd)));
    neu();
  });
  /* SVG-Adapter: DOM-Treffer und Bildschirmkoordinaten in das gemeinsame Klickformat übersetzen. */
  const klickGeo = function (eingabe, redraw) { if (aktiv()) karteKlickVerarbeiten(eingabe, redraw || neu); };
  const klick = function (ev) {
    if (!aktiv()) return;
    const praezise=!!(K.formEditor||(K.messErweitert&&!K.messErweitert.messung.fertig));
    const c=praezise?karteEntwurfSVGKoordinaten(svg,[ev.clientX,ev.clientY],true):koordUm(ev),P=karteProj();
    if(!c||(praezise&&(c[0]<0||c[0]>KW||c[1]<0||c[1]>KH)))return;
    const lon=P.lon(c[0]),ll=[P.lat(c[1]),praezise&&(lon<-180||lon>180)?((lon+180)%360+360)%360-180:lon];
    const t = ev.target && ev.target.closest ? ev.target.closest('.k-marker') : null;
    const vt = !t && ev.target && ev.target.closest ? ev.target.closest('.k-verbg') : null;
    const zt = !t && !vt && ev.target && ev.target.closest ? ev.target.closest('.k-zone') : null;
    klickGeo({ ll, markerId: t ? t.getAttribute('data-id') : null, markerKey: t ? t.getAttribute('data-render-key') : null,
      kanteId: vt ? vt.getAttribute('data-vid') : null, zoneId: zt ? zt.getAttribute('data-id') : null,
      mehr: !!(ev.shiftKey || ev.ctrlKey || ev.metaKey) });
  };
  const tip = function (ev, id, key) {
    const box = $('k-tip'); if (!box) return;
    if (!id) { box.hidden = true; return; }
    const m = karteMarkerFinden(id, key);
    if (!m) { box.hidden = true; return; }
    const wrap = svg.parentNode.getBoundingClientRect();
    box.textContent = m.name + (m.kat === 'sichtung' ? '' : m.entitaet ? ' · ' + (entitaet(m.id) ? entitaet(m.id).typ : '') : '');
    box.hidden = false; box.style.left = (ev.clientX - wrap.left + 14) + 'px'; box.style.top = (ev.clientY - wrap.top + 12) + 'px';
  };
  on('pointerover', function (ev) {
    if (zug) return;
    const t = ev.target && ev.target.closest ? ev.target.closest('.k-marker') : null;
    if (t) { karteFokus(svg, t.getAttribute('data-id'), t.getAttribute('data-render-key')); tip(ev, t.getAttribute('data-id'), t.getAttribute('data-render-key')); }
  });
  on('pointerout', function (ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest('.k-marker') : null;
    if (t) { karteFokus(svg, null); tip(ev, null); }
  });
  on('pointermove', function (ev) {
    const t = ev.target && ev.target.closest ? ev.target.closest('.k-marker') : null;
    if (t && !zug) tip(ev, t.getAttribute('data-id'), t.getAttribute('data-render-key'));
  });
  on('pointerup', function (ev) {
    const z = zug; zug = null;
    if (z && !z.bewegt) klick({ target: z.ziel, clientX: ev.clientX, clientY: ev.clientY, shiftKey: ev.shiftKey, ctrlKey: ev.ctrlKey, metaKey: ev.metaKey });
    else if (z && typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.kameraSetzen(K.lat,K.lon,K.zoom);
  });
  on('pointercancel', function () {
    const z=zug;zug=null;
    if(z?.bewegt && typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.kameraSetzen(K.lat,K.lon,K.zoom);
  });
  on('dblclick', function (ev) { if (K.pick||K.formEditor||(K.messErweitert&&!K.messErweitert.messung.fertig)) return; const c = koordUm(ev); zoomUm(1, c[0], c[1]); });
  on('keydown', function (ev) {
    if(ev.key==='Escape'&&K.formEditor){ev.preventDefault?.();karteEntwurfAbbrechen();return;}
    if(ev.key==='Escape'&&K.messErweitert){ev.preventDefault?.();karteMessungVerwerfen();karteMessungAktualisieren();return;}
    if (ev.key === 'Escape' && (K.messen || K.pick || K.pinSetzen || K.zoneSetzen || K.zugriffSetzen || (K.mehr && K.mehr.length) || K.mehrModus)) { K.pinSetzen = false; K.messen = false; K.messPts = []; K.pick = null; K.zoneSetzen = false; K.zugriffSetzen = false; K.mehr = []; K.mehrModus = false; K.auswahl = null; renderModule(); return; }
    const t = ev.target && ev.target.closest ? ev.target.closest('.k-marker') : null;
    if (t && (ev.key === 'Enter' || ev.key === ' ')) { ev.preventDefault(); klick({ target: t, clientX: 0, clientY: 0 }); }
  });
  return { art: 'svg', aktiv: aktiv, unmount: unmount,
    setData: function (modell) { if (aktiv()) zeichneKarte(svg, modell); },
    /* SVG-Stil wird aus VIEW.karte gelesen, kein zweiter Konfigurationsbestand. */
    setStyle: neu,
    camera: function () { return { center: [K.lon, K.lat], zoom: K.zoom, pitch: 0, bearing: 0 }; },
    project: function (ll) { const P = karteProj(); return [P.px(ll[1]), P.py(ll[0])]; },
    unproject: function (xy) { const P = karteProj(); return [P.lat(xy[1]), P.lon(xy[0])]; },
    zoom: function (dz) { zoomUm(dz, KW / 2, KH / 2); }, neu: neu, klick: klick, klickGeo: klickGeo };
}
/* =====================================================================
   KARTENPROTOKOLL: Reiter neben der Lagekarte. Erfasst Vorgänge mit Kartenbezug (Sichtungen, Zonen, Pins, Zugriffspunkte, Positionen,
   Ausgangsorte), nicht aber Mausbewegungen, Zoom oder Auswahl. Verfall nach Wahl: 24, 48, 72 Stunden oder nie (Voreinstellung nie).
   Der Verfall entfernt nur Protokolleinträge, nie die Sichtungen, Zonen oder Pins selbst. Liegt im Profil und überlebt das Zurücksetzen.
   ===================================================================== */
function kartenProtokollLeerbestand(){return { frist: 0, eintraege: [], seq: 0 };}
PROFIL.kartenProtokoll = Object.assign(kartenProtokollLeerbestand(), PROFIL.kartenProtokoll || {});
PROFIL.kartenProtokoll.eintraege = Array.isArray(PROFIL.kartenProtokoll.eintraege) ? PROFIL.kartenProtokoll.eintraege : [];
PROFIL_AKTIONEN.KARTENPROTOKOLL_FRIST = 1; PROFIL_AKTIONEN.KARTENPROTOKOLL_LEEREN = 1;
const KP_FRISTEN = [[24, '24 Stunden'], [48, '48 Stunden'], [72, '72 Stunden'], [0, 'nie']];
const KP_ARTEN = ['Sichtung', 'Zone', 'Pin', 'Zugriffspunkt', 'Position', 'Ausgangsort'];
/* Ausdrücklich gekennzeichnete Aktionen: nur Eingaben und Änderungen der Person, nie simulierte Meldungen (Handler, Zonenereignisse),
   nie Missionsvorgänge. Entscheidend ist der Aktionstyp, nicht der Anzeigetext; "leicht" markierte Änderungen zählen mit. */
const KP_AKTIONEN = {
  SICHTUNG_HINZU: 'Sichtung', SICHTUNG_ENTFERNT: 'Sichtung', SICHTUNG_BEWERTET: 'Sichtung',
  PIN_ANGELEGT: 'Pin', PIN_GEAENDERT: 'Pin', PIN_ENTFERNT: 'Pin',
  ZONE_ANGELEGT: 'Zone', ZONE_GEAENDERT: 'Zone', ZONEN_MEHRFACH: 'Zone', ZONE_URTEIL: 'Zone', ZONE_ENTFERNT: 'Zone',
  OZONE_ANGELEGT: 'Zone', OZONE_GEAENDERT: 'Zone', OZONE_STAND: 'Zone', OZONE_UNTERLAGE: 'Zone', OZONE_ENTFERNT: 'Zone',
  DOSSIER_ORT: 'Position',
  AUSGANG_ANGELEGT: 'Ausgangsort', AUSGANG_GELOESCHT: 'Ausgangsort', AUSGANG_ORT: 'Ausgangsort'
};
function kpArt(typ, aktion) {
  const art = KP_AKTIONEN[typ];
  if (!art) return null;
  return art === 'Zone' && /Zugriffspunkt/.test(String(aktion || '')) ? 'Zugriffspunkt' : art;   /* Unterart nur zur Anzeige */
}
/* entfernt abgelaufene Einträge; liefert die Zahl der entfernten */
function kpVerfall(frist, nur, profil=PROFIL, zeit=Date.now()) {
  const P = profil.kartenProtokoll, f = frist === undefined ? P.frist : frist;
  if (!f) return 0;
  const grenze = zeit - f * 3600000, weg = P.eintraege.filter(function (x) { return Date.parse(x.t) < grenze; }).length;
  if (!nur && weg) P.eintraege = P.eintraege.filter(function (x) { return Date.parse(x.t) >= grenze; });
  return weg;
}
/* wird von dispatch für jeden Protokolleintrag aufgerufen; true, wenn das Kartenprotokoll sich geändert hat */
/* Historical zone log display policy. New entries carry the event-time
   dossier(s); legacy entries cannot prove that origin. With any locked
   dossier, unknown-origin zone details are conservatively withheld.
   Raw audit entries remain intact. This is UI access control, not crypto. */
function zonenProtokollGesperrt(x){
  const b=x?.zonenSchutz, id=typeof b?.id==='string'?b.id:x?.objekt;
  const zone=typeof id==='string'&&/^ZO-\d{3,15}$/.test(id);
  const legacy=x?.modul==='Karte'&&/^(Zone (angelegt|geändert|entfernt)|Stand der Zone aktualisiert|Unterlage (gelöst|verknüpft))$/.test(x.aktion);
  if(!zone&&!legacy&&!b)return false;
  const gesperrt=PROFIL.gesperrt||[];
  if(!gesperrt.length)return false;
  if(zone&&zoneGesperrt((PROFIL.zonen||[]).find(z=>z.id===id)))return true;
  if(!zone||!b||b.id!==id||!Array.isArray(b.dossiers)||!b.dossiers.every(v=>typeof v==='string'&&/^[POL]-\d{4,15}$/.test(v)))return true;
  return b.dossiers.some(v=>gesperrt.includes(v));
}
function kartenProtokollErfassen(eintrag, ereignis, typ, profil=PROFIL) {
  if (eintrag.modul === 'Mission') return false;
  const art = kpArt(typ, eintrag.aktion);
  if (!art) return false;
  const P = profil.kartenProtokoll; P.seq += 1;
  const ein = { id: 'KP-' + p3(P.seq), t: eintrag.t, art: art, aktion: eintrag.aktion, text: eintrag.detail || '' };
  if (ereignis && typeof ereignis.objekt === 'string' && ereignis.objekt) { ein.objekt = ereignis.objekt; ein.objektName = String(ereignis.objektName || ereignis.objekt).slice(0, 60); }   /* Bezug zum Objekt (Zone, Pin) für den Filter */
  if(ereignis?.zonenSchutz)ein.zonenSchutz=ereignis.zonenSchutz;
  P.eintraege.push(ein);
  kpVerfall(undefined,false,profil);
  return true;
}
/* räumt abgelaufene Einträge auf und speichert, wenn tatsächlich etwas entfernt wurde */
let KP_V3_VERFALL_GEPLANT=false;
function kpAufraeumen() {
  if(V3_MIGRATION_AKTIV)return 0;
  if(PROFIL.v===3){
    if(!KP_V3_VERFALL_GEPLANT&&kpVerfall(undefined,true)&&bildSchreibFreigabe()){
      KP_V3_VERFALL_GEPLANT=true;
      const epoche=BILD_SCHREIB_EPOCHE;
      queueMicrotask(async()=>{
        try{if(epoche===BILD_SCHREIB_EPOCHE&&bildSchreibFreigabe()&&!BILD_SCHREIB_AKTIV)await dispatch({type:'KARTENPROTOKOLL_VERFALL'});}
        finally{KP_V3_VERFALL_GEPLANT=false;}
      });
    }
    return 0;
  }
  const n = kpVerfall();
  if (n) profilSpeichern();
  return n;
}
/* Beim Laden: abgelaufene Einträge entfernen und nur das Protokoll im gespeicherten Profil nachziehen. profilSpeichern() ist hier
   nicht zulässig, weil es den Stand der Dossiers aus STATE übernähme, bevor die Anwendung gestartet ist. */
if (PROFIL.v!==3 && kpVerfall() && Store.schreibenErlaubt()) {
  try {
    const roh = window.localStorage.getItem(PROFIL_KEY), o = roh ? JSON.parse(roh) : null;
    if (o && o.v === PROFIL.v && (o.v === 1 || (o.v === 2 && K5_SCHREIBZUGRIFF.exklusiv && KARTE_GEOMETRIE_PROFIL.vorbereiten(o,{v2:true}).ok))) {
      o.kartenProtokoll = PROFIL.kartenProtokoll;
      window.localStorage.setItem(PROFIL_KEY, JSON.stringify(o));
    }
  } catch (ex) { /* bleibt im Arbeitsspeicher; die nächste Speicherung zieht es nach */ }
}
ACTIONS.KARTENPROTOKOLL_FRIST = function (a,st=STATE,pr=PROFIL,zeit=nowIso()) {
  const f = Number(a.stunden), P = pr.kartenProtokoll;
  if (!KP_FRISTEN.some(function (x) { return x[0] === f; }) || f === P.frist) return null;
  const alt = P.frist; P.frist = f; const weg = kpVerfall(undefined,false,pr,Date.parse(zeit));
  return { modul: 'Karte', aktion: 'Protokollfrist geändert', detail: (alt ? alt + ' h' : 'nie') + ' → ' + (f ? f + ' h' : 'nie') + (weg ? '; ' + weg + ' abgelaufene Einträge entfernt' : '') };
};
ACTIONS.KARTENPROTOKOLL_LEEREN = function (a,st=STATE,pr=PROFIL) {
  const P = pr.kartenProtokoll, n = P.eintraege.length;
  if (!n) return null;
  P.eintraege = [];
  return { modul: 'Karte', aktion: 'Protokoll geleert', detail: n + ' Einträge des Kartenprotokolls entfernt' };
};
ACTIONS.KARTENPROTOKOLL_VERFALL=function(a,st=STATE,pr=PROFIL,zeit=nowIso()){
  if(pr.v!==3||pr===PROFIL)return null;
  const n=kpVerfall(undefined,false,pr,Date.parse(zeit));
  return n?{modul:'Karte',aktion:'Protokollverfall',detail:n+' abgelaufene Einträge entfernt'}:null;
};
function kartenProtokollReiterText() {
  return 'Protokoll (' + (PROFIL.kartenProtokoll?.eintraege?.length || 0) + ')';
}
function kartenProtokollReiterAktualisieren() {
  const b = $('ktab-protokoll');
  if (b) b.textContent = kartenProtokollReiterText();
}
function kartenReiter(aktiv) {
  kpAufraeumen();
  return h('div', { class: 'reiterleiste', role: 'tablist', 'aria-label': 'Bereiche der Karte' },
    [['karte', 'Lagekarte'], ['protokoll', kartenProtokollReiterText()]].map(function (x) {
      return h('button', { type: 'button', role: 'tab', id: 'ktab-' + x[0], 'aria-selected': aktiv === x[0] ? 'true' : 'false', class: aktiv === x[0] ? 'reiter on' : 'reiter', onclick: function () { if (x[0] === 'protokoll' && typeof KARTE_V2_DEV !== 'undefined') KARTE_V2_DEV.modulVerlassen(); VIEW.karte.reiter = x[0]; renderModule(); } }, x[1]);
    }));
}
function kartenProtokollAnsicht() {
  const P = PROFIL.kartenProtokoll, K = VIEW.karte, filter = KP_ARTEN.indexOf(K.kpFilter) >= 0 ? K.kpFilter : '';
  kpAufraeumen();
  /* Anzeigename: aktueller Name des Objekts, solange es besteht, sonst der beim Eintrag festgehaltene */
  const gesperrt = function (x) {
    return pinGesperrt((PROFIL.pins||[]).find(y=>y.id===x.objekt))||zonenProtokollGesperrt(x);
  };
  const objName = function (x) { const z = (PROFIL.zonen || []).find(function (y) { return y.id === x.objekt; }), pn = (PROFIL.pins || []).find(function (y) { return y.id === x.objekt; }); return gesperrt(x) ? x.objekt : (z || pn || {}).name || x.objektName || x.objekt; };
  const objekte = {}; P.eintraege.forEach(function (x) { if (x.objekt) objekte[x.objekt] = objName(x); });
  // An old hidden event must not reintroduce its name via a later row.
  P.eintraege.forEach(x=>{if(x.objekt&&gesperrt(x))objekte[x.objekt]=x.objekt;});
  const objFilter = K.kpObjekt && objekte[K.kpObjekt] ? K.kpObjekt : '';
  const liste = P.eintraege.filter(function (x) { return (!filter || x.art === filter) && (!objFilter || x.objekt === objFilter); }).slice().sort(function (a, b) { return Date.parse(b.t) - Date.parse(a.t); });
  return panel('Kartenprotokoll', [h('span', { class: 'badge' }, String(liste.length))],
    h('p', { class: 'note pad' }, 'Vorgänge mit Kartenbezug: Sichtungen, Zonen, Pins, Zugriffspunkte, Kartenpositionen und Ausgangsorte. Mausbewegungen, Zoom und Auswahl werden nicht erfasst. Der Verfall entfernt nur den Protokolleintrag, nicht die Sichtung, Zone oder den Pin selbst.'),
    h('div', { class: 'row pad' },
      h('label', { for: 'kp-frist' }, 'Verfall nach'),
      h('select', { id: 'kp-frist', 'aria-label': 'Verfall der Protokolleinträge', onchange: function (ev) {
        const f = Number(ev.target.value), weg = f ? kpVerfall(f, true) : 0;
        if (weg) { renderModule(); bestaetigen('Protokollfrist verkürzen', weg + ' Protokolleinträge sind älter als ' + f + ' Stunden und werden entfernt.', 'Frist setzen', function () { dispatch({ type: 'KARTENPROTOKOLL_FRIST', stunden: f }); }); return; }
        dispatch({ type: 'KARTENPROTOKOLL_FRIST', stunden: f });
      } }, KP_FRISTEN.map(function (x) { return h('option', { value: String(x[0]), selected: x[0] === P.frist }, x[1]); })),
      h('label', { for: 'kp-objekt' }, 'Objekt'),
      h('select', { id: 'kp-objekt', 'aria-label': 'Objekt der Einträge', onchange: function (ev) { K.kpObjekt = ev.target.value; renderModule(); } },
        [h('option', { value: '' }, 'alle')].concat(Object.keys(objekte).sort().map(function (id) { return h('option', { value: id, selected: id === objFilter }, objekte[id]); }))),
      h('label', { for: 'kp-filter' }, 'Art'),
      h('select', { id: 'kp-filter', 'aria-label': 'Art der Einträge', onchange: function (ev) { K.kpFilter = ev.target.value; renderModule(); } },
        [h('option', { value: '' }, 'alle')].concat(KP_ARTEN.map(function (a) { return h('option', { value: a, selected: a === filter }, a); }))),
      h('button', { type: 'button', id: 'kp-leeren', disabled: !P.eintraege.length, onclick: function () {
        bestaetigen('Kartenprotokoll leeren', 'Alle ' + P.eintraege.length + ' Einträge des Kartenprotokolls werden entfernt. Sichtungen, Zonen und Pins bleiben bestehen.', 'Protokoll leeren', function () { dispatch({ type: 'KARTENPROTOKOLL_LEEREN' }); });
      } }, 'Protokoll leeren')),
    tabelle(['Zeit (UTC)', 'Art', 'Objekt', 'Vorgang', 'Einzelheiten', 'Verfällt (UTC)'], liste.map(function (x) {
      return [td('nw', fmtZ(x.t)), td('nw', x.art), td('nw', x.objekt ? objName(x) : '–'), td('nw', x.aktion), td('txt', gesperrt(x) ? '–' : x.text || '–'), td('nw', P.frist ? fmtZ(new Date(Date.parse(x.t) + P.frist * 3600000).toISOString()) : 'nie')];
    }), filter || objFilter ? 'Keine Einträge dieser Auswahl.' : 'Noch keine Einträge.'));
}
/* The same placement prompt belongs to the active card surface; the
   existing click contract still owns all mutations. */
function kartePlatzierungsMaske() {
  const K=VIEW.karte;
  const fallPick = K.pick && K.pick.startsWith('X:') ? xFall(K.pick.slice(2)) : null;
  const pickE = K.pick ? (fallPick ? { id: fallPick.id, name: fallPick.titel } : K.pick.indexOf('SI:') === 0 ? (entitaet(K.pick.slice(3)) ? { id: 'Sichtung zu ' + K.pick.slice(3), name: entitaet(K.pick.slice(3)).name } : null) : K.pick === 'CI-AUS' ? { id: 'Check-in', name: 'Ausweichort' } : K.pick.indexOf('AO-') === 0 ? (PROFIL.ausgang.find(function (x) { return x.id === K.pick; }) || null) : K.pick.indexOf('ZP-') === 0 ? { id: K.pick, name: 'Zugriffspunkt' } : entitaet(K.pick)) : null;
  if (!pickE) return null;
  const dossier=K.pick.startsWith('SI:')?entitaet(K.pick.slice(3)):entitaet(K.pick);
  if(dossier&&dossierGesperrt(dossier)) return h('div',{class:'row k-pickbar'},
    h('span',null,'Ziel nicht zugänglich.'),
    h('button',{type:'button',id:'k-pick-x',onclick:function(){K.pick=null;if(!karteWerkzeugAktualisieren())renderModule();}},'Abbrechen'));
  return pickE ? h('div', { class: 'row k-pickbar' }, h('span', null, fallPick ? 'Klick auf die Karte setzt einen Pin für ' + fallPick.id + ' · ' + fallPick.titel + '.' : K.pick.indexOf('SI:') === 0 ? 'Klick auf die Karte setzt einen Sichtungsentwurf zu ' + K.pick.slice(3) + ' ' + pickE.name + '.' : 'Klick auf die Karte setzt die Position von ' + pickE.id + ' ' + pickE.name + '.'),
        h('button', { type:'button', id:'k-pick-x', onclick:function () { K.pick = null; if (!karteWerkzeugAktualisieren()) renderModule(); } }, 'Abbrechen')) : null;
}
function karteRegionZeigen() {
  const K=VIEW.karte,a={lat:K.lat,lon:K.lon,zoom:K.zoom};
  karteGrundansicht();
  const z={lat:K.lat,lon:K.lon,zoom:K.zoom};
  K.lat=a.lat;K.lon=a.lon;K.zoom=a.zoom;
  karteFlug(z.lat,z.lon,z.zoom);
}
/* Shared preset definitions; legacy mission extensions remain legacy-only. */
function karteRecherchePreset(name) {
  if(name==='gesamt')return {orte:true,personen:true,organisationen:true,verbindungen:true,ausgang:true,sichtungen:true};
  if(name==='netzwerk')return {orte:true,personen:true,organisationen:true,verbindungen:true,ausgang:false,sichtungen:false};
  return null;
}
function renderKarte(m) {
  const K = VIEW.karte, def = karteAuftragsansicht(), rueckfallOffline = karteRueckfallOffline();
  if(rueckfallOffline)K.ansicht3d=false;
  if (K.auswahlIdentitaet && K.auswahlIdentitaet.id !== K.auswahl) K.auswahlIdentitaet = null;
  if (K.reiter === 'protokoll') {karteEntwurfVerwerfen();karteMessungVerwerfen();return [modKopf(m), kartenReiter('protokoll'), kartenProtokollAnsicht()];}
  if (!K.init) { karteGrundansicht(); K.init = true; }
  if (K.spiel) { clearInterval(K.spiel); K.spiel = null; }
  if (!def) {
    if (K.zoneSetzen === true) K.zoneSetzen = false;
    if (K.pick && (K.pick === 'CI-AUS' || K.pick.indexOf('ZP-') === 0)) K.pick = null;
    K.zugriffSetzen = false;
    K.mehr = [];
    K.mehrModus = false;
  }
  // Separate opt-in: no hidden SVG DOM, tile requests or adapter.
  if(!def&&typeof KARTE_V2_DEV!=='undefined'&&KARTE_V2_DEV.solo){
    K.ansicht3d=false;
    return [modKopf(m),kartenReiter('karte'),zoneNichtDarstellbarHinweis(),KARTE_V2_DEV.ansicht()].filter(Boolean);
  }
  const svg = s('svg', { id: 'k-svg', class: 'karte-svg' + (K.pick || K.pinSetzen || K.zoneSetzen || K.zugriffSetzen || K.formEditor ? ' pick' : '') + (K.messen ? ' messen' : ''), viewBox: '0 0 ' + KW + ' ' + KH, role: 'application', tabindex: '-1', 'aria-label': 'Karte, mit Maus ziehen und Mausrad zoomen' });
  const st = karteSteuerung(svg); KARTE_ST = st;
  const knopf = function (id, text, fn) { return h('button', { type: 'button', id: id, onclick: fn }, text); };
  /* Ebenenleiste: ein Eintrag kann mehrere technische Ebenen schalten; das Symbol zeigt, wie die Ebene auf der Karte aussieht */
  const ik = function () { return s.apply(null, ['svg', { class: 'k-ik', viewBox: '0 0 14 14', 'aria-hidden': 'true' }].concat([].slice.call(arguments))); };
  const IKON = {
    standorte: ik(s('circle', { cx: 7, cy: 7, r: 5, class: 'k-m standort' }), s('line', { x1: 4.5, y1: 7, x2: 9.5, y2: 7, class: 'k-kreuz' }), s('line', { x1: 7, y1: 4.5, x2: 7, y2: 9.5, class: 'k-kreuz' })),
    personen: ik(s('circle', { cx: 7, cy: 7, r: 5.5, class: 'k-m person' }), s('circle', { cx: 7, cy: 5.6, r: 1.6, class: 'k-glyph' }), s('path', { d: 'M 4 10 Q 7 6.6 10 10', class: 'k-glyph' })),
    organisationen: ik(s('rect', { x: 2, y: 2, width: 10, height: 10, rx: 1.5, class: 'k-m org' }), s('line', { x1: 5, y1: 5, x2: 5, y2: 9, class: 'k-glyph org' }), s('line', { x1: 9, y1: 5, x2: 9, y2: 9, class: 'k-glyph org' })),
    verbindungen: ik(s('line', { x1: 1.5, y1: 11.5, x2: 12.5, y2: 2.5, class: 'k-verb stark' })),
    fenster: ik(s('circle', { cx: 7, cy: 7, r: 5.5, class: 'k-fenster-fl aktiv' }), s('circle', { cx: 7, cy: 7, r: 5.5, class: 'k-fenster aktiv' })),
    ausgang: ik(s('polygon', { points: '7,2 12,11 2,11', class: 'k-m ausgang' })),
    zonen: ik(s('circle', { cx: 7, cy: 7, r: 5.5, style: 'fill:rgba(201,160,74,.2);stroke:#C9A04A;stroke-width:1.2;stroke-dasharray:3 2' })),
    sichtungen: ik(s('polygon', { points: '7,2 12,11 2,11', class: 'k-m sichtung' })),
    strecke: ik(s('path', { d: 'M 1 11 L 5 5 L 9 8 L 13 2', class: 'k-strecke' }))
  };
  const ebene = function (keys, text, ikon, titel) {
    keys = [].concat(keys);
    return h('label', { class: 'k-ebene', title: titel || null },
      h('input', { type: 'checkbox', id: 'ke-' + keys[0], checked: keys.some(function (k) { return k==='kacheln'?karteKachelnAktiv():K.ebenen[k]; }), disabled: keys[0]==='kacheln'&&rueckfallOffline, onchange: function (ev) { if(keys[0]==='kacheln'&&rueckfallOffline)return; if(keys[0]==='kacheln'&&karteV2RechercheAktiv())K.vergleichOnline=ev.target.checked; keys.forEach(function (k) { K.ebenen[k] = ev.target.checked; }); karteWahlSichern(); karteRendererDatenAktualisieren(); karteAuswahlAnzeige(); karteFensterListe(); if (keys[0] === 'kacheln') renderModule(); } }),
      ikon || h('span', { class: 'k-ik leer' }), h('span', null, text));
  };
  const kopf = [knopf('k-raum', 'Region', karteRegionZeigen),
    knopf('k-eu', 'Europa', function () { karteFlug(50, 10, 4.4); }),
    knopf('k-welt', 'Welt', function () { karteFlug(25, 20, 1.9); }),
    h('button', { type: 'button', id: 'k-pin-neu', class: K.pinSetzen ? 'aktiv' : '', 'aria-pressed': K.pinSetzen ? 'true' : 'false', title: 'Auf die Karte klicken: setzt einen eigenen Pin mit Lageblatt (Zweck, Umgebung, Notiz, Textexport)', onclick: function () { karteWerkzeugWaehlen('pin'); } }, K.pinSetzen ? 'Pin: auf Karte klicken' : 'Pin setzen'),
    h('button', { type: 'button', id: 'k-ozone-neu', class: K.zoneSetzen === 'eigen' ? 'aktiv' : '', 'aria-pressed': K.zoneSetzen === 'eigen' ? 'true' : 'false', title: 'Auf die Karte klicken: setzt eine eigene Zone mit Radius, Notiz und Stand', onclick: function () { karteWerkzeugWaehlen('zone'); } }, K.zoneSetzen === 'eigen' ? 'Zone: auf Karte klicken' : 'Zone markieren'),
    def ? h('button', { type: 'button', id: 'k-zone-neu', class: K.zoneSetzen === true ? 'aktiv' : '', 'aria-pressed': K.zoneSetzen === true ? 'true' : 'false', title: 'Auf die Karte klicken: setzt eine Lagezone mit Radius und Sicherheitsbewertung', onclick: function () { K.zoneSetzen = K.zoneSetzen === true ? false : true; K.messen = false; K.messPts = []; renderModule(); } }, K.zoneSetzen === true ? 'Lagezone: auf Karte klicken' : 'Lagezone (Auftrag)') : null,
    def ? h('button', { type: 'button', id: 'k-zugriff-neu', class: K.zugriffSetzen ? 'aktiv' : '', 'aria-pressed': K.zugriffSetzen ? 'true' : 'false', title: 'Wiederholt auf die Karte klicken: markiert mögliche Zugriffspunkte. Ende mit Esc oder erneutem Klick', onclick: function () { K.zugriffSetzen = !K.zugriffSetzen; K.zoneSetzen = false; K.messen = false; K.messPts = []; renderModule(); } }, K.zugriffSetzen ? 'Zugriffspunkte: klicken, Ende mit Esc' : 'Zugriffspunkte markieren') : null,
    def ? h('button', { type: 'button', id: 'k-mehr', class: K.mehrModus ? 'aktiv' : '', 'aria-pressed': K.mehrModus ? 'true' : 'false', title: 'Zonen nacheinander anklicken, um mehrere gemeinsam zu bearbeiten (auch mit Umschalt- oder Strg-Klick)', onclick: function () { K.mehrModus = !K.mehrModus; if (!K.mehrModus) { K.mehr = []; } K.zoneSetzen = false; K.zugriffSetzen = false; K.messen = false; renderModule(); } }, K.mehrModus ? 'Mehrfach: Zonen anklicken' : 'Mehrfach') : null,
    h('button', { type: 'button', id: 'k-messen', class: K.messen ? 'aktiv' : '', 'aria-pressed': K.messen ? 'true' : 'false', title: 'Zwei Punkte oder Markierungen anklicken: Entfernung und Fahrzeit', onclick: function () { karteWerkzeugWaehlen('messen'); } }, K.messen ? 'Messen beenden' : K.messPts.length ? 'Messung löschen' : 'Messen'),
    h('button', { type: 'button', id: 'k-3d', disabled: rueckfallOffline, class: K.ansicht3d ? 'aktiv' : '', 'aria-pressed': K.ansicht3d ? 'true' : 'false', title: 'Wechselt zwischen der flachen Karte und der geneigten Ansicht mit Gebäuden (benötigt Internetverbindung)', onclick: karte3dUmschalten }, K.ansicht3d ? '2D' : '3D'),
    (typeof KARTE_V2_DEV==='undefined'||!KARTE_V2_DEV.aktiviert) ? kartenExportVerwaistKnopf('k-export-verwaist-leiste') : null];
  const preset = function (name, sets) {
    const aktiv = Object.keys(sets).every(function (k) { return !!K.ebenen[k] === sets[k]; });
    return h('button', { type: 'button', class: aktiv ? 'aktiv' : '', 'aria-pressed': aktiv ? 'true' : 'false', id: 'k-p-' + name.toLowerCase(), onclick: function () { Object.keys(sets).forEach(function (k) { K.ebenen[k] = sets[k]; }); karteWahlSichern(); renderModule(); } }, name);
  };
  const suche = h('div', { class: 'k-suche' },
    h('input', { type: 'search', id: 'k-suche', placeholder: 'Suchen: Name oder Kennung', 'aria-label': 'Karte durchsuchen', autocomplete: 'off', spellcheck: 'false', value: K.suche || '',
      oninput: function (ev) {
        K.suche = ev.target.value; const q = falten(K.suche).trim(), ul = $('k-suche-erg'); if (!ul) return;
        const tr = q.length < 2 ? [] : karteMarker().filter(function (m) { return m.kat !== 'sichtung' && falten(m.id + ' ' + m.name).indexOf(q) >= 0; }).slice(0, 6);
        ul.replaceChildren.apply(ul, tr.map(function (m) { return h('li', null, h('button', { type: 'button', class: 'link', onclick: function () { K.suche = ''; $('k-suche').value = ''; ul.replaceChildren(); karteWaehlen(m.id, true); } }, m.name)); }));
      } }),
    h('ul', { id: 'k-suche-erg', class: 'k-suche-erg' }));
  const zeit = def ? h('input', { type: 'range', id: 'k-dt', min: '-12', max: '96', step: '1', value: String(K.dt), 'aria-label': 'Zeitpunkt relativ zu jetzt in Stunden',
    oninput: function (ev) { K.dt = Number(ev.target.value); st.neu(); karteFensterListe(); karteAuswahlAnzeige(); } }) : null;
  const Z0 = {...K.ebenen,kacheln:karteKachelnAktiv()};
  const leiste = h('div', { class: 'k-ebenen', id: 'k-ebenen' },
    h('button', { type: 'button', class: 'k-eb-kopf', id: 'k-eb-t', 'aria-expanded': K.ebenenOffen ? 'true' : 'false', onclick: function () { K.ebenenOffen = !K.ebenenOffen; renderModule(); } }, h('span', null, 'EBENEN'), h('span', { class: 'k-eb-pfeil' }, K.ebenenOffen ? '–' : '+')),
    K.ebenenOffen ? h('div', { class: 'k-eb-body' },
      suche,
      h('div', { class: 'k-eb-gruppe' }, 'Grundlage'),
      karteV2RechercheAktiv()?h('p',{class:'k-eb-note'},'SVG-Vergleich: Die Wahl wird als SVG-Einstellung gespeichert, gilt hier aber nur nach ausdrücklicher Freigabe im aktuellen Dokument. V2-Freigabe bleibt unabhängig.'):null,
      h('div', { class: 'k-seg k-basis', role: 'group', 'aria-label': 'Kartengrundlage' },
        h('button', { type: 'button', id: 'k-b-offline', disabled: rueckfallOffline, class: Z0.kacheln ? '' : 'aktiv', onclick: function () { K.ebenen.kacheln = false; K.vergleichOnline=false; karteWahlSichern(); renderModule(); } }, 'Offline'),
        h('button', { type: 'button', id: 'k-b-carto', disabled: rueckfallOffline, class: Z0.kacheln && K.anbieter === 'carto' ? 'aktiv' : '', title: 'Der Anbieter sieht Ausschnitt, IP-Adresse und Ihren Schlüssel', onclick: function () { K.anbieter = 'carto'; K.ebenen.kacheln = !!(K.cartoKey || '').trim(); K.vergleichOnline=K.ebenen.kacheln; K.keyHinweis = !K.ebenen.kacheln; karteWahlSichern(); renderModule(); } }, 'CARTO dunkel'),
        h('button', { type: 'button', id: 'k-b-luft', disabled: rueckfallOffline, class: Z0.kacheln && K.anbieter === 'luftbild' ? 'aktiv' : '', title: 'Amtliches Luftbild Berlin (20 cm). Außerhalb Berlins bleibt die dunkle Karte sichtbar, soweit ein CARTO-Schlüssel hinterlegt ist', onclick: function () { K.anbieter = 'luftbild'; K.ebenen.kacheln = true; K.vergleichOnline=true; karteWahlSichern(); renderModule(); } }, 'Luftbild'),
        h('button', { type: 'button', id: 'k-b-hybrid', disabled: rueckfallOffline, class: Z0.kacheln && K.anbieter === 'hybrid' ? 'aktiv' : '', title: 'Luftbild mit Straßen- und Ortsnamen (CARTO-Schlüssel nötig)', onclick: function () { K.anbieter = 'hybrid'; K.ebenen.kacheln = true; K.vergleichOnline=true; K.keyHinweis = !(K.cartoKey || '').trim(); karteWahlSichern(); renderModule(); } }, 'Hybrid')),
      (K.anbieter === 'luftbild' || K.anbieter === 'hybrid') && Z0.kacheln ? h('p', { class: 'k-eb-note' }, 'Luftbild wird lokal zwischengespeichert (30 Tage). ', h('button', { type: 'button', class: 'link', id: 'k-kc-leer', title: 'Löscht die lokal gespeicherten Luftbild-Kacheln', onclick: function () { KCACHE.leeren().then(function () { KACHELN.clear(); meldung('Bildspeicher geleert.'); renderModule(); }); } }, 'Leeren')) : null,
      (K.anbieter === 'luftbild' || K.anbieter === 'hybrid') && Z0.kacheln ? h('div', { class: 'k-quellen' }, Object.keys(SAT_QUELLEN).map(function (k) {
        return h('label', { class: 'k-ebene', title: SAT_QUELLEN[k].kurz }, h('input', { type: 'checkbox', id: 'k-q-' + k, checked: !K.quellenAus[k], onchange: function (ev) { K.quellenAus[k] = !ev.target.checked; KACHELN.forEach(function (v) { if (v.eb === k && v.el.parentNode) v.el.parentNode.removeChild(v.el); }); karteWahlSichern(); const sv = $('k-svg'); if (sv) zeichneKarte(sv); } }), h('span', null, SAT_QUELLEN[k].name));
      })) : null,
      K.keyHinweis ? h('p', { class: 'k-eb-note k-key-hinweis' }, 'CARTO verlangt einen kostenlosen Schlüssel (carto.com/basemaps/apikey). Unter Darstellung eintragen.') : null,
      h('div', { class: 'k-eb-gruppe' }, 'Ansicht'),
      h('div', { class: 'k-seg', role: 'group', 'aria-label': 'Ansicht' },
        preset('Gesamt', Object.assign(karteRecherchePreset('gesamt'), def ? { standorte: true, fenster: true, route: true, strecke: true } : {})),
        preset('Netzwerk', Object.assign(karteRecherchePreset('netzwerk'), def ? { standorte: true, fenster: false, route: false, strecke: false } : {})),
        def ? preset('Zeit', { standorte: true, orte: true, personen: false, organisationen: false, verbindungen: false, fenster: true, ausgang: true, route: true, sichtungen: true, strecke: true }) : null),
      h('div', { class: 'k-eb-gruppe' }, 'Karte'),
      ebene(def ? ['standorte', 'orte'] : 'orte', def ? 'Standorte und Orte' : 'Orte', IKON.standorte),
      ebene('personen', 'Personen', IKON.personen),
      ebene('organisationen', 'Organisationen', IKON.organisationen),
      ebene('verbindungen', 'Verbindungen', IKON.verbindungen, 'Linien zwischen sichtbaren, verknüpften Dossiers'),
      def ? ebene('fenster', 'Zeitfenster', IKON.fenster, 'Meldefenster und Termine; außerhalb aller aktiven Fenster wird die Karte abgedunkelt') : null,
      ebene(def ? ['ausgang', 'route'] : 'ausgang', def ? 'Eigener Standort' : 'Ausgangsorte', IKON.ausgang, def ? 'Ausgangsorte, letzter Check-in und Anreiseroute' : 'Ausgangsorte aus dem Profil'),
      def ? h('div', { class: 'k-eb-gruppe' }, 'Auftrag') : null,
      ebene('zonen', def ? 'Lagezonen' : 'Eigene Zonen', IKON.zonen, def ? 'Eine Zone je Standort mit eigener Lagebewertung, dazu die eigenen Zonen' : 'Zonen aus dem Profil'),
      ebene('sichtungen', 'Sichtungen', IKON.sichtungen),
      def ? ebene('strecke', 'Vermutete Transportroute', IKON.strecke) : null,
      h('details', { class: 'k-eb-det', open: !!K.keyHinweis }, h('summary', null, 'Darstellung'),
        ebene('gelaende', 'Gewässer und Siedlungen'), ebene('strassen', 'Fernstraßen'), ebene('namen', 'Ortsnamen'), ebene('kacheln', 'Online-Kacheln'),
        h('select', { id: 'k-anbieter', 'aria-label': 'Anbieter der Kacheln', onchange: function (ev) { K.anbieter = ev.target.value; karteWahlSichern(); st.setStyle(); renderModule(); } },
          h('option', { value: 'carto', selected: K.anbieter === 'carto' }, 'CARTO dunkel'), h('option', { value: 'luftbild', selected: K.anbieter === 'luftbild' }, 'Luftbild Berlin'), h('option', { value: 'hybrid', selected: K.anbieter === 'hybrid' }, 'Luftbild mit Namen'), h('option', { value: 'osm', selected: K.anbieter === 'osm' }, 'OpenStreetMap'), h('option', { value: 'eigen', selected: K.anbieter === 'eigen' }, 'Eigene Kachel-URL')),
        h('label', { class: 'k-ebene' }, h('input', { type: 'checkbox', id: 'k-dunkel', checked: K.dunkel, onchange: function (ev) { K.dunkel = ev.target.checked; karteWahlSichern(); st.setStyle(); } }), h('span', { class: 'k-ik leer' }), h('span', null, 'Kacheln abdunkeln')),
        K.anbieter === 'carto' ? h('select', { id: 'k-carto-stil', 'aria-label': 'Stil der CARTO-Karte', onchange: function (ev) { K.cartoStil = ev.target.value; karteWahlSichern(); st.setStyle(); } }, h('option', { value: 'dark_all', selected: K.cartoStil !== 'dark_nolabels' }, 'Dunkel mit Namen'), h('option', { value: 'dark_nolabels', selected: K.cartoStil === 'dark_nolabels' }, 'Dunkel ohne Namen (ruhiger)')) : null,
        (K.anbieter === 'carto' || K.anbieter === 'hybrid' || K.anbieter === 'luftbild') ? h('input', { type: 'password', id: 'k-carto-key', class: 'k-url', value: K.cartoKey || '', placeholder: 'CARTO-Schlüssel (Groß-/Kleinschreibung beachten)', 'aria-label': 'CARTO-Schlüssel', autocomplete: 'off', spellcheck: 'false',
          onchange: function (ev) { if (!karteSchluesselWaehlen(ev.target.value)) meldung('CARTO-Schlüsselwahl konnte nicht gespeichert werden.'); K.keyHinweis = false; if (K.cartoKey&&!karteV2RechercheAktiv()) K.ebenen.kacheln = true; karteWahlSichern(); renderModule(); } }) : null,
        h('p',{class:'k-eb-note',id:'k-schluessel-herkunft'},karteSchluesselHinweis()+' Eingabefeld leeren, um die Browserwahl zu entfernen und die Datei zu verwenden.'),
        K.anbieter === 'eigen' ? h('input', { type: 'text', id: 'k-url', class: 'k-url', value: K.url, placeholder: 'https://…/{z}/{x}/{y}.png', 'aria-label': 'Kachel-URL', autocomplete: 'off', spellcheck: 'false',
          onchange: function (ev) { K.url = ev.target.value; karteWahlSichern(); st.setStyle(); } }) : null,
        h('p', { class: 'k-eb-note' }, 'Online-Kacheln sind standardmäßig aus. Eingeschaltet lädt der Browser Kacheln vom Anbieter; dieser sieht Ausschnitt, IP-Adresse und bei CARTO den Schlüssel. URL und Schlüssel bleiben nur in diesem Browser und werden nie exportiert.')),
      h('p', { class: 'k-eb-note' }, (def ? 'Roter Ring: Stufe 4 oder 5. ' : '') + 'Der gestrichelte Ring um eine Sichtung zeigt ihre räumliche Unschärfe und wächst mit ihrem Alter.')) : null);
  const res = [
    modKopf(m),
    kartenReiter('karte'),
    zoneNichtDarstellbarHinweis(),
    panel('Lagekarte', null,
      typeof KARTE_V2_DEV!=='undefined'&&KARTE_V2_DEV.rueckfall ?
        h('p',{id:'k-v2-rueckfall',class:'note pad',role:'status'},KARTE_V2_DEV.rueckfallGrund+' Die lokale SVG-Karte ist aktiv; Online-Kacheln wurden für diese Sitzung deaktiviert. Zum erneuten V2-Versuch die Anwendung neu laden.') : null,
      (typeof KARTE_V2_DEV==='undefined'||!KARTE_V2_DEV.aktiviert) ? kartePlatzierungsMaske() : null,
      h('div', { class: 'row' }, kopf, !def?karteEntwurfWahl('k'):null,!def?karteMessungWahl('k'):null),
      !def?h('div',{id:'k-form-editor',class:'pad',hidden:true}):null,
      !def?h('div',{id:'k-mess-editor',class:'pad',hidden:true}):null,
      h('div', { class: 'karte-wrap' + (K.ansicht3d ? ' ist3d' : '') }, svg, K.ansicht3d ? karte3dRahmen() : null, leiste,
        typeof KARTE_V2_DEV==='undefined'||!KARTE_V2_DEV.aktiviert ? h('div', { class: 'k-status', id: 'k-status', 'aria-label': 'Lage' }) : null,
        typeof KARTE_V2_DEV==='undefined'||!KARTE_V2_DEV.aktiviert ? h('div', { class: 'k-popup', id: 'k-auswahl', hidden: true, 'aria-live': 'polite' }) : null,
        h('div', { class: 'k-tip', id: 'k-tip', hidden: true }),
        h('div', { class: 'k-zoom' }, knopf('k-plus', '+', function () { st.zoom(0.8); }), knopf('k-minus', '−', function () { st.zoom(-0.8); })))),
    def ? panel('Zeitfenster-Overlay', null,
      h('div', { class: 'row' }, h('label', { for: 'k-dt' }, 'Zeitpunkt'), zeit, h('span', { class: 'mono', id: 'k-zeit' }),
        h('button', { type: 'button', id: 'k-spiel', 'aria-pressed': 'false', onclick: function (ev) {
          const b = ev.currentTarget;
          if (K.spiel) { clearInterval(K.spiel); K.spiel = null; b.textContent = 'Wiedergabe'; b.setAttribute('aria-pressed', 'false'); return; }
          if (K.dt >= 96) K.dt = -12;
          b.textContent = 'Anhalten'; b.setAttribute('aria-pressed', 'true');
          K.spiel = setInterval(function () {
            K.dt = Math.min(96, K.dt + 1);
            const sl = $('k-dt'); if (!sl || !$('k-svg')) { clearInterval(K.spiel); K.spiel = null; return; }
            sl.value = String(K.dt); st.neu(); karteFensterListe(); karteAuswahlAnzeige();
            if (K.dt >= 96) { clearInterval(K.spiel); K.spiel = null; b.textContent = 'Wiedergabe'; b.setAttribute('aria-pressed', 'false'); }
          }, 350);
        } }, 'Wiedergabe')),
      h('div', { id: 'k-fenster' }),
      h('p', { class: 'note pad' }, 'Der Schieber verschiebt den betrachteten Zeitpunkt von 12 Stunden zurück bis 96 Stunden voraus. Ringe auf der Karte: durchgezogen = aktiv, gestrichelt = ausstehend, schwach = abgelaufen. Ist kein Fenster aktiv, wird die Karte leicht abgedunkelt.')) : null
  ];
  if (typeof KARTE_V2_DEV !== 'undefined') res.push(KARTE_V2_DEV.ansicht());
  const rt = karteStrecke();
  if (rt) res.push(panel(rt.titel, null,
    h('p', { class: 'note pad' }, rt.hinweis),
    h('table', { class: 'tbl' }, h('thead', null, h('tr', null, ['Abschnitt', 'Bewertung', 'Länge', 'Fahrzeit', 'Alternative'].map(function (t) { return h('th', null, t); }))),
      h('tbody', null, rt.abschnitte.map(function (x) {
        return h('tr', null, h('td', null, x.id + ' ' + x.titel), h('td', { class: 'mono' }, x.bewertung), h('td', { class: 'mono' }, x.km + ' km'), h('td', { class: 'mono' }, 'ca. ' + x.min + ' min'),
          h('td', { class: 'mono' }, x.alternative ? x.alternative.km + ' km, ca. ' + x.alternative.min + ' min' : 'keine'));
      }))),
    h('div', { class: 'pad' }, rt.abschnitte.map(function (x) { return h('p', { class: 'note' }, x.id + ': ' + x.text); }))));
  setTimeout(function () { if (st.aktiv()) { zeichneKarte(svg); karteAuswahlAnzeige(); karteFensterListe(); } }, 0);
  return res.filter(Boolean);
}

