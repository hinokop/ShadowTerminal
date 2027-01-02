"""Unit tests of the feed operation of the local bridge: local TLS server, no provider is contacted."""
import gzip
import http.client
import http.server
import json
from pathlib import Path
import socket
import re
import ssl
import subprocess
import sys
import tempfile
import threading
import time
import tracemalloc
import unittest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import terminal_feeds as feeds  # noqa: E402
import terminal_lokal as bridge  # noqa: E402

RSS = '<?xml version="1.0"?><rss><channel><item><title>Größe</title></item></channel></rss>'
BOMB = gzip.compress(b"<rss>" + b" " * (40 * 1024 * 1024))
HITS = []


class Provider(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *_):
        pass

    def send(self, body=b"", status=200, headers=None, length=None):
        self.send_response(status)
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        self.send_header("Content-Length", str(len(body) if length is None else length))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        HITS.append((self.path, dict(self.headers)))
        name = self.path.split("?")[0].strip("/")
        port = self.server.server_port
        if name == "gut":
            if self.headers.get("If-None-Match") == '"v1"':
                return self.send(status=304)
            return self.send(RSS.encode(), headers={"ETag": '"v1"', "Set-Cookie": "a=b"})
        if name == "latin":
            return self.send(RSS.encode("latin-1"), headers={"Content-Type": "text/xml; charset=iso-8859-1"})
        if name == "latin-xml":
            return self.send(RSS.replace("?>", ' encoding="ISO-8859-1"?>', 1).encode("latin-1"))
        if name == "gzip":
            return self.send(gzip.compress(RSS.encode()), headers={"Content-Encoding": "gzip"})
        if name == "bombe":
            return self.send(BOMB, headers={"Content-Encoding": "gzip"})
        if name == "gzip-kurz":
            return self.send(gzip.compress(RSS.encode())[:-12], headers={"Content-Encoding": "gzip"})
        if name == "gzip-mehr":
            return self.send(gzip.compress(RSS.encode()) + gzip.compress(b"<!-- -->"), headers={"Content-Encoding": "gzip"})
        if name == "gross":
            return self.send(b"<rss>" + b" " * feeds.MAX_BYTES)
        if name == "grenze":
            return self.send(b"<rss>".ljust(feeds.MAX_BYTES))
        if name == "kurz":
            self.close_connection = True
            return self.send(RSS.encode()[:20], length=500)
        if name == "br":
            return self.send(b"x", headers={"Content-Encoding": "br"})
        if name == "seite":
            return self.send(b"<html><title>Request Rejected</title></html>", headers={"Content-Type": "text/xml"})
        if name == "leer":
            return self.send(b"")
        if name == "fehler":
            return self.send(b"nein", status=503)
        if name == "langsam":
            self.send_response(200)
            self.send_header("Content-Length", "100000")
            self.end_headers()
            try:
                for _ in range(200):
                    self.wfile.write(b"<")
                    self.wfile.flush()
                    time.sleep(0.05)
            except OSError:
                pass
            return None
        if name.startswith("weiter"):
            ziel = {"weiter-ok": "/gut", "weiter-fremd": "https://evil.example/gut", "weiter-http": "http://feed.example/gut", "weiter-ip": "https://127.0.0.1/gut",
                    "weiter-port": f"https://feed.example:{port}/gut", "weiter-datei": "file:///etc/passwd", "weiter-kreis": "/weiter-kreis"}[name]
            return self.send(status=302, headers={"Location": ziel})
        if name.startswith("w/"):
            return self.send(json.dumps({"pfad": self.path}).encode())
        return self.send(status=404)


class FeedTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.folder = tempfile.TemporaryDirectory()
        key, cert = Path(cls.folder.name) / "k.pem", Path(cls.folder.name) / "c.pem"
        subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key, "-out", cert, "-days", "2", "-subj", "/CN=feed.example",
                        "-addext", "subjectAltName=DNS:feed.example"], check=True, capture_output=True)
        cls.server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Provider)
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(cert, key)
        cls.server.socket = context.wrap_socket(cls.server.socket, server_side=True)
        cls.server.daemon_threads = True
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()
        cls.trust = ssl.create_default_context(cafile=str(cert))

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.folder.cleanup()

    def setUp(self):
        HITS.clear()
        self.now = 1000.0

    def fetcher(self, path="gut", host="feed.example", form="xml", **extra):
        source = {"url": f"https://{host}/{path}", "format": form, "details": {"geo": f"https://{host}/w/{{entry}}.geojson"}}
        options = dict(resolver=lambda h, p: ["127.0.0.1"], address_ok=lambda a: True, context=self.trust, port=self.server.server_port, clock=lambda: self.now)
        options.update(extra)
        return feeds.FeedFetcher({"T1": source}, **options)

    def get(self, path, **extra):
        return self.fetcher(path, **extra).op({"op": "feed", "id": "T1"})

    def test_delivers_and_decodes(self):
        for path in ("gut", "latin", "latin-xml", "gzip", "weiter-ok"):
            self.assertIn("Größe", self.get(path).get("text", ""), path)
        self.assertEqual(len(self.get("grenze")["text"]), feeds.MAX_BYTES)
        sent = HITS[0][1]
        self.assertEqual(sent["Host"].split(":")[0], "feed.example")
        self.assertEqual(sent["User-Agent"], feeds.AGENT)
        self.assertFalse({"Cookie", "Referer", "Authorization", "Origin"} & set(sent))

    def test_interval_and_validator(self):
        f, ask = self.fetcher(), {"op": "feed", "id": "T1"}
        self.assertFalse(f.op(ask)["same"])
        self.now += feeds.MIN_INTERVAL - 1
        self.assertTrue(f.op(ask)["same"])
        self.assertEqual(len(HITS), 1)
        self.now += 2
        again = f.op(ask)
        self.assertTrue(again["same"])
        self.assertIn("Größe", again["text"])
        self.assertEqual([h[1].get("If-None-Match") for h in HITS], [None, '"v1"'])
        self.assertNotIn("Cookie", HITS[1][1])

    def test_failures_are_named(self):
        for path, text in (("seite", "kein Feed"), ("leer", "kein Feed"), ("fehler", "503"), ("fehlt", "404"), ("gross", "zu groß"), ("bombe", "zu groß"), ("kurz", "abgebrochen"), ("gzip-kurz", "abgebrochen"), ("br", "Kodierung")):
            self.assertIn(text, self.get(path).get("error", ""), path)

    def test_bomb_is_not_unpacked(self):
        """40 MiB in some 40 KiB: rejected before the memory is spent."""
        tracemalloc.start()
        try:
            self.assertIn("zu groß", self.get("bombe")["error"])
            # The provider thread of this test builds its answer in the same process, hence the prepared bytes.
            self.assertLess(tracemalloc.get_traced_memory()[1], 8 * feeds.MAX_BYTES)
        finally:
            tracemalloc.stop()

    def test_failure_keeps_last_answer_out_of_cache(self):
        f = self.fetcher("fehler")
        first = f.op({"op": "feed", "id": "T1"})
        self.assertEqual(f.op({"op": "feed", "id": "T1"}), first)
        self.assertEqual(len(HITS), 1, "the interval also holds after a failure")
        self.now += feeds.MIN_INTERVAL + 1
        self.assertIn("503", f.op({"op": "feed", "id": "T1"})["error"])
        self.assertEqual(len(HITS), 2)

    def test_failure_after_success_is_reported_and_recovers(self):
        f = self.fetcher("gut")
        self.assertTrue(f.op({"op": "feed", "id": "T1"})["ok"])
        good, f.sources["T1"]["url"] = f.sources["T1"]["url"], f.sources["T1"]["url"].replace("gut", "fehler")
        self.now += feeds.MIN_INTERVAL + 1
        self.assertIn("503", f.op({"op": "feed", "id": "T1"})["error"])
        self.assertIn("503", f.op({"op": "feed", "id": "T1"})["error"], "no old answer posing as a current one")
        f.sources["T1"]["url"] = good
        self.now += feeds.MIN_INTERVAL + 1
        self.assertTrue(f.op({"op": "feed", "id": "T1"})["ok"])

    def test_memory_and_queue_are_bounded(self):
        old = feeds.MAX_KEYS, feeds.MAX_WAITING
        feeds.MAX_KEYS = 20
        try:
            f = self.fetcher("fehler")
            for n in range(60):
                self.now += 10
                with self.assertRaises(feeds.FeedError):
                    f.fetch(("T1", "geo", str(n)), f.sources["T1"]["url"], "json")
            self.assertEqual(f._key_locks, {})
            self.assertLessEqual(len(f._tries), 21)
            self.now += feeds.MIN_INTERVAL + 1
            before = len(HITS)
            for n in range(100, 130):   # no time passes: the budget of one interval
                with self.assertRaises(feeds.FeedError):
                    f.fetch(("T1", "geo", str(n)), f.sources["T1"]["url"], "json")
            self.assertEqual(len(HITS) - before, 20, "further different requests are refused, not sent")
            self.assertEqual(len(f._tries), 20)
            self.now += feeds.MIN_INTERVAL + 1
            self.assertEqual(f._waiting, 0)
            feeds.MAX_WAITING, before = 0, len(HITS)
            self.assertIn("Zu viele", f.op({"op": "feed", "id": "T1"})["error"])
            self.assertEqual(len(HITS), before)
        finally:
            feeds.MAX_KEYS, feeds.MAX_WAITING = old

    def test_only_text_charsets(self):
        for name in ("idna", "punycode", "unicode_escape", "utf-7", "hex", "rot13", "undefined", "mbcs", "nix"):
            self.assertEqual(feeds._decode("Größe".encode(), "text/xml; charset=" + name), "Größe", name)
        self.assertEqual(feeds._decode("Größe €".encode("cp1252"), "text/xml; charset=Windows-1252"), "Größe €")
        self.assertEqual(feeds._decode("Größe".encode("iso-8859-15"), 'text/xml; charset="ISO-8859-15"'), "Größe")

    def test_data_after_the_end_is_refused(self):
        self.assertIn("abgebrochen", self.get("gzip-mehr")["error"])

    def test_redirects(self):
        for path in ("weiter-fremd", "weiter-http", "weiter-ip", "weiter-port", "weiter-datei"):
            self.assertRegex(self.get(path)["error"], "^Weiterleitung", path)
        self.assertIn("Zu viele", self.get("weiter-kreis")["error"])
        self.assertEqual(sum(h[0] == "/gut" for h in HITS), 0)

    def test_total_time(self):
        old, feeds.MAX_SECONDS = feeds.MAX_SECONDS, 0.6
        try:
            start = time.monotonic()
            self.assertIn("Zeit", self.get("langsam")["error"])
            self.assertLess(time.monotonic() - start, 3)
        finally:
            feeds.MAX_SECONDS = old

    def test_addresses(self):
        for answer in (["127.0.0.1"], ["10.1.2.3"], ["192.168.0.1"], ["169.254.169.254"], ["::1"], ["fd00::1"], ["::ffff:127.0.0.1"], ["64:ff9b::7f00:1"], ["0.0.0.0"], ["100.64.0.1"], ["8.8.8.8", "127.0.0.1"], []):
            self.assertIn("abgewiesen", self.get("gut", resolver=lambda h, p, a=answer: a, address_ok=feeds.public_address)["error"], answer)
        self.assertEqual(HITS, [])

    def test_checked_address_is_used(self):
        """Rebinding: the name is resolved once, the connection never asks again."""
        asked = []

        def once(host, port):
            asked.append(host)
            return ["127.0.0.1"]
        self.assertTrue(self.get("gut", resolver=once)["ok"])
        self.assertEqual(asked, ["feed.example"])

    def test_certificate(self):
        self.assertIn("Zertifikat", self.get("gut", context=ssl.create_default_context())["error"])
        self.assertIn("Zertifikat", self.get("gut", host="other.example")["error"])
        self.assertEqual(HITS, [])

    def test_unknown_issuer_is_named(self):
        folder = Path(self.folder.name)
        def openssl(*args):
            subprocess.run(["openssl", *map(str, args)], check=True, capture_output=True)
        (folder / "ext").write_text("subjectAltName=DNS:feed.example\nauthorityKeyIdentifier=keyid\nsubjectKeyIdentifier=hash\n")
        openssl("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", folder / "ca.key", "-out", folder / "ca.pem", "-days", "2", "-subj", "/CN=Test Root", "-addext", "keyUsage=critical,keyCertSign")
        openssl("req", "-newkey", "rsa:2048", "-nodes", "-keyout", folder / "leaf.key", "-out", folder / "leaf.csr", "-subj", "/CN=feed.example")
        openssl("x509", "-req", "-in", folder / "leaf.csr", "-CA", folder / "ca.pem", "-CAkey", folder / "ca.key", "-CAcreateserial", "-days", "2", "-extfile", folder / "ext", "-out", folder / "leaf.pem")
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Provider)
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(folder / "leaf.pem", folder / "leaf.key")
        server.socket = context.wrap_socket(server.socket, server_side=True)
        server.daemon_threads = True
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            self.assertIn("Aussteller auf diesem Rechner unbekannt", self.get("gut", context=feeds.default_context(), port=server.server_port)["error"])
            self.assertEqual(HITS, [])
            self.assertTrue(self.get("gut", context=ssl.create_default_context(cafile=str(folder / "ca.pem")), port=server.server_port)["ok"])
        finally:
            server.shutdown()
            server.server_close()

    def test_added_roots(self):
        """Exactly the two documented public roots, and verification stays on."""
        import hashlib
        from unittest import mock
        blocks = re.findall(r"-----BEGIN CERTIFICATE-----.*?-----END CERTIFICATE-----", feeds.ROOTS, re.S)
        prints = {hashlib.sha256(ssl.PEM_cert_to_DER_cert(b)).hexdigest().upper() for b in blocks}
        self.assertEqual(prints, {"CBB9C44D84B8043E1050EA31A69F514955D7BFD2E2C6B49301019AD61D9F5058", "69729B8E15A86EFC177A57AFB7171DFC64ADD28C2FCA8CF1507E34453CCB1470"})
        def loaded(context):
            return {hashlib.sha256(c).hexdigest().upper() for c in context.get_ca_certs(binary_form=True)}
        # a store without these roots, like Windows before it has met them; some runtimes preload others, so compare with the start
        plain = loaded(ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT))
        with mock.patch.object(feeds.ssl, "create_default_context", lambda: ssl.SSLContext(ssl.PROTOCOL_TLS_CLIENT)):
            context = feeds.FeedFetcher({})._context
        self.assertEqual((context.verify_mode, context.check_hostname), (ssl.CERT_REQUIRED, True))
        self.assertEqual(loaded(context), plain | prints)

    def test_requests(self):
        f = self.fetcher()
        for bad in ({"op": "feed"}, {"op": "feed", "id": "X"}, {"op": "feed", "id": ["T1"]}, {"op": "feed", "id": "T1", "url": "https://evil.example/"}, {"op": "feed", "id": "https://evil.example/"},
                    {"op": "feed", "id": "T1", "detail": "geo"}, {"op": "feed", "id": "T1", "detail": "text", "entry": "a"}, {"op": "feed", "id": "T1", "detail": ["geo"], "entry": "a"},
                    *({"op": "feed", "id": "T1", "detail": "geo", "entry": e} for e in ("", "../x", "a/b", "a..b", "a?b", "a#b", "a%2fb", "a b", "a\n", ".a", "a" * 161, 5, None))):
            with self.assertRaises(feeds.FeedRefused, msg=str(bad)):
                f.op(bad)
        self.assertEqual(HITS, [])
        self.assertEqual(json.loads(f.op({"op": "feed", "id": "T1", "detail": "geo", "entry": "mow.DE-1_a"})["text"])["pfad"], "/w/mow.DE-1_a.geojson")

    def test_parallel_limit(self):
        busy, peak, lock = [0], [0], threading.Lock()

        def slow(host, port):
            with lock:
                busy[0] += 1
                peak[0] = max(peak[0], busy[0])
            time.sleep(0.1)
            with lock:
                busy[0] -= 1
            return ["127.0.0.1"]
        f = self.fetcher(resolver=slow)
        threads = [threading.Thread(target=f.op, args=({"op": "feed", "id": "T1", "detail": "geo", "entry": f"e{i}"},)) for i in range(9)]
        for t in threads:
            t.start()
        for t in threads:
            t.join()
        self.assertEqual((peak[0], len(HITS)), (feeds.MAX_PARALLEL, 9))

    def test_cache_is_bounded(self):
        old, feeds.CACHE_BYTES = feeds.CACHE_BYTES, 200
        try:
            f = self.fetcher()
            for i in range(30):
                f.op({"op": "feed", "id": "T1", "detail": "geo", "entry": f"eintrag-{i}"})
            self.assertLessEqual(sum(len(x["text"].encode()) for x in f._cache.values()), 200)
        finally:
            feeds.CACHE_BYTES = old

    def test_source_list(self):
        sources = feeds.load_sources(ROOT / feeds.LIST_FILE)
        self.assertGreater(len(sources), 50)
        path = Path(self.folder.name) / "liste.js"
        good = {"id": "AB", "url": "https://a.example/x", "format": "xml"}
        for change in ({"url": "http://a.example/x"}, {"url": "https://u:p@a.example/"}, {"url": "https://a.example:8443/"}, {"url": "https://a.example/ä"}, {"url": "file:///x"}, {"id": "a b"}, {"format": "html"},
                       {"details": {"geo": "https://b.example/{entry}"}}, {"details": {"geo": "https://{entry}.a.example/x"}}, {"details": {"geo": "https://a.example/x"}}, {"details": {"geo": "https://a.example/x?y={entry}"}}, {"details": {"x": "https://a.example/{entry}"}}):
            path.write_text("/*JSON-ANFANG*/" + json.dumps([{**good, **change}]) + "/*JSON-ENDE*/", encoding="utf-8")
            with self.assertRaises(ValueError, msg=str(change)):
                feeds.load_sources(path)
        path.write_text("/*JSON-ANFANG*/" + json.dumps([good, good]) + "/*JSON-ENDE*/", encoding="utf-8")
        with self.assertRaises(ValueError):
            feeds.load_sources(path)

    def test_bridge_gate(self):
        archive = Path(self.folder.name) / "archiv"
        archive.mkdir()
        server = bridge.make_server(archive, "geheim", output=lambda *a, **k: None)
        threading.Thread(target=server.serve_forever, daemon=True).start()

        def ask(data, token="geheim", origin="null"):
            c = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=10)
            c.request("POST", "/db", json.dumps(data), {"Content-Type": "application/json", bridge.TOKEN_HEADER: token, "Origin": origin})
            r = c.getresponse()
            body = r.read()
            c.close()
            return r.status, json.loads(body) if body else None
        try:
            fetcher = self.fetcher()

            def operation(request):
                try:
                    return fetcher.op(request)
                except feeds.FeedRefused:
                    raise bridge.Refused
            server.feeds = operation
            wish = {"op": "feed", "id": "T1"}
            self.assertEqual(ask(wish)[1], {"error": "Permission denied"}, "vor der Anmeldung")
            self.assertEqual(ask({"op": "signal", "name": "auth"})[1], {"ok": True})
            self.assertEqual(ask(wish, token="falsch")[0], 403)
            self.assertEqual(ask(wish, origin="https://evil.example")[0], 403)
            self.assertEqual(ask({**wish, "url": "https://evil.example/"})[1], {"error": "Permission denied"})
            self.assertEqual(HITS, [])
            self.assertIn("Größe", ask(wish)[1]["text"])
            server.feeds = None
            self.assertIn("nicht verfügbar", ask(wish)[1]["error"])
            ask({"op": "disconnect"})
            self.assertTrue(server.disconnected.wait(5))   # the bridge answers first and ends the session right after
            self.assertEqual(ask(wish)[1], {"error": "Lokale Sitzung getrennt"})
        finally:
            server.shutdown()
            server.server_close()

    def test_real_wiring(self):
        operation = bridge.feed_operation()
        with self.assertRaises(bridge.Refused):
            operation({"op": "feed", "id": "GIBT-ES-NICHT"})


if __name__ == "__main__":
    unittest.main()
