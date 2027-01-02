#!/usr/bin/env python3
"""Fetches the feeds listed in meldungen-quellen.js for the local bridge (docs/meldungen.md).

The browser names a source id, never an address. Only https, only public addresses, the connection goes to the
address that was checked, redirects stay on the host of the source, size and time are limited, no cookies.

Manual check of every source:  python terminal_feeds.py --check [ID ...]
"""

import http.client
import ipaddress
import json
from pathlib import Path
import re
import socket
import ssl
import sys
import threading
import time
import urllib.parse
import zlib

LIST_FILE = "meldungen-quellen.js"
AGENT = "ShadowTerminal/1 (local reader)"   # GDACS rejects "Mozilla/5.0"
MAX_BYTES = 1024 * 1024      # after decompression
MAX_SECONDS = 10.0           # one fetch including redirects
MAX_REDIRECTS = 2
MAX_PARALLEL = 3
MIN_INTERVAL = 60.0          # per source or entry, failures included; earlier requests get the previous answer
MAX_WAITING = 24             # requests of the page that may wait at the same time
MAX_KEYS = 1000              # different requests within one interval; more are refused, never sent
CACHE_BYTES = 24 * 1024 * 1024
SOURCE_ID = re.compile(r"[A-Z0-9][A-Z0-9-]{1,23}")
ENTRY = re.compile(r"[A-Za-z0-9][A-Za-z0-9._-]{0,159}")
CHARSETS = re.compile(r"utf-?8|utf-?16(?:le|be)?|us-ascii|ascii|iso-?8859-?(?:[1-9]|1[013-6])|latin-?1|windows-125[0-8]|cp125[0-8]", re.I)
FORMATS = ("xml", "nina", "swpc", "aa")


class FeedRefused(Exception):
    """The request itself is not allowed."""


class FeedError(Exception):
    """The source did not deliver a usable answer."""


def _checked_url(url):
    if not isinstance(url, str) or not re.fullmatch(r"[\x21-\x7e]{1,500}", url):
        raise ValueError("address")
    parts = urllib.parse.urlsplit(url)
    if parts.scheme != "https" or not parts.hostname or parts.username is not None or parts.password is not None or parts.port not in (None, 443) or parts.fragment:
        raise ValueError("address")
    return parts


def load_sources(path):
    """Strict JSON between the two markers; any irregular entry invalidates the whole list."""
    text = Path(path).read_text(encoding="utf-8")
    match = re.search(r"/\*JSON-ANFANG\*/(.*)/\*JSON-ENDE\*/", text, re.S)
    if not match:
        raise ValueError("source list")
    sources = {}
    for item in json.loads(match.group(1)):
        ident = item["id"]
        if not SOURCE_ID.fullmatch(ident) or ident in sources or item["format"] not in FORMATS:
            raise ValueError("source " + str(ident))
        host = _checked_url(item["url"]).hostname
        details = item.get("details", {})
        for name, template in details.items():
            # The placeholder may only stand in the path: no entry can reach another host.
            if name not in ("geo", "text") or template.count("{entry}") != 1:
                raise ValueError("details " + ident)
            parts = _checked_url(template.replace("{entry}", "x"))
            if parts.hostname != host or "{entry}" not in urllib.parse.urlsplit(template).path:
                raise ValueError("details " + ident)
        sources[ident] = {"url": item["url"], "format": item["format"], "details": dict(details)}
    return sources


def public_address(address):
    ip = ipaddress.ip_address(address.split("%")[0])
    if ip.version == 6:
        if ip.ipv4_mapped or ip.sixtofour or ip.teredo:
            return False
        if ip in ipaddress.ip_network("64:ff9b::/96"):   # NAT64 of the provider: judge the embedded address
            ip = ipaddress.ip_address(int(ip) & 0xFFFFFFFF)
    return ip.is_global and not ip.is_multicast


def resolve(host, port):
    return list(dict.fromkeys(info[4][0] for info in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)))


