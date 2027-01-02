#!/usr/bin/env python3
"""Erzeugt vendor/pdfjs/pdfjs-text.js aus dem unveränderten npm-Paket pdfjs-dist, ohne Netz:

    npm pack pdfjs-dist@6.5.438
    python3 tools/gen-pdfjs.py pdfjs-dist-6.5.438.tgz

Die Bibliothek gibt es nur als Module; unter file:// lädt der Browser sie nicht unmittelbar. Die Datei enthält deshalb den Text der beiden
Module, den dokumente-modul.js einem Arbeiter-Thread übergibt. Der Text der Module wird nicht verändert. Verwendet wird die Fassung "legacy":
Die andere setzt Sprachfunktionen voraus, die Chromium 143 noch nicht hat, und scheitert dort an einem Teil der Dateien."""
import base64
import hashlib
import json
from pathlib import Path
import sys
import tarfile

VERSION = "6.5.438"
# Angabe der npm-Registry (dist.integrity), am 02.01.2027 abgefragt
INTEGRITY = "sha512-vg8Pw1x+AFKy4AMDvhuWl5cOYV8d698UoEANoFFhc79hqXDnZQqnOXoxw3HG907WHOg1JYOvLhP756boddFxpA=="


def main(source):
    raw = Path(source).read_bytes()
    found = "sha512-" + base64.b64encode(hashlib.sha512(raw).digest()).decode("ascii")
    if found != INTEGRITY:
        raise SystemExit("Paket stimmt nicht mit der hinterlegten Prüfsumme überein: " + found)
    target = Path(__file__).resolve().parent.parent / "vendor" / "pdfjs"
    target.mkdir(parents=True, exist_ok=True)
    with tarfile.open(source) as package:
        def read(name):
            return package.extractfile("package/" + name).read()
        modules = {"version": VERSION, "haupt": read("legacy/build/pdf.min.mjs").decode("utf-8"), "arbeiter": read("legacy/build/pdf.worker.min.mjs").decode("utf-8")}
        licence = read("LICENSE")
    text = ("/* pdf.js " + VERSION + ", Mozilla, Apache-2.0 (LICENSE). Erzeugt von tools/gen-pdfjs.py, nicht von Hand aendern. */\n"
            "self.PDFJS_TEXT = " + json.dumps(modules, ensure_ascii=True) + ";\n").encode("ascii")
    (target / "pdfjs-text.js").write_bytes(text)
    (target / "LICENSE").write_bytes(licence)
    print("pdfjs-text.js", len(text), hashlib.sha256(text).hexdigest())


if __name__ == "__main__":
    main(sys.argv[1])
