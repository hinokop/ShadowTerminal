# pdf.js (nur Textauslesung)

`pdfjs-text.js` enthält den unveränderten Text der Module `legacy/build/pdf.min.mjs` und `legacy/build/pdf.worker.min.mjs` aus dem npm-Paket `pdfjs-dist` 6.5.438 (Mozilla, [Apache-2.0](LICENSE)). Erzeugt ohne Netz mit `tools/gen-pdfjs.py`; das Skript prüft das Paket gegen die Prüfsumme der npm-Registry (abgefragt am 02.01.2027).

- SHA-256 von `pdfjs-text.js`: `89bd676f461b61ab2945e386463e7873fdf303f1f14e267963a660292b61c886`; `tests/dokumente-text.js` vergleicht sie.
- Die Fassung `legacy` bringt fehlende Sprachfunktionen selbst mit. Die andere Fassung braucht unter anderem `Math.sumPrecise`. Ohne diese Funktion meldet sie geschützte Dateien als „nicht lesbar“; genau so fiel der CI-Lauf 53233024659 mit Chromium 143 aus, während das neuere Chromium vor Ort grün war.
- Nicht mitgeliefert und nie nachgeladen: Zeichentabellen (`cmaps`), Standardschriften, Bilddekoder (`wasm`), Skript-Sandbox. Folge: Text in manchen ostasiatischen PDF fehlt.
- Die Reihe 3.11 scheidet aus: [GHSA-wgrm-67xf-hhpq](https://github.com/advisories/GHSA-wgrm-67xf-hhpq) (Ausführung fremden Codes).
- **Pflege:** Bei Sicherheitsmeldungen zu pdf.js Fassung und Prüfsumme im Skript ändern, neu erzeugen, `LESER` in `dokumente-modul.js` anpassen und die Tests mit den präparierten Dateien ausführen.