# Public root certificates, added to those of the system and only for these requests. Windows fetches a root from its
# update service when one of its own programs first meets it; Python reads the store but never triggers that, so two
# sources failed although browsers opened them. They apply to every source of the list, not to the rest of the system.
# Origin, expiry and removal: docs/meldungen.md, section on the bridge.
# GlobalSign Root E46 (AA), SHA-256 CBB9C44D84B8043E1050EA31A69F514955D7BFD2E2C6B49301019AD61D9F5058
# ISRG Root X2 (BUNDESTAG), SHA-256 69729B8E15A86EFC177A57AFB7171DFC64ADD28C2FCA8CF1507E34453CCB1470
ROOTS = """\
-----BEGIN CERTIFICATE-----
MIICCzCCAZGgAwIBAgISEdK7ujNu1LzmJGjFDYQdmOhDMAoGCCqGSM49BAMDMEYx
CzAJBgNVBAYTAkJFMRkwFwYDVQQKExBHbG9iYWxTaWduIG52LXNhMRwwGgYDVQQD
ExNHbG9iYWxTaWduIFJvb3QgRTQ2MB4XDTE5MDMyMDAwMDAwMFoXDTQ2MDMyMDAw
MDAwMFowRjELMAkGA1UEBhMCQkUxGTAXBgNVBAoTEEdsb2JhbFNpZ24gbnYtc2Ex
HDAaBgNVBAMTE0dsb2JhbFNpZ24gUm9vdCBFNDYwdjAQBgcqhkjOPQIBBgUrgQQA
IgNiAAScDrHPt+ieUnd1NPqlRqetMhkytAepJ8qUuwzSChDH2omwlwxwEwkBjtjq
R+q+soArzfwoDdusvKSGN+1wCAB16pMLey5SnCNoIwZD7JIvU4Tb+0cUB+hflGdd
yXqBPCCjQjBAMA4GA1UdDwEB/wQEAwIBhjAPBgNVHRMBAf8EBTADAQH/MB0GA1Ud
DgQWBBQxCpCPtsad0kRLgLWi5h+xEk8blTAKBggqhkjOPQQDAwNoADBlAjEA31SQ
7Zvvi5QCkxeCmb6zniz2C5GMn0oUsfZkvLtoURMMA/cVi4RguYv/Uo7njLwcAjA8
+RHUjE7AwWHCFUyqqx0LMV87HOIAl0Qx5v5zli/altP+CAezNIm8BZ/3Hobui3A=
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIICGzCCAaGgAwIBAgIQQdKd0XLq7qeAwSxs6S+HUjAKBggqhkjOPQQDAzBPMQsw
CQYDVQQGEwJVUzEpMCcGA1UEChMgSW50ZXJuZXQgU2VjdXJpdHkgUmVzZWFyY2gg
R3JvdXAxFTATBgNVBAMTDElTUkcgUm9vdCBYMjAeFw0yMDA5MDQwMDAwMDBaFw00
MDA5MTcxNjAwMDBaME8xCzAJBgNVBAYTAlVTMSkwJwYDVQQKEyBJbnRlcm5ldCBT
ZWN1cml0eSBSZXNlYXJjaCBHcm91cDEVMBMGA1UEAxMMSVNSRyBSb290IFgyMHYw
EAYHKoZIzj0CAQYFK4EEACIDYgAEzZvVn4CDCuwJSvMWSj5cz3es3mcFDR0HttwW
+1qLFNvicWDEukWVEYmO6gbf9yoWHKS5xcUy4APgHoIYOIvXRdgKam7mAHf7AlF9
ItgKbppbd9/w+kHsOdx1ymgHDB/qo0IwQDAOBgNVHQ8BAf8EBAMCAQYwDwYDVR0T
AQH/BAUwAwEB/zAdBgNVHQ4EFgQUfEKWrt5LSDv6kviejM9ti6lyN5UwCgYIKoZI
zj0EAwMDaAAwZQIwe3lORlCEwkSHRhtFcP9Ymd70/aTSVaYgLXTWNLxBo1BfASdW
tL4ndQavEi51mI38AjEAi/V3bNTIZargCyzuFJ0nN6T5U6VR5CmD1/iQMVtCnwr1
/q4AaOeMSQ+2b1tbFfLn
-----END CERTIFICATE-----
"""


