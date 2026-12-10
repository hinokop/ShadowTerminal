#!/usr/bin/env python3
"""Offline-Entnahme aus einer V5-Einzelsicherung (shadow-terminal-nutzlastsicherung v1).

Rein lesend gegenüber Anwendung und Profil: liest genau eine JSON-Sicherung,
prüft Format, Prüfsummen und Metadaten und schreibt den Inhalt als neue Datei
neben die Sicherung (Bild als .jpg, Datei unter ihrem Dateinamen). Vorhandene
Dateien werden nie überschrieben. Keine Rückübernahme in die Anwendung; den
entnommenen Inhalt bei Bedarf dort als Bild oder Datei neu hinzufügen.

Aufruf:  py -3 tools\\nutzlast-extrahieren.py <sicherung.json> [zielordner]
         python3 tools/nutzlast-extrahieren.py <sicherung.json> [zielordner]
"""
import base64, hashlib, json, pathlib, re, sys

FORMAT, PREFIX, MAX_TEXT = 'shadow-terminal-nutzlastsicherung', 'data:image/jpeg;base64,', 29 * 1024 * 1024


class Ungueltig(Exception):
    pass


def pruefen(bedingung, grund):
    if not bedingung:
        raise Ungueltig(grund)


def js_json(obj):
    # JSON.stringify preserves ordinary Unicode but escapes isolated
    # UTF-16 surrogates. json.loads joins valid escaped surrogate pairs.
    # Python ensure_ascii=False alone emits a literal lone surrogate.
    text = json.dumps(obj, ensure_ascii=False, separators=(',', ':'))
    return re.sub(r'[\ud800-\udfff]', lambda m: '\\u%04x' % ord(m[0]), text)


def sicherer_name(name, ersatz):
    name = pathlib.PureWindowsPath(str(name or '')).name
    name = pathlib.PurePosixPath(name).name
    name = re.sub(r'[\x00-\x1f\ud800-\udfff<>:"/\\|?*]', '_', name).strip(' .')
    if not name or name.upper().split('.')[0] in {'CON', 'PRN', 'AUX', 'NUL', *(f'COM{i}' for i in range(1, 10)), *(f'LPT{i}' for i in range(1, 10))}:
        name = ersatz
    return name


# Limit the entire component, not just the original name. Keep a margin
# below NTFS's 255 UTF-16 units and common POSIX 255-byte components.
KOMPONENTE_MAX = 240


def passt(name):
    return len(name.encode('utf-16-le')) // 2 <= KOMPONENTE_MAX and len(name.encode('utf-8')) <= KOMPONENTE_MAX


def zielname(stem, name, key):
    stem = sicherer_name(stem, 'sicherung')
    normal = f'{stem}-{name}'
    if passt(normal):
        return normal
    # A stable short prefix still identifies the original payload.
    # Preserve a reasonable extension; truncate on code-point boundaries.
    suffix = pathlib.PurePosixPath(name).suffix
    if len(suffix.encode('utf-8')) > 32:
        suffix = ''
    base = name[:-len(suffix)] if suffix else name
    prefix = key + '-'
    part = ''
    for char in base:
        if not passt(prefix + part + char + suffix):
            break
        part += char
    return prefix + (part.rstrip(' .') or 'nutzlast') + suffix


def entnehmen(quelle, ziel=None):
    quelle = pathlib.Path(quelle)
    with quelle.open('rb') as f:
        roh = f.read(MAX_TEXT + 1)
    pruefen(0 < len(roh) <= MAX_TEXT, 'Datei leer oder über der Formatgrenze')
    text = roh.decode('utf-8')  # strict, BOM would fail json.loads below
    j = json.loads(text)
    pruefen(isinstance(j, dict) and j.get('format') == FORMAT and j.get('v') == 1, 'Kein shadow-terminal-nutzlastsicherung v1')
    pruefen(list(j) == ['format', 'v', 'art', 'key', 'daten', 'pruefsumme'], 'Unerwarteter Aufbau')
    inhalt = {k: j[k] for k in ('format', 'v', 'art', 'key', 'daten')}
    p = j['pruefsumme']
    pruefen(p.get('verfahren') == 'SHA-256 UTF-16LE', 'Prüfverfahren unbekannt')
    pruefen(hashlib.sha256(js_json(inhalt).encode('utf-16-le', 'surrogatepass')).hexdigest() == p.get('sha256'), 'Prüfsumme der Sicherung abweichend')
    d, key = j['daten'], j['key']
    if j['art'] == 'dateien':
        pruefen(re.fullmatch(r'ANH-(?:V3|ID|E)-[a-f0-9]{32}|ANH-PAKET-[a-f0-9]{64}', key or ''), 'Dateischlüssel ungültig')
        daten = base64.b64decode(d['base64'], validate=True)
        pruefen(len(daten) == d['groesse'] and hashlib.sha256(daten).hexdigest() == d['sha256'], 'Dateiprüfsumme abweichend')
        name = sicherer_name(d.get('dateiname'), key + '.bin')
        info = f"{d['objekt']} · {len(daten)} Bytes · MIME {d['blobTyp']!r} · lastModified {d['lastModified']}"
    elif j['art'] == 'bilder':
        ref, r = d['ref'], d['roh']
        pruefen(key == 'B1-' + ref['hash'] and ref['id'] == key and len(r) == ref['laenge'], 'Bildreferenz passt nicht')
        pruefen(hashlib.sha256(r.encode('utf-16-le', 'surrogatepass')).hexdigest() == ref['hash'], 'Bildprüfsumme abweichend')
        pruefen(r.startswith(PREFIX), 'Kein JPEG-Rohtext')
        daten = base64.b64decode(r[len(PREFIX):], validate=True)
        name, info = key + '.jpg', f'JPEG · {len(daten)} Bytes'
    else:
        raise Ungueltig('Art unbekannt')
    ordner = pathlib.Path(ziel) if ziel else quelle.parent
    aus = ordner / zielname(quelle.stem, name, key)
    with open(aus, 'xb') as f:  # never overwrite
        f.write(daten)
    return aus, info


def main(argv):
    if len(argv) not in (2, 3):
        print(__doc__.strip(), file=sys.stderr)
        return 2
    try:
        aus, info = entnehmen(*argv[1:])
    except FileExistsError as e:
        print(f'Nicht entnommen: Zieldatei existiert bereits ({e.filename})', file=sys.stderr)
        return 1
    except (Ungueltig, ValueError, KeyError, TypeError, UnicodeDecodeError, OSError) as e:
        print(f'Nicht entnommen: {e}', file=sys.stderr)
        if isinstance(e, OSError):
            print('Bei zu langem Zielpfad bitte einen kurzen, bestehenden Zielordner angeben.', file=sys.stderr)
        return 1
    print(f'Entnommen: {aus} ({info})')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
