# Shadow Terminal – KI-Formatvorlage für Dossierpakete v1

Diese Datei zusammen mit dem konkreten Rechercheauftrag an ein KI-System geben. Erzeuge ausschließlich ein UTF-8-JSON-Dokument (kein Markdown im File) bzw. ein ZIP mit tatsächlichen lokalen Dateien. Verbindlich bleiben die aktuellen [Struktur-](../../dossier-paket-struktur.js), [Karten-](../../dossier-paket-karte.js), [Beleg-](../../dossier-paket-belege.js) und [Referenzvalidatoren](../../dossier-paket-referenzen.js). Keine erfundenen Quellen, Zitate, Bewertungen, Daten, Orte, Dateien oder Prüfsummen. Öffentlich berichtete Behauptungen von belegten Tatsachen unterscheiden. Unbekannte optionale Angaben weglassen. Keine privaten Adressen, Bewegungsprofile oder unbelegten Personenverknüpfungen erzeugen. Das Format prüft Struktur und Dateiintegrität, nicht Wahrheit.

## Sofort nutzbarer Minimalentwurf

~~~json
{
  "format": "shadow-terminal-dossierpaket",
  "v": 1,
  "dossier": {
    "typ": "Person",
    "name": "Fiktiver Beispielname",
    "land": "DE",
    "beschreibung": "Fiktiver Testeintrag.",
    "notizen": [{"text": "Datum unbekannt."}]
  }
}
~~~

Ein reines JSON genügt ohne Binärdateien. Vollständige fiktive Rundlaufbeispiele: [beispiel.json](beispiel.json), [beispiel.zip](beispiel.zip). Keine Felder erfinden. Alle Zeichenlimits gelten als JavaScript-Stringlänge (UTF-16). Soweit nicht als optional bezeichnet, sind aufgeführte Felder des jeweiligen Objekts Pflicht. Optionale Arrays dürfen fehlen; erforderliche Arrays dürfen nur leer sein, soweit die jeweilige Referenzregel das zulässt.

## Wurzel und Stammdaten

- Pflicht: format exakt shadow-terminal-dossierpaket, v numerisch 1, dossier Objekt.
- Optionale Wurzelfelder: bilder, kartenobjekte, sichtungen, beziehungen, belege, zonen (Arrays); dateien nur leeres Array (keine eigenständigen Dateiverweise).
- dossier: typ Person/Organisation/Ort, name 1–200, land gültiger zweistelliger Szenario-Ländercode (z. B. DE).
- Optional: aliase, eckdaten je bis 100 nichtleere Texte à 1000; beschreibung, erkenntnis je 32000; kurzlage 24000; landHinweis 1000; position {breite,laenge}; notizen bis 1000 {text: 1–32000, optional t}.
- Optional status: null, beobachtet, relevant, abgeschlossen, archiviert, beendet, eliminiert; statusAm nur mit nicht-null status. bedrohung {stufe: ganze Zahl 1–5, begruendung: bis 32000}, nur bei tatsächlich vorliegender Bewertung.
- Optional herkunft (nichtleeres Objekt): quellkennung 1–64, register 1–200, aktualisiert UTC, durch {cn: 1–200, fp: 1–200}. Keine lokale ID, keine erfundene Identität.
- Zeitformat überall: UTC YYYY-MM-DDTHH:mm:ssZ oder mit genau drei Millisekunden. Kalenderdatum muss real sein. 2022-00-00 ist ungültig. Wenn nur das Jahr bekannt ist, als Text in Notiz festhalten; kein Datum erfinden. Bei Pflichtdatum keinen entsprechenden Datensatz erzeugen, solange die Zeitangabe nicht bestätigt ist.
- Kurzlage ohne kurzlageFormat ist Klartext. Optional html-basis oder html-belege: nur korrekt geschachtelte b,strong,i,em,u,div,p,ul,li,br (ohne Attribute); bei html-belege zusätzlich exakt <span data-beleg="b1">[b1]</span> mit existierendem dossierbezogenem Beobachtungs-ID. Kein HTML-Skript, Link, Bild, Stil. Keine erfundenen B-Kennungen.

## Karte

Paketlokale IDs: 1–64 ASCII-Zeichen, beginnend mit Buchstabe, danach Buchstaben/Ziffern/_/-. Über alle Pins, Sichtungen, Zonen, Fälle, Quellen, Fassungen, Beobachtungen, Aussagen, Beziehungen und Beziehungsziele eindeutig. Derselbe Beziehungsziel-Deskriptor darf wiederverwendet werden, wenn identisch. Insbesondere niemals v1 als Fassungs-ID in mehreren Quellen wiederholen: v1,v2,v3 usw.