def default_context():
    context = ssl.create_default_context()
    context.load_verify_locations(cadata=ROOTS)
    return context


class _Connection(http.client.HTTPSConnection):
    """Connects to the address that was checked; the certificate is still verified against the host name."""

    def __init__(self, host, address, port, context, timeout):
        super().__init__(host, port, timeout=timeout, context=context)
        self._address = address

    def connect(self):
        raw = socket.create_connection((self._address, self.port), self.timeout)
        try:
            self.sock = self._context.wrap_socket(raw, server_hostname=self.host)
        except BaseException:
            raw.close()
            raise


def _decode(raw, content_type):
    if raw.startswith(b"\xef\xbb\xbf"):
        return raw[3:].decode("utf-8", "replace")
    if raw.startswith((b"\xff\xfe", b"\xfe\xff")):
        return raw.decode("utf-16", "replace")
    match = re.search(r"charset=[\"']?([A-Za-z0-9._-]+)", content_type or "", re.I)
    declared = re.match(rb"\s*<\?xml[^>]*encoding=[\"']([A-Za-z0-9._-]+)", raw[:300])
    name = match.group(1) if match else declared.group(1).decode("ascii") if declared else "utf-8"
    # Python knows many codecs that are no text encodings of a web page; anything unknown is read as UTF-8.
    return raw.decode(name if CHARSETS.fullmatch(name) else "utf-8", "replace")


def _plausible(text, form):
    """A status of 200 proves nothing: some servers answer a refusal as a page."""
    head = text.lstrip()[:4000]
    if form != "xml":
        return head[:1] in ("[", "{")
    first = re.search(r"<([A-Za-z][\w.:-]*)", re.sub(r"<!--.*?-->|<\?.*?\?>", "", head, flags=re.S))
    return bool(first) and first.group(1).lower() in ("rss", "feed", "rdf:rdf")


