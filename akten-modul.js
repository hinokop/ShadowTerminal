'use strict';
/* Ablage: lokaler Eingang, Dateivorschau und Zuordnung zu Fall/Dossier.
   Klassisches Skript; die Recherche-Dateien liegen in RIDB. */
VIEW.akte = { offen: null }; VIEW.akte.suche = '';
let AK_BEREICH = 'eingang';   /* nur im Speicher: Eingang, Meldungen (meldungen-ansicht.js) oder Suche (dokumente-suche.js) */
/* Phase 5b4: Die produktive Ablage zeigt den lokalen Eingang und die Meldungen (docs/meldungen.md).
   Ein importiertes Altprofil mit VIEW.akte.reiter='registratur' darf die
   historische Akten-/Freigabemaske nicht erneut einblenden. */
function renderAkten(m) {
  akVorschauFreigeben();
  const reiter = function (id, text) {
    return h('button', { type: 'button', role: 'tab', id: 'ak-reiter-' + id, class: 'reiter' + (AK_BEREICH === id ? ' on' : ''), 'aria-selected': AK_BEREICH === id ? 'true' : 'false',
      onclick: function () { AK_BEREICH = id; renderModule(); } }, text);
  };
  return [modKopf(m), h('div', { class: 'reiterleiste', role: 'tablist', 'aria-label': 'Ansicht der Ablage' }, reiter('eingang', 'Eingang'), reiter('meldungen', 'Meldungen'), reiter('suche', 'Suche')),
    AK_BEREICH === 'meldungen' ? mldAblage() : AK_BEREICH === 'suche' ? dokAblage() : akEingangAnsicht()];
}

/* Eingang: vorläufige Einträge gehören keinem Fall. Die Datei liegt bereits im
   Recherche-Dateispeicher und behält bei der Übernahme ihren Anhangsschlüssel. */
