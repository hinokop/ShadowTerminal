# K6a – Rasterquellenvertrag

Basis: 78a58758531a46b4bbb8260d11395ca89de43018, #152 integriert. Verbindlicher [Leitfaden](https://github.com/hinokop/ShadowTerminal/blob/e4ab3d7255450f4d955c1344ef8d55566c8519be/docs/k6-intelligence-umsetzungsleitfaden.md), Abschnitt K6a. Keine neue Quelle, keine neue Freigabe und kein neues Profilformat.

## 1. Charakterisierung vor Umbau

Die bisherige Produktions-API karte-v2-quellen.js auf dem Basiscommit wurde isoliert ausgeführt. Festes JSON enthält 5 vollständige Quell-/Stildefinitionen einschließlich Format, exakter Kachel-URL, kanonischem Speicherkey und WMTS-Übersetzung mit synthetischem Matrixplan sowie Negativ-URL-Prüfungen; 64 Kombinationen aus acht Referenzpunkten (Berlin, Potsdam, Mainz, Düsseldorf, Brooktorkai, Atlantik, Randpunkt, außerhalb Mercator) und acht Zoomwerten, pro Quelle Bereich und Ausschlussreihenfolge. Jährliche RLP-Attribution/Schlüsselpräfix auf YEAR normalisiert, sonst keine Normalisierung. Keine Regeneration im Test. Der neue Pflichtfall wurde gegen die unveränderte Basis ausgeführt (exakter JSON-Vergleich im isolierten JS-Lauf, nicht Node/Browser-CI). Syntax geprüft. Bisherige URL-/Cache-/Dekodier-/Browserproben bleiben erhalten. Keine echte Providerabfrage.