- position {breite,laenge}: numerisch WGS84, Breite ±85, Länge ±180. Dossierposition erzeugt einen Dossiermarker, keine automatische Sichtung.
- kartenobjekte max. 1000: {id,art:"pin",name:1–60,position}; optional notiz 1500, zwecke (eindeutig: Treffpunkt, Beobachtungspunkt, Übergabe, Unterstand, Fluchtweg, Parkmöglichkeit, Sammelpunkt, Sonstiges), umgebung (Objekt mit optional zufahrt,sicht,flucht,publikum,kameras,nachbarn je 300), t, stand, sichtung.
- sichtungen max. 1000: {id,t,ort:bis 160,text:bis 400}, Ort oder Text nichtleer; optional guete (unbewertet, gesichert, plausibel, unbestaetigt, widerspruechlich, veraltet), quelle 1–160, pin, zone. Pin und Sichtung müssen sich gegenseitig referenzieren. Keine Verbindung aus räumlicher Nähe ableiten. Unbekannte optionale sichtung/pin/zone weglassen; null wird nur bei diesen drei optionalen Links wie fehlend behandelt.
- zonen max.100: {id,name:1–60,form,dossierbezug:boolean,unterlagen:[Beobachtungs-IDs]}; optional notiz 1500, t, stand, standBemerkung 300. Mindestens ein Dossier-/Beleg-/Sichtungsbezug. Unterlagen eindeutig, vorhandene Beobachtungen. Form Kreis {typ:"kreis",position,radius} in Metern 1–1000000; Rechteck {typ:"rechteck",ecken:[position,position]}; Polygon {typ:"polygon",punkte:[position,...]} max.256 Punkte. Geometrievertrag prüft zusätzlich zulässige Spannweite, Kanten, Fläche, Winkel, Überschneidungen und Koordinaten; im Zweifel kleine gültige Geometrie oder keine Zone.
- beziehungen max.1000: {id,ziel:{id,typ,name:1–200,land,optional quellkennung:"P-0001"},typ,richtung,bezug,bewertung,quelle}; optional t. Typ Leitung/Beschäftigung/Unterstellung/Finanzierung/Zugehörigkeit/Kontakt/Nutzung/Aufenthalt/Transport; richtung gerichtet/beidseitig; bezug von/nach; bewertung A1–F6 nur bei vorliegender Bewertung; quelle bis 32000. Ziele werden ausdrücklich einem vorhandenen zugänglichen lokalen Dossier zugeordnet, niemals automatisch erzeugt.

## Belege (Fall → Quelle → Fassung → Beobachtung)

Maximal 1000 Belegknoten insgesamt. IDs global paketlokal eindeutig. Erforderliche Struktur:

- Fall {id,titel:1–120,frage:bis 300,zustand,erfasst,dossierbezug:boolean,pins:[],quellen:[]}. Zustand sammlung/laufend/on-hold/ruhend/abgeschlossen. Optionale bewertung unbewertet/duenn/vorlaeufig/belastbar, begruendung 500, frageFormat (Basis-HTML entspricht exakt frage im Klartext), eintraege (max.200 {art:lage/schritt/frage,text:Basis-HTML mit 1–500 Klartextzeichen,erfasst,optional geaendert}), aussagen, ausschnitt (nur true). Mindestens ein Dossier-, Pin-, Beobachtungs- oder Aussagebezug.
- Quelle {id,art,herkunft:bis 300,erfasst,notiz:bis 300,aktuelleFassung,fassungen:[...]}: art exakt Text oder Datei, niemals Web. URL darf als Herkunftstext angegeben werden; keine automatischen Abrufe. Mindestens eine Fassung, aktuelleFassung vorhandene Fassungs-ID oder null.
- Fassung {id,erfasst,beobachtungen:[]}; bei Textquelle zusätzlich textgroesse (Ganzzahl 0–20971520, tatsächliche Textgröße), bei Dateiquelle stattdessen datei {pfad,dateiname:1–1024,typ:1–1024,optional groesse tatsächliche Byteanzahl, optional hash: SHA-256 klein geschrieben oder null}. Kein Verweis auf eine nicht vorhandene Datei. Dateiquellen erfordern ZIP.
- Beobachtung {id,erfasst,fundstelle,zitat:bis 2000}; fundstelle null oder {typ:1–40,wert:bis 120}; optional dossierbezug boolean (Standard true), pruefung {nuetzlich:boolean,am:UTC oder null,notiz:bis 500}. Zitate nicht erfinden.
- Aussagen (optional, für vorhandene historische Aussagen): {id,text:bis 32000,status:1–80,einschaetzung:1–80,begruendung:bis 32000,dossierbezug:boolean,stuetzend:[],widersprechend:[],erfasst,optional geaendert UTC/null}; jedes Bezugselement {beob:vorhandene Beobachtungs-ID desselben Falls,pruefstand:1–80,geprueftAm:UTC/null}, je Liste keine doppelten IDs. Keine künstliche Bewertung erzeugen.

## Bilder und ZIP