class FeedFetcher:
    def __init__(self, sources, resolver=resolve, address_ok=public_address, context=None, port=443, clock=time.monotonic):
        self.sources = sources
        self._resolver, self._address_ok, self._port, self._clock = resolver, address_ok, port, clock
        self._context = context or default_context()
        self._context.set_alpn_protocols(["http/1.1"])   # like the standard library; some servers answer 403 without it
        self._slots = threading.BoundedSemaphore(MAX_PARALLEL)
        self._lock = threading.Lock()
        self._key_locks, self._cache, self._tries = {}, {}, {}   # [lock, users], answers, (time, error or None)
        self._waiting = 0

    # ---- request of the browser -------------------------------------------------
    def op(self, request):
        ident = request.get("id")
        if not isinstance(ident, str) or ident not in self.sources:
            raise FeedRefused
        source = self.sources[ident]
        if set(request) == {"op", "id"}:
            url, form, key = source["url"], source["format"], (ident,)
        elif set(request) == {"op", "id", "detail", "entry"}:
            detail, entry = request["detail"], request["entry"]
            if not isinstance(detail, str) or detail not in source["details"] or not isinstance(entry, str) or not ENTRY.fullmatch(entry) or ".." in entry:
                raise FeedRefused
            url, form, key = source["details"][detail].replace("{entry}", entry), "json", (ident, detail, entry)
        else:
            raise FeedRefused
        try:
            return self.fetch(key, url, form)
        except FeedError as exc:
            return {"error": str(exc)}

    def fetch(self, key, url, form):
        with self._lock:
            if self._waiting >= MAX_WAITING:
                raise FeedError("Zu viele Abrufe zugleich")
            self._waiting += 1
            entry = self._key_locks.setdefault(key, [threading.Lock(), 0])
            entry[1] += 1
        try:
            with entry[0]:
                return self._fetch(key, url, form)
        finally:
            with self._lock:
                self._waiting -= 1
                entry[1] -= 1
                if not entry[1]:   # nobody holds or waits for it any more
                    del self._key_locks[key]

    def _fetch(self, key, url, form):
        now = self._clock()
        with self._lock:
            old, tried = self._cache.get(key), self._tries.get(key)
            if tried and now - tried[0] < MIN_INTERVAL:
                if tried[1]:
                    raise FeedError(tried[1])
                if old:
                    return self._answer(old, True)
                raise FeedError("Zu viele Abrufe zugleich")   # the answer had to make room; the interval still holds
            self._tries = {k: v for k, v in self._tries.items() if now - v[0] < MIN_INTERVAL}
            if len(self._tries) >= MAX_KEYS:
                raise FeedError("Zu viele Abrufe zugleich")
        if not self._slots.acquire(timeout=2 * MAX_SECONDS):
            raise FeedError("Zu viele Abrufe zugleich")   # nothing was sent: no attempt of this source
        try:
            new = self._load(url, form, old)
        except FeedError as exc:
            with self._lock:
                self._tries[key] = (self._clock(), str(exc))
            raise
        finally:
            self._slots.release()
        same = new is None
        if same:   # 304
            new = dict(old, at=self._clock(), fetched=_now())
        self._store(key, new)
        return self._answer(new, same)

    @staticmethod
    def _answer(entry, same):
        return {"ok": True, "text": entry["text"], "fetched": entry["fetched"], "same": same}

    def _store(self, key, entry):
        entry["size"] = len(entry["text"].encode("utf-8", "replace"))
        with self._lock:
            self._tries[key] = (entry["at"], None)
            self._cache.pop(key, None)
            self._cache[key] = entry
            total = sum(x["size"] for x in self._cache.values())
            while total > CACHE_BYTES and len(self._cache) > 1:
                total -= self._cache.pop(next(iter(self._cache)))["size"]

    # ---- network ----------------------------------------------------------------
    def _load(self, url, form, old):
        end = time.monotonic() + MAX_SECONDS
        host = _checked_url(url).hostname
        for _step in range(MAX_REDIRECTS + 1):
            result = self._request(url, end, old)
            if "location" not in result:
                break
            target = urllib.parse.urljoin(url, result["location"])
            try:
                parts = _checked_url(target.split("#")[0])
            except ValueError:
                raise FeedError("Weiterleitung abgewiesen")
            if parts.hostname != host:
                raise FeedError("Weiterleitung zu einem anderen Server abgewiesen")
            url = parts.geturl()
        else:
            raise FeedError("Zu viele Weiterleitungen")
        if result.get("unchanged"):
            return None
        text = _decode(result["raw"], result["type"])
        if not _plausible(text, form):
            raise FeedError("Antwort ist kein Feed")
        return {"text": text, "fetched": _now(), "at": self._clock(), "etag": result["etag"], "modified": result["modified"]}

    def _request(self, url, end, old):
        parts = _checked_url(url)
        try:
            addresses = self._resolver(parts.hostname, self._port)
        except (OSError, UnicodeError):
            raise FeedError("Server nicht gefunden")
        # One private address among the answers is enough to refuse: no choice for whoever controls the name.
        if not addresses or not all(self._address_ok(a) for a in addresses):
            raise FeedError("Adresse des Servers abgewiesen")
        connection = timer = None
        expired = threading.Event()
        try:
            for number, address in enumerate(addresses[:4]):
                left = end - time.monotonic()
                if left <= 0:
                    raise FeedError("Zeitüberschreitung")
                connection = _Connection(parts.hostname, address, self._port, self._context, min(left, 4.0) if number + 1 < len(addresses[:4]) else left)
                try:
                    connection.connect()
                    break
                except ssl.SSLCertVerificationError as problem:
                    # 20 and 2: the issuer is unknown here, usually a root certificate Windows has not fetched yet
                    raise FeedError("Zertifikat nicht prüfbar, Aussteller auf diesem Rechner unbekannt" if problem.verify_code in (2, 20) else "Zertifikat abgewiesen")
                except ssl.SSLError:
                    raise FeedError("Zertifikat oder Verschlüsselung abgewiesen")
                except OSError:
                    connection.close()
                    if number + 1 == len(addresses[:4]):
                        raise FeedError("Keine Verbindung")
            # Socket timeouts restart with every byte; the timer limits the whole answer.
            sock = connection.sock

            def expire():
                expired.set()
                try:
                    sock.shutdown(socket.SHUT_RDWR)
                except OSError:
                    pass

            timer = threading.Timer(max(0.05, end - time.monotonic()), expire)
            timer.daemon = True
            timer.start()
            headers = {"User-Agent": AGENT, "Accept": "application/rss+xml, application/atom+xml, application/xml, application/json, text/xml;q=0.9, */*;q=0.1",
                       "Accept-Encoding": "gzip", "Connection": "close"}
            if old and old["etag"]:
                headers["If-None-Match"] = old["etag"]
            if old and old["modified"]:
                headers["If-Modified-Since"] = old["modified"]
            path = parts.path or "/"
            connection.request("GET", path + ("?" + parts.query if parts.query else ""), headers=headers)
            response = connection.getresponse()
            if response.status in (301, 302, 303, 307, 308):
                location = response.getheader("Location")
                if not location:
                    raise FeedError("Weiterleitung abgewiesen")
                return {"location": location}
            if response.status == 304 and old:
                return {"unchanged": True}
            if response.status != 200:
                raise FeedError(f"Server meldet {response.status}")
            return {"raw": self._body(response), "type": response.getheader("Content-Type"),
                    "etag": _validator(response.getheader("ETag")), "modified": _validator(response.getheader("Last-Modified"))}
        except FeedError:
            if expired.is_set():   # the cut connection may look like a short or damaged answer
                raise FeedError("Zeitüberschreitung")
            raise
        except (OSError, http.client.HTTPException, zlib.error, ValueError):
            raise FeedError("Zeitüberschreitung" if expired.is_set() or time.monotonic() >= end else "Übertragung abgebrochen")
        finally:
            if timer:
                timer.cancel()
            if connection:
                connection.close()

    @staticmethod
    def _body(response):
        encoding = (response.getheader("Content-Encoding") or "identity").strip().lower()
        if encoding not in ("identity", "gzip", "x-gzip"):
            raise FeedError("Kodierung nicht unterstützt")
        unpack = zlib.decompressobj(16 + zlib.MAX_WBITS) if "gzip" in encoding else None
        parts, size = [], 0
        while True:
            chunk = response.read(65536)
            if not chunk:
                break
            if unpack:
                # At most one byte beyond the limit is ever unpacked.
                chunk = unpack.decompress(chunk, MAX_BYTES + 1 - size)
            size += len(chunk)
            if size > MAX_BYTES or (unpack and unpack.unconsumed_tail):
                raise FeedError("Antwort zu groß")
            parts.append(chunk)
        if unpack and (not unpack.eof or unpack.unused_data.strip(b"\0")):   # cut short, or more data after the end
            raise FeedError("Übertragung abgebrochen")
        if response.length:   # announced but not delivered
            raise FeedError("Übertragung abgebrochen")
        return b"".join(parts)