const AK_EINGANG_KEY = PROFIL_KEY + '.ablage-eingang';
const AK_EINGANG = { auswahl: null, arbeit: false, epoche: 0 };
const AK_EINGANG_LOCK = 'shadow-terminal.' + AK_EINGANG_KEY;
let akVorschauUrl = null;
function akEingangLesen() {
  const liste = JSON.parse(localStorage.getItem(AK_EINGANG_KEY) || '[]');
  if (!Array.isArray(liste)) throw new Error('Eingang nicht lesbar');
  return liste;
}
function akEingangSpeichern(liste) {
  localStorage.setItem(AK_EINGANG_KEY, JSON.stringify(liste));
}
// Include durable bindings, not only the possibly stale shared-v1 view.
function akEingangProfilLesen() {
  const raw=localStorage.getItem(PROFIL_KEY),p=JSON.parse(raw);
  if(!p||p.v!==PROFIL.v||!Array.isArray(p.recherche?.fassungen))throw Error('Eingangs-Profilstand nicht bestätigt');
  return {raw,p};
}
function akEingangVergeben() {
  const {p}=akEingangProfilLesen();
  return new Set(PROFIL.recherche.fassungen.concat(p.recherche.fassungen).map(f=>f.anhang));
}
function akEingangSichtbar(liste) {
  const vergeben=akEingangVergeben();
  return liste.filter(x=>!vergeben.has(x.anhang));
}
// The existing lifetime profile lease is acquired FIRST. This independent
// lock serializes all cooperating inbox mutations; never upgrade the
// profile lease inside it. No unsafe fallback for a missing Web Locks API.
function akEingangKontext() {
  const v=PROFIL.v,ep=AK_EINGANG.epoche;
  return ()=>{
    try{return APP_BEREIT&&!Zugang.beendet()&&!document.body.classList.contains('locked')&&
      ep===AK_EINGANG.epoche&&PROFIL.v===v&&Store.schreibenErlaubt()&&!PROFIL_AUFSCHUB.an&&
      (v===1?['geteilt','exklusiv'].includes(K5_SCHREIBZUGRIFF.modus):K5_SCHREIBZUGRIFF.exklusiv)&&
      localStorage.getItem(STORAGE_KEY+'.bildmigration')===null&&localStorage.getItem(STORAGE_KEY+'.geometrie-transaktion')===null&&
      (v!==3||bildSchreibFreigabe()&&!BILD_SCHREIB_AKTIV)&&!!akEingangProfilLesen();}
    catch(e){return false;}
  };
}
async function akEingangMitSperre(gate,fn) {
  if(!navigator.locks?.request||!gate())throw Error('Eingang nicht freigegeben');
  return navigator.locks.request(AK_EINGANG_LOCK,{mode:'exclusive'},async lock=>{
    if(!lock||!gate())throw Error('Eingangsauftrag widerrufen');
    return await fn();
  });
}
function akEingangLegacyZuordnungOK() {
  // A stale shared-v1 page must not publish its old research or profile
  // over another window's newer data. Reload rather than merge implicitly.
  const {raw}=akEingangProfilLesen();
  return !K5_FREMDSTAND&&raw===dossierProfilText();
}
function akEingangFertig() {
  AK_EINGANG.arbeit = false;
  if (STATE.ui.modul === 'akten') renderModule();
}
/* Ergebnis: Schlüssel des neuen Eintrags, sonst null */
async function akEingangAblegen(file) {
  if (!file || AK_EINGANG.arbeit) return null;
  if (file.size > RCH_MAX) { meldung('Datei über 20 MB, nicht angenommen.'); return null; }
  let neu=null;
  const gate=akEingangKontext();
  AK_EINGANG.arbeit = true;
  const v3=PROFIL.v===3;
  try {
    await akEingangMitSperre(gate,async()=>{
      let schluessel=null,eigeneDatei=false,abgelegt=false;
      try{
        const roh=localStorage.getItem(AK_EINGANG_KEY),liste=akEingangLesen();
        if(v3){
          const k=rchKontextV3(),g=()=>gate()&&k()&&localStorage.getItem(AK_EINGANG_KEY)===roh;
          const f=await rchDateiStagingV3(file,g,'ANH-E-');
          if(!g())throw Error('Eingangsauftrag widerrufen');
          // Preserve unrelated rows; removal belongs to its own operation.
          akEingangSpeichern(liste.concat({...f,erfasst:nowIso()}));
          neu=AK_EINGANG.auswahl=f.anhang;
        }else{
          schluessel=rchDateiSchluesselV3('ANH-E-');
          const hash=await rchHash(file);
          if(!gate())throw Error('Eingangsauftrag widerrufen');
          await RIDB.add(schluessel,file);eigeneDatei=true;
          if(!gate()||localStorage.getItem(AK_EINGANG_KEY)!==roh)throw Error('Eingangsauftrag widerrufen oder Liste verändert');
          akEingangSpeichern(liste.concat({anhang:schluessel,dateiname:file.name,groesse:file.size,typ:rchDateiTyp(file),hash,erfasst:nowIso()}));
          abgelegt=true;neu=AK_EINGANG.auswahl=schluessel;
        }
        meldung('Datei im Eingang abgelegt.');
      }catch(e){
        // Only delete a blob created by this request, and only if both
        // reference stores can be read and prove it is unpublished.
        if(!v3&&eigeneDatei&&!abgelegt)try{
          if(!akEingangLesen().some(x=>x.anhang===schluessel)&&!akEingangVergeben().has(schluessel))
            await RIDB.del(schluessel);
        }catch(ex){/* uncertain state: retain bytes */}
        throw e;
      }
    });
  }catch(e){meldung('Datei konnte nicht im Eingang abgelegt werden. Schreibzugriff prüfen.');}
  finally{akEingangFertig();}
  return neu;
}
async function akEingangLoeschen(eintrag) {
  if(AK_EINGANG.arbeit)return;
  const gate=akEingangKontext();
  AK_EINGANG.arbeit=true;
  try{
    await akEingangMitSperre(gate,async()=>{
      const alt=akEingangLesen(),treffer=alt.filter(x=>x.anhang===eintrag.anhang);
      if(treffer.length!==1||akEingangVergeben().has(eintrag.anhang)){
        meldung('Datei ist nicht mehr im Eingang.');return;
      }
      const v3=PROFIL.v===3;
      if(!gate())throw Error('Eingangsauftrag widerrufen');
      akEingangSpeichern(alt.filter(x=>x.anhang!==eintrag.anhang));
      if(!v3)try{await RIDB.del(eintrag.anhang);}
      catch(e){
        // Restore the exact previous list under the same exclusive lock.
        // Never reconstruct from a stale UI item.
        try{akEingangSpeichern(alt);}
        catch(ex){meldung('Datei konnte nicht gelöscht und der Listeneintrag nicht wiederhergestellt werden.');return;}
        throw e;
      }
      if(AK_EINGANG.auswahl===eintrag.anhang)AK_EINGANG.auswahl=null;
      meldung(v3?'Datei aus dem Eingang entfernt. Dateikopie bleibt für die Sicherungsprüfung erhalten.':'Datei aus dem Eingang gelöscht.');
    });
  }catch(e){meldung('Datei konnte nicht aus dem Eingang gelöscht werden.');}
  finally{akEingangFertig();}
}
function akVorschauFreigeben() {
  if (akVorschauUrl) { URL.revokeObjectURL(akVorschauUrl); akVorschauUrl = null; }
}
new MutationObserver(function () {
  if (STATE && (!['akten', 'x'].includes(STATE.ui.modul) || document.body.classList.contains('locked'))) akVorschauFreigeben();
}).observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
async function akDateivorschau(eintrag, ziel,beob=null,seite=0) {
  const k=PROFIL.v===3?rchKontextV3():()=>true;
  const gate=()=>{try{return ziel.isConnected&&!document.body.classList.contains('locked')&&k()&&(PROFIL.v!==3||(beob?(()=>{const z=rchZuBeobachtung(beob);return !!z&&z.f.anhang===eintrag.anhang&&(z.b.dossiers||[]).every(id=>xDossierLesbar(entitaet(id)));})():akEingangSichtbar(akEingangLesen()).some(x=>x.anhang===eintrag.anhang)));}catch(e){return false;}};
  try {
    const blob = await RIDB.get(eintrag.anhang);
    if(!gate())return;
    if (!blob) { ziel.textContent = 'Datei im lokalen Speicher nicht vorhanden.'; return; }
    const bild = /^(image\/(png|jpeg|gif|webp|bmp))$/.test(blob.type);
    if (bild) {
      akVorschauUrl = URL.createObjectURL(blob);
      ziel.replaceChildren(h('img', { src: akVorschauUrl, alt: eintrag.dateiname, style: 'max-width:100%;max-height:60vh;object-fit:contain' }));
    } else if (blob.type === 'application/pdf' && (await blob.slice(0, 5).text()) === '%PDF-') {
      if(!gate())return;
      akVorschauUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      ziel.replaceChildren(h('iframe', { src: akVorschauUrl + (seite ? '#page=' + seite : ''), title: 'PDF-Vorschau: ' + eintrag.dateiname, style: 'width:100%;height:55vh;border:0' }));
    } else if (/^text\/(plain|markdown|csv)$/.test(blob.type) || /\.(txt|md|csv)$/i.test(eintrag.dateiname)) {
      const text = await blob.slice(0, 65536).text();
      if (gate()) ziel.replaceChildren(h('pre', { style: 'white-space:pre-wrap;overflow-wrap:anywhere;max-height:55vh;overflow:auto' }, text + (blob.size > 65536 ? '\n… Vorschau gekürzt' : '')));
    } else ziel.textContent = 'Für dieses Dateiformat ist keine Vorschau verfügbar.';
  } catch (e) { if (ziel.isConnected) ziel.textContent = 'Vorschau konnte nicht geladen werden.'; }
}
async function akEingangZuordnen(eintrag, form) {
  if (AK_EINGANG.arbeit) return;
  const dossier = entitaet(form.elements.dossier.value), fall = form.elements.fall.value;
  const titel = form.elements.titel.value.trim();
  if (!dossier || dossierGesperrt(dossier) || !dossierRechercheBestand().some(function (e) { return e.id === dossier.id; }) ||
      (!PROFIL.recherche.faelle.some(function (f) { return f.id === fall; }) && !(fall === '__neu' && titel))) {
    meldung('Bitte ein verfügbares Dossier und einen Fall wählen oder benennen.'); return;
  }
  const notiz = form.elements.notiz.value, ft = form.elements.fundstelle.value.trim(), ftTyp = form.elements.ftTyp.value;
  const gate=akEingangKontext();
  AK_EINGANG.arbeit = true;
  try {
    await akEingangMitSperre(gate,async()=>{
    const treffer=akEingangSichtbar(akEingangLesen()).filter(x=>x.anhang===eintrag.anhang);
    if(treffer.length!==1){meldung('Datei ist nicht mehr im Eingang.');return;}
    eintrag=treffer[0]; // use confirmed current metadata, not stale UI
    if(!gate()||dossierGesperrt(dossier)||entitaet(dossier.id)!==dossier)throw Error('Zuordnung widerrufen');
    if(PROFIL.v===3){
      const k=rchKontextV3(),r=await bildAktionV3({type:'RECHERCHE_BELEG',dossier:dossier.id,fall:fall==='__neu'?null:fall,
        neuerFall:fall==='__neu'?{titel}:null,art:'Datei',notiz,fundstelle:ft||ftTyp==='ganze Datei'?{typ:ftTyp,wert:ft}:null, eingang:eintrag.anhang},k);
      if(!r?.ok){meldung(r?.grund||'Zuordnung nicht gespeichert. Die Datei bleibt im Eingang.');return;}
      if(!bildSchreibFreigabe())return;
      try{akEingangSpeichern(akEingangLesen().filter(x=>x.anhang!==eintrag.anhang));}
      catch(e){meldung('Zuordnung gespeichert; Eingangsliste konnte nicht nachgeführt werden.');return;}
      AK_EINGANG.auswahl=null;meldung('Datei dem Fall und Dossier zugeordnet.');return;
    }
    const blob = await RIDB.get(eintrag.anhang);
    if (!blob) { meldung('Datei fehlt. Die Zuordnung wurde nicht gespeichert.'); return; }
    if (!akEingangSichtbar(akEingangLesen()).some(function (x) { return x.anhang === eintrag.anhang; })) return;
    if (!gate() || dossierGesperrt(dossier) || entitaet(dossier.id) !== dossier) return;
    if(!akEingangLegacyZuordnungOK()){meldung('Profilstand verändert. Andere Fenster schließen und Anwendung neu laden. Die Datei bleibt im Eingang.');return;}
    const ok = rchSchreiben({ type: 'RECHERCHE_BELEG', dossier: dossier.id, fall: fall === '__neu' ? null : fall,
      neuerFall: fall === '__neu' ? { titel: titel } : null, art: 'Datei', notiz: notiz,
      fundstelle: ft || ftTyp === 'ganze Datei' ? { typ: ftTyp, wert: ft } : null,
      fassung: { anhang: eintrag.anhang, dateiname: eintrag.dateiname, typ: eintrag.typ, groesse: eintrag.groesse, hash: eintrag.hash }
    }, 'Unterlage erfasst');
    if (!ok) return;
    try { akEingangSpeichern(akEingangLesen().filter(x=>x.anhang!==eintrag.anhang)); } catch (e) { /* vergebene Dateien bleiben aus der Eingangsliste gefiltert */ }
    AK_EINGANG.auswahl = null;
    meldung('Datei dem Fall und Dossier zugeordnet.');
    });
  } catch (e) { meldung('Zuordnung nicht gespeichert. Die Datei bleibt im Eingang.'); }
  finally { akEingangFertig(); }
}
/* Auswahl von Fall und Dossier, gemeinsam für Eingang und Meldungen */
function akZuordnungsfelder(id) {
  const fall = h('select', { name: 'fall', id: id + '-fall' },
    h('option', { value: '' }, 'Fall wählen'), PROFIL.recherche.faelle.map(function (f) { return h('option', { value: f.id }, f.titel); }), h('option', { value: '__neu' }, 'Neuen Fall anlegen'));
  const tit = h('input', { id: id + '-titel', name: 'titel', maxlength: 120, disabled: true });
  fall.addEventListener('change', function () { tit.disabled = fall.value !== '__neu'; });
  const dos = h('select', { name: 'dossier', id: id + '-dossier' }, h('option', { value: '' }, 'Dossier wählen'), /* Der lokale Eingang ist unabhängig von missionsgebundenen Freigabestufen.
     Manuell gesperrte Dossiers erscheinen nicht in der Auswahl. */
  dossierRechercheBestand().filter(function (e) {
    return !dossierGesperrt(e);
  }).map(function (e) { return h('option', { value: e.id }, e.id + ' ' + e.name); }));
  return [feldZeile('Fall', fall.id, fall), feldZeile('Neuer Falltitel', tit.id, tit), feldZeile('Dossier', dos.id, dos)];
}
function akEingangAnsicht() {
  akVorschauFreigeben();
  let liste;
  try { liste = akEingangSichtbar(akEingangLesen()); }
  catch (e) { return panel('Eingang', null, h('p', { class: 'note' }, 'Der lokale Eingangsspeicher ist nicht lesbar.')); }
  const cur = liste.find(function (x) { return x.anhang === AK_EINGANG.auswahl; }) || liste[liste.length - 1];
  const seite = h('section', null,
    h('label', { for: 'ak-eingang-datei' }, 'Datei ablegen'),
    h('input', { id: 'ak-eingang-datei', type: 'file', disabled: AK_EINGANG.arbeit, onchange: function (ev) { const f = ev.target.files[0]; ev.target.value = ''; void akEingangAblegen(f); } }),
    h('p', { class: 'note' }, 'Lokal in diesem Browserprofil. Nicht in der Profil-JSON enthalten. Nach Zuordnung über das Fallpaket sicherbar.'),
    !navigator.locks?.request ? h('p',{class:'warn',role:'alert'},'Eingangsänderungen benötigen einen Browser mit Web Locks.') : null,
    h('ul', { class: 'ak-eingang-liste', 'aria-label': 'Dateien im Eingang' }, liste.slice().reverse().map(function (x, i) {
      return h('li', null, h('button', { type: 'button', id: 'ak-eingang-wahl-' + i, title: x.dateiname, 'aria-current': x === cur ? 'true' : null, onclick: function () { AK_EINGANG.auswahl = x.anhang; renderModule(); } }, h('span', { class: 'ak-eingang-name' }, x.dateiname)));
    })));
  if (!cur) return panel('Eingang', null, h('div', { class: 'pad' }, seite, h('p', { class: 'note' }, 'Noch keine Dateien abgelegt.')));
  const vorschau = h('div', { id: 'ak-eingang-vorschau', 'aria-live': 'polite' }, 'Vorschau wird geladen …');
  const wahl = akZuordnungsfelder('ak-eingang');
  const form = h('form', { onsubmit: function (ev) { ev.preventDefault(); void akEingangZuordnen(cur, ev.currentTarget); } }, wahl,
    feldZeile('Fundstellenart', 'ak-eingang-ft-typ', h('select', { id: 'ak-eingang-ft-typ', name: 'ftTyp' }, RCH_FUNDSTELLEN.map(function (x) { return h('option', { value: x }, x); }))),
    feldZeile('Fundstelle (optional)', 'ak-eingang-ft', h('input', { id: 'ak-eingang-ft', name: 'fundstelle', maxlength: 120 })),
    feldZeile('Notiz (optional)', 'ak-eingang-notiz', h('input', { id: 'ak-eingang-notiz', name: 'notiz', maxlength: 300 })),
    h('button', { type: 'submit', id: 'ak-eingang-zuordnen', disabled: AK_EINGANG.arbeit }, 'Zuordnen'));
  setTimeout(function () { if (vorschau.isConnected) void akDateivorschau(cur, vorschau); }, 0);
  return panel('Eingang', null, h('div', { class: 'pad ak-eingang-layout' }, seite,
    h('section', null, h('h3', null, cur.dateiname), vorschau, form,
      h('div', { class: 'row' }, h('button', { type: 'button', id: 'ak-eingang-loeschen', disabled: AK_EINGANG.arbeit,
        onclick: function () {
          bestaetigen('Datei aus dem Eingang löschen?', '„' + cur.dateiname + '“ wird aus dem lokalen Eingang entfernt. Die Originaldatei außerhalb des Terminals bleibt erhalten.',
            'Datei löschen', function () { void akEingangLoeschen(cur); });
        } }, 'Datei löschen')))));
}
