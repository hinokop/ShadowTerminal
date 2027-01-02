'use strict';
/* Kleine PDF für die Tests der Dokumentenarbeit, von Hand gebaut: ohne fremde Werkzeuge und mit genau den Eigenschaften, um die es geht.
   seiten: Liste von Seiten, je eine Liste von Zeilen. mehr: { katalog, seite, mittel, schrift, inhalt, objekte } als PDF-Quelltext. */
function pdf(seiten, mehr = {}) {
  const obj = [], text = s => Buffer.from(s.replace(/([\\()])/g, '\\$1'), 'latin1').toString('latin1');
  obj[1] = `<</Type/Catalog/Pages 2 0 R${mehr.katalog || ''}>>`;
  obj[3] = `<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding${mehr.schrift || ''}>>`;
  (mehr.objekte || []).forEach((x, i) => { obj[4 + i] = x; });
  let n = 4 + (mehr.objekte || []).length; const kinder = [];
  for (const zeilen of seiten) {
    const inhalt = 'BT /F1 11 Tf 50 780 Td 14 TL ' + zeilen.map(z => `(${text(z)}) Tj T*`).join(' ') + ' ET' + (mehr.inhalt || '');
    obj[n] = `<</Length ${inhalt.length}>>stream\n${inhalt}\nendstream`;
    obj[n + 1] = `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents ${n} 0 R/Resources<</Font<</F1 3 0 R>>${mehr.mittel || ''}>>${mehr.seite || ''}>>`;
    kinder.push(`${n + 1} 0 R`); n += 2;
  }
  obj[2] = `<</Type/Pages/Count ${kinder.length}/Kids[${kinder.join(' ')}]>>`;
  let s = '%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'; const ort = [];
  for (let i = 1; i < n; i++) { ort[i] = s.length; s += `${i} 0 obj\n${obj[i]}\nendobj\n`; }
  const x = s.length;
  s += `xref\n0 ${n}\n0000000000 65535 f \n` + ort.slice(1).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF\n`;
  return Buffer.from(s, 'latin1');
}
/* Öffnen löst Skript, Formular, Verweis und Abrufe aus, wenn ein Programm das zulässt */
const FALLE = ['Netzfalle mit Prüfwort'], falle = () => pdf([FALLE], {
  katalog: '/OpenAction<</S/JavaScript/JS(app.launchURL\\("https://falle.example/js"\\))>>/AA<</WC<</S/URI/URI(https://falle.example/aa)>>>>',
  seite: '/Annots[<</Type/Annot/Subtype/Link/Rect[0 0 99 99]/A<</S/URI/URI(https://falle.example/uri)>>>>]', mittel: '/XObject<</I1 4 0 R>>', inhalt: ' q 99 0 0 99 0 0 cm /I1 Do Q',
  objekte: ['<</Type/XObject/Subtype/Image/Width 9/Height 9/ColorSpace/DeviceRGB/BitsPerComponent 8/F<</FS/URL/F(https://falle.example/bild.jpg)>>/FFilter/DCTDecode/Length 0>>stream\n\nendstream'] });
/* Aufbau der Lücke GHSA-wgrm-67xf-hhpq: Programmtext dort, wo eine Zahl stehen müsste */
const matrix = () => pdf([['Matrixprobe']], { schrift: '/FontMatrix[1 2 3 4 5 (1\\); self.postMessage\\({shadow:"seite",text:"CODE AUSGEFUEHRT",gut:true}\\); //)]' });
/* Mit Benutzerkennwort verschlüsselt (erzeugt mit pikepdf, Inhalt: eine Zeile) */
const KENNWORT = Buffer.from('JVBERi0xLjcKJb/3ov4KMSAwIG9iago8PCAvRXh0ZW5zaW9ucyA8PCAvQURCRSA8PCAvQmFzZVZlcnNpb24gLzEuNyAvRXh0ZW5zaW9uTGV2ZWwgOCA+PiA+PiAvUGFnZXMgMiAwIFIgL1R5cGUgL0NhdGFsb2cgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL0NvdW50IDEgL0tpZHMgWyAzIDAgUiBdIC9UeXBlIC9QYWdlcyA+PgplbmRvYmoKMyAwIG9iago8PCAvQ29udGVudHMgNCAwIFIgL01lZGlhQm94IFsgMCAwIDU5NSA4NDIgXSAvUGFyZW50IDIgMCBSIC9SZXNvdXJjZXMgPDwgL0ZvbnQgPDwgL0YxIDUgMCBSID4+ID4+IC9UeXBlIC9QYWdlID4+CmVuZG9iago0IDAgb2JqCjw8IC9MZW5ndGggODAgL0ZpbHRlciAvRmxhdGVEZWNvZGUgPj4Kc3RyZWFtChoRzl2L6NYqj8dHiVXXuIbMkqtYhQsmT4DituZ6tL5Vn9r6Ydasq5g/l1EUB+8JTkEkKpv9Tdju0Nk5MEXqf/UcJJwujA5i48FcdkPoHk9aCmVuZHN0cmVhbQplbmRvYmoKNSAwIG9iago8PCAvQmFzZUZvbnQgL0hlbHZldGljYSAvRW5jb2RpbmcgL1dpbkFuc2lFbmNvZGluZyAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQgPj4KZW5kb2JqCjYgMCBvYmoKPDwgL0NGIDw8IC9TdGRDRiA8PCAvQXV0aEV2ZW50IC9Eb2NPcGVuIC9DRk0gL0FFU1YzIC9MZW5ndGggMzIgPj4gPj4gL0ZpbHRlciAvU3RhbmRhcmQgL0xlbmd0aCAyNTYgL08gPGFjMWJjODg5NjNmMzI5ZTNjY2I1MzE2ZmVkMTg2NmRjZTE4MzU1YmZkOTYyYWFkYmZkNzI5YzY4NmJmNGJkYzQ4NmI5NGYxMDk1YWI2MjA0MjNhNWQzZjM3N2NlOTM3MD4gL09FIDw4NGY0Mzc5NDYzNTAxM2M1OTMwZGQ3NWYzZjM1NWMzYTkwYmIxMGI4MmYyOWU2Y2UxMjBlOTJjNDUyMzJhNzM4PiAvUCAtMTAyOCAvUGVybXMgPDg3MDE4MTliZTZhYmE2YjJhNDNmZGEwZTVjOTNiOTViPiAvUiA2IC9TdG1GIC9TdGRDRiAvU3RyRiAvU3RkQ0YgL1UgPGM4ZDJkNzkzYzYwYjZlMTEzOTRkMmU2MzBhYzdkOTQ1YWRlMjQ2YmQ2ODZlNTI0MWY2ZWZiMDEyOTlmZTEwMDM2M2YzODhmNjEyNjVhY2ZjMTUzOTdiOTJmZjM4M2I3Yz4gL1VFIDxmMWYwMjdjZTRmM2U1NjI1NjEyOGU1MmFkZDE0MTBjYmI5MWU1YWVmOWMzOWY4MGJkY2IzMmMyYTRjMDBiMjg4PiAvViA1ID4+CmVuZG9iagp4cmVmCjAgNwowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMTUgMDAwMDAgbiAKMDAwMDAwMDEzMCAwMDAwMCBuIAowMDAwMDAwMTg5IDAwMDAwIG4gCjAwMDAwMDAzMTcgMDAwMDAgbiAKMDAwMDAwMDQ2OCAwMDAwMCBuIAowMDAwMDAwNTY1IDAwMDAwIG4gCnRyYWlsZXIgPDwgL1Jvb3QgMSAwIFIgL1NpemUgNyAvSUQgWzxhMDJlNzgyZmY2ODE0MjdiNDBlNTNmZWEwNzQwYWFiMT48YTAyZTc4MmZmNjgxNDI3YjQwZTUzZmVhMDc0MGFhYjE+XSAvRW5jcnlwdCA2IDAgUiA+PgpzdGFydHhyZWYKMTExNQolJUVPRgo=', 'base64');
module.exports = { pdf, falle, matrix, KENNWORT };
