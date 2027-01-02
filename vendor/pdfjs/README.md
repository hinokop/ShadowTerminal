# pdf.js (nur Textauslesung)

`pdfjs-text.js` enthält den unveränderten Text der Module `build/pdf.min.mjs` und `build/pdf.worker.min.mjs` aus dem npm-Paket `pdfjs-dist` 6.5.438 (Mozilla, [Apache-2.0](LICENSE)). Erzeugt ohne Netz mit `tools/gen-pdfjs.py`; das Skript prüft das Paket gegen die Prüfsumme der npm-Registry (abgefragt am 02.01.2027).

- SHA-256 von `pdfjs-text.js`: `1a75efbdbf803b37b00c4cb37e63b3284e3474c5e5c9b88c8ba5bee0bc3ed787`; `tests/dokumente-text.js` vergleicht sie.
- Nicht mitgeliefert und nie nachgeladen: Zeichentabellen (`cmaps`), Standardschriften, Bilddekoder (`wasm`), Skript-Sandbox. Folge: Text in manchen ostasiatischen PDF fehlt.
- Die Reihe 3.11 scheidet aus: [GHSA-wgrm-67xf-hhpq](https://github.com/advisories/GHSA-wgrm-67xf-hhpq) (Ausführung fremden Codes).
- **Pflege:** Bei Sicherheitsmeldungen zu pdf.js Fassung und Prüfsumme im Skript ändern, neu erzeugen, `LESER` in `dokumente-modul.js` anpassen und die Tests mit den präparierten Dateien ausführen.