### Anzahl der Aufnahmen als Auftragseingabe

Wenn der Nutzer z. B. „Ich habe ein Profilbild und 4 Aufnahmen“ vorgibt, lege automatisch **genau vier** Galerieeinträge an. Benenne die Dateien verbindlich `bilder/aufnahme.jpg`, `bilder/aufnahme_2.jpg`, `bilder/aufnahme_3.jpg`, `bilder/aufnahme_4.jpg` (bis 60; die erste ohne Suffix, ab der zweiten fortlaufend). Das separat vorhandene Hauptbild heißt `bilder/profil.jpg`. Bei 0 Aufnahmen keine Galerieeinträge; wenn kein Hauptbild angegeben ist, keinen Hauptbildeintrag erzeugen. Das Namensschema gilt als Erzeugungskonvention, bestehende gültige Pakete mit anderen Dateinamen bleiben kompatibel. Wenn nur die Anzahl, aber keine Metadaten bekannt sind, weder Bildbeschreibung noch Zeitpunkt erfinden. Nutzer legt die tatsächlich vorhandenen Bilddateien unter exakt diesen Namen in den Ordner. Alternativ .jpeg, .png oder .webp verwenden, wenn Dateiname und JSON übereinstimmen. Der Import erkennt das tatsächliche Format auch bei abweichender Endung; statisches PNG/WebP wird lokal zu JPEG konvertiert. Originaldateien bleiben außerhalb des Profils erhalten; die konvertierte Kopie kann verkleinert werden, Transparenz wird weiß.

Beispiel für vier Aufnahmen und ein vorhandenes Profilbild (Ausschnitt des vollständigen JSON):

~~~json
"bilder": [
  {"art":"hauptbild","datei":"bilder/profil.jpg"},
  {"art":"galerie","datei":"bilder/aufnahme.jpg"},
  {"art":"galerie","datei":"bilder/aufnahme_2.jpg"},
  {"art":"galerie","datei":"bilder/aufnahme_3.jpg"},
  {"art":"galerie","datei":"bilder/aufnahme_4.jpg"}
]
~~~


- bilder max.61: Hauptbild {art:"hauptbild",datei:"bilder/profil.jpg"} (max.1, kein text oder t); Galerie {art:"galerie",datei:"bilder/aufnahme.jpg", optional text:bis 200, optional t} max.60. Tatsächliches Bild JPEG, PNG oder statisches WebP; Quellen maximal 8 MiB, 4096 je Dimension und 16 MiPixel. JPEG muss dem bisherigen Speichervertrag entsprechen (8-bit RGB/Graustufen, maximal 337482 Bytes) und bleibt bytegenau erhalten. PNG/WebP werden als JPEG bis 337482 Bytes gespeichert; Animationen und andere Formate nicht unterstützt.
- ZIP: dossier.json plus genau die referenzierten Bilddateien unter bilder/ und Belegdateien unter belege/. Optional manifest.json (native vollständige Prüfsummenliste). Ein einziger gemeinsamer äußerer Paketordner ist möglich. Keine beliebigen Unterordner, URLs als Pfade, absoluten Pfade, Backslashes, .., Windows-Gerätenamen, verschlüsselten ZIPs, verschachtelten Archiven oder überzähligen Dateien. Portable ASCII-Dateinamen; beginnen mit Buchstabe/Ziffer, danach Buchstaben/Ziffern/Leerzeichen/_/./-, Endung jpg/jpeg/png/webp bzw. bei Belegen 1–12 alphanumerische Zeichen. Keine kollidierenden Groß-/Kleinschreibungen. Max. 63 Dateien, JSON 1 MiB, Beleg 20 MiB, ZIP und entpackter Gesamtumfang je 64 MiB.
- Nach Änderung nativen Exports veraltetes manifest.json entfernen oder exakt neu berechnen. Ein vorhandenes Manifest bleibt zwingend zu prüfen: {format:"shadow-terminal-dossiermanifest",v:1,dateien:[{pfad,groesse,sha256}]} für alle Dateien außer dem Manifest selbst. Keine erfundenen Prüfsummen.
- Keine Bilder/Dateien vorgeben, wenn sie nicht wirklich geliefert werden. Bei reinem Text lieber JSON ohne Dateireferenzen.

## Vor Ausgabe selbst prüfen

Prüfe alle Pflichtfelder und Zeichenlimits, global eindeutige IDs, echte Kalenderdaten, alle gegenseitigen/auflösbaren Verweise, Dateinamen und tatsächlichen Dateibestand. Verwende nur die dokumentierten Felder. Bei Unsicherheit lasse optionale Angaben weg oder gib außerhalb des JSON einen Hinweis. Die Anwendung zeigt erkannte Fehler gesammelt an; die vollständigen strikten Validatoren entscheiden über die Zulässigkeit. Keine automatische Übernahme fehlerhafter Daten.