def _validator(value):
    return value if value and re.fullmatch(r"[\x20-\x7e]{1,300}", value) else None


def _now():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def make_fetcher(folder):
    return FeedFetcher(load_sources(Path(folder) / LIST_FILE))


def check(folder, wanted):
    fetcher = make_fetcher(folder)
    unknown = [x for x in wanted if x not in fetcher.sources]
    if unknown:
        raise SystemExit("[err] Unknown source: " + ", ".join(unknown))
    good, names = 0, wanted or list(fetcher.sources)
    for ident in names:
        start = time.monotonic()
        answer = fetcher.op({"op": "feed", "id": ident})
        took = time.monotonic() - start
        if "error" in answer:
            result = "FAILED  " + answer["error"]
        else:
            good += 1
            text = answer["text"]
            count = len(re.findall(r"<(?:item|entry)[ >]", text)) if fetcher.sources[ident]["format"] == "xml" else "-"
            result = f"ok      {len(text) // 1024:5d} KiB  entries {count}"
        print(f"{ident:18} {took:5.1f} s  {result}".encode(sys.stdout.encoding or "ascii", "replace").decode(sys.stdout.encoding or "ascii"), flush=True)
    print(f"{good} of {len(names)} sources delivered")
    return good


if __name__ == "__main__":
    if sys.argv[1:2] != ["--check"]:
        raise SystemExit("usage: python terminal_feeds.py --check [ID ...]")
    check(Path(__file__).resolve().parent, sys.argv[2:])
