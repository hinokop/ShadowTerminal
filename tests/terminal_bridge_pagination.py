"""Gezielter Regressionstest der realen lokalen Archivbrücke (>500 Dateien).

Aufruf aus dem Projektstamm: python tests/terminal_bridge_pagination.py
Verwendet ausschließlich ein temporäres Verzeichnis und keine echten Benutzerarchive.
"""
import sys
import http.client
import json
import socket
import time
import threading
from types import SimpleNamespace
from unittest.mock import patch
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from terminal_lokal import (BOOT_LINES, Refused, check_archive, make_server,
                            startup_sequence, terminal_file_op, tor_line, wait_for_gate,
                            dossier_standardbild, MAX_DOSSIER_JPEG)


class BridgePaginationTests(unittest.TestCase):
    def test_pagination_contains_entries_beyond_500(self):
        with tempfile.TemporaryDirectory() as root_dir:
            root = Path(root_dir)
            folder = root / "ops"
            folder.mkdir()
            for i in range(520):
                (folder / f"aaa-test-{i:04d}.txt").write_text("", encoding="utf-8")
            name = "lageblatt-PIN-001.txt"
            (folder / name).write_text("Record content\n", encoding="utf-8")

            first = terminal_file_op(root, {"op": "ls", "parts": ["ops"], "offset": 0, "limit": 500})
            second = terminal_file_op(root, {"op": "ls", "parts": ["ops"], "offset": first["next"], "limit": 500})
            self.assertEqual(len(first["entries"]), 500)
            self.assertEqual(first["next"], 500)
            self.assertEqual(len(second["entries"]), 21)
            self.assertIsNone(second["next"])
            listed = [x["name"] for x in first["entries"] + second["entries"]]
            self.assertEqual(len(set(listed)), 521)
            self.assertEqual(listed[-1], name)
            self.assertEqual(terminal_file_op(root, {"op": "ls", "parts": ["ops"]})["entries"], first["entries"])

            for invalid in (-1, True, "500", 10000001):
                with self.subTest(offset=invalid), self.assertRaises(Refused):
                    terminal_file_op(root, {"op": "ls", "parts": ["ops"], "offset": invalid})
            for invalid in (0, False, 501, "500"):
                with self.subTest(limit=invalid), self.assertRaises(Refused):
                    terminal_file_op(root, {"op": "ls", "parts": ["ops"], "limit": invalid})

    def test_responses_carry_the_real_file_name(self):
        """Der Browser prüft Zugriffsregeln gegen den echten Namen (unter Windows kann die getippte Schreibweise abweichen)."""
        with tempfile.TemporaryDirectory() as root_dir:
            root = Path(root_dir)
            (root / "ops").mkdir()
            name = "lageblatt-PIN-001.txt"
            (root / "ops" / name).write_text("Zeile 1\nZeile 2\n", encoding="utf-8")
            for op in ("cat", "head", "tail", "wget", "send"):
                with self.subTest(op=op):
                    antwort = terminal_file_op(root, {"op": op, "parts": ["ops", name]})
                    self.assertEqual(antwort["file"], name)


class DossierStandardbildTests(unittest.TestCase):
    def test_scoped_original_bytes(self):
        import base64
        import hashlib
        import os
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp).resolve()
            folder = root / "bilder"
            folder.mkdir()
            payload = b"\xff\xd8original bytes\xff\xd9"
            (folder / "test.jpg").write_bytes(payload)
            request = {"op": "dossier-standardbild", "name": "test.jpg"}
            expected = {"ok": True, "name": "test.jpg", "bytes": len(payload),
                        "sha256": hashlib.sha256(payload).hexdigest(),
                        "data": base64.b64encode(payload).decode("ascii")}
            self.assertEqual(dossier_standardbild(root, request), expected)
            for name in ("../test.jpg", "sub/test.jpg", "test.JPG", "test.jpg:stream", "con.jpg", "", None):
                with self.subTest(name=name), self.assertRaises(Refused):
                    dossier_standardbild(root, {**request, "name": name})
            with self.assertRaises(Refused):
                dossier_standardbild(root, {**request, "root": str(root)})
            (folder / "large.jpg").write_bytes(b"x" * (MAX_DOSSIER_JPEG + 1))
            (folder / "invalid.jpg").write_bytes(b"not JPEG")
            for name in ("large.jpg", "invalid.jpg"):
                with self.assertRaises(Refused):
                    dossier_standardbild(root, {**request, "name": name})
            outside = root / "outside.jpg"
            outside.write_bytes(payload)
            if hasattr(os, "symlink") and os.name != "nt":
                (folder / "linked.jpg").symlink_to(outside)
                with self.assertRaises(Refused):
                    dossier_standardbild(root, {**request, "name": "linked.jpg"})
            if hasattr(os, "link"):
                os.link(outside, folder / "hard.jpg")
                with self.assertRaises(Refused):
                    dossier_standardbild(root, {**request, "name": "hard.jpg"})

    def test_actual_bridge_auth_and_disconnect(self):
        with tempfile.TemporaryDirectory() as tmp:
            project = Path(tmp).resolve()
            (project / "bilder").mkdir()
            (project / "bilder" / "test.jpg").write_bytes(b"\xff\xd8test\xff\xd9")
            archive = project / "archive"
            archive.mkdir()
            request = {"op": "dossier-standardbild", "name": "test.jpg"}
            with patch("terminal_lokal.PROJECT", project), make_server(archive, "fixture-token", output=lambda *a, **k: None) as server:
                runner = threading.Thread(target=server.serve_forever, daemon=True)
                runner.start()
                def post(body, token="fixture-token", origin="null"):
                    conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)
                    try:
                        conn.request("POST", "/db", json.dumps(body),
                                     {"Content-Type": "application/json", "X-Shadow-Token": token, "Origin": origin})
                        response = conn.getresponse()
                        raw = response.read()
                        return response.status, json.loads(raw) if raw else None
                    finally:
                        conn.close()
                try:
                    self.assertEqual(post(request, token="wrong")[0], 403)
                    self.assertEqual(post(request, origin="https://invalid.test")[0], 403)
                    self.assertEqual(post(request), (200, {"error": "Permission denied"}))
                    self.assertEqual(post({"op": "signal", "name": "auth"})[0], 200)
                    self.assertEqual(post(request), (200, dossier_standardbild(project, request)))
                    self.assertEqual(post({**request, "name": "../test.jpg"}), (200, {"error": "Permission denied"}))
                    post({"op": "disconnect"})
                    self.assertEqual(post(request), (200, {"error": "Lokale Sitzung getrennt"}))
                finally:
                    server.finish_session()
                    server.shutdown()
                    runner.join()


class BootstrapTests(unittest.TestCase):
    def test_schedule_and_skip(self):
        for skip_at in (None, 0, 0.6):
            with self.subTest(skip_at=skip_at):
                now = [0.0]
                lines = []
                def pause(delay):
                    now[0] += delay
                def output(line, **kwargs):
                    lines.append((now[0], line))
                startup_sequence(pause=pause, output=output, clock=lambda: now[0],
                                 skip=lambda: skip_at is not None and now[0] >= skip_at)
                self.assertEqual(len(lines), 10)
                for (elapsed, line), (ms, expected) in zip(lines, BOOT_LINES):
                    self.assertRegex(line, r"^[A-Z][a-z]{2} \d{2} \d{2}:\d{2}:\d{2}\.\d{3} \[notice\] ")
                    self.assertTrue(line.endswith(expected))
                    if skip_at is None:
                        self.assertAlmostEqual(elapsed, ms / 1000, places=5)
                self.assertLessEqual(now[0], 2.5)
                if skip_at is not None:
                    self.assertLessEqual(now[0], skip_at + 0.05 + 1e-6)
        self.assertRegex(tor_line("probe", "warn", wall=0), r"\.000 \[warn\] probe$")

    def test_archive_preflight(self):
        with tempfile.TemporaryDirectory() as root:
            directory = Path(root)
            check_archive(directory)
            invalid = directory / "file"
            invalid.touch()
            with self.assertRaises(Refused):
                check_archive(invalid)
            with self.assertRaises(OSError):
                check_archive(directory / "missing")
            with patch("terminal_lokal.os.scandir", side_effect=PermissionError):
                with self.assertRaises(PermissionError):
                    check_archive(directory)

    def test_signal_contract(self):
        with tempfile.TemporaryDirectory() as root:
            lines = []
            token = "test-token"
            with make_server(Path(root), token, output=lambda line, **kw: lines.append(line)) as server:
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                def call(body, key=token, origin="null", host=None):
                    conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)
                    headers = {"Content-Type": "application/json", "X-Shadow-Token": key, "Origin": origin}
                    if host is not None:
                        headers["Host"] = host
                    try:
                        conn.request("POST", "/db", json.dumps(body), headers)
                        response = conn.getresponse()
                        data = response.read()
                        return response.status, json.loads(data) if data else None
                    finally:
                        conn.close()
                gate = {"op": "signal", "name": "gate"}
                auth = {"op": "signal", "name": "auth"}
                try:
                    wait_for_gate(server, timeout=0)
                    self.assertEqual(len(lines), 1)
                    self.assertIn("[warn] Application window has not reported ready.", lines[0])
                    for kwargs in ({"key": "wrong"}, {"origin": "https://example.invalid"}, {"host": "example.invalid"}):
                        self.assertEqual(call(auth, **kwargs)[0], 403)
                    for bad in ({"op": "signal"}, {"op": "signal", "name": "other"},
                                {"op": "signal", "name": []}, {**auth, "password": "forbidden"}):
                        self.assertEqual(call(bad), (200, {"error": "Permission denied"}))
                    self.assertFalse(server.ready_or_disconnected.is_set())
                    self.assertEqual(call(gate), (200, {"ok": True}))
                    self.assertEqual(call(gate), (200, {"ok": True}))
                    self.assertTrue(server.ready_or_disconnected.is_set())
                    wait_for_gate(server, timeout=0)
                    self.assertEqual(len(lines), 1)
                    self.assertEqual(call(auth), (200, {"ok": True}))
                    self.assertEqual(call(auth), (200, {"ok": True}))
                    self.assertEqual(len(lines), 2)
                    self.assertIn("Rendezvous circuit has opened to [scrubbed].", lines[-1])
                    self.assertEqual(call({"op": "disconnect"}), (200, {"ok": True}))
                    self.assertTrue(server.disconnected.wait(3))
                    self.assertEqual(call(auth), (200, {"error": "Lokale Sitzung getrennt"}))
                    self.assertEqual(call(gate), (200, {"error": "Lokale Sitzung getrennt"}))
                    server.finish_session()
                    self.assertEqual(len(lines), 3)
                    self.assertIn("Interrupt: exiting cleanly.", lines[-1])
                finally:
                    server.shutdown()
                    thread.join()

    def test_presence_ends_session_after_window_closes(self):
        """A held presence request ends the session when the window drops it and does not return."""
        def bridge(lines):
            return make_server(Path(root), token, output=lambda line, **kw: lines.append(line),
                               presence_grace=0.4, presence_renew=1.5)
        token = "test-token"
        headers = {"Content-Type": "application/json", "X-Shadow-Token": token, "Origin": "null"}
        anwesend = {"op": "signal", "name": "anwesend"}
        def hold(server, body=anwesend):
            conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)
            conn.request("POST", "/db", json.dumps(body), headers)
            return conn
        def answer(conn):
            response = conn.getresponse()
            try:
                return response.status, json.loads(response.read())
            finally:
                conn.close()
        def closes(conn):
            conn.sock.shutdown(socket.SHUT_RDWR)
            conn.close()
        with tempfile.TemporaryDirectory() as root:
            # Closing the only window ends the session after the grace period.
            lines = []
            with bridge(lines) as server:
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    self.assertEqual(answer(hold(server, {**anwesend, "since": 1})), (200, {"error": "Permission denied"}))
                    window = hold(server)
                    window.sock.settimeout(0.6)
                    with self.assertRaises(socket.timeout):
                        window.getresponse()   # held, no reply while the window is open
                    self.assertFalse(server.disconnected.is_set())
                    closes(window)
                    self.assertFalse(server.disconnected.wait(0.2))   # grace period
                    self.assertTrue(server.disconnected.wait(3))
                    self.assertEqual(len(lines), 1)
                    self.assertIn("Interrupt: exiting cleanly.", lines[0])
                    self.assertEqual(answer(hold(server)), (200, {"error": "Lokale Sitzung getrennt"}))
                finally:
                    server.shutdown()
                    thread.join()
            # A reload registers again within the grace period; renewal keeps the session; logout releases holders.
            lines = []
            with bridge(lines) as server:
                thread = threading.Thread(target=server.serve_forever, daemon=True)
                thread.start()
                try:
                    first = hold(server)
                    time.sleep(0.2)
                    closes(first)
                    time.sleep(0.1)
                    second = hold(server)
                    self.assertFalse(server.disconnected.wait(1.0))
                    self.assertEqual(answer(second), (200, {"ok": True, "renew": True}))
                    third = hold(server)
                    extra = hold(server)   # a second window
                    time.sleep(0.1)
                    closes(extra)
                    self.assertFalse(server.disconnected.wait(0.6))
                    self.assertEqual(lines, [])
                    conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)
                    conn.request("POST", "/db", json.dumps({"op": "disconnect"}), headers)
                    self.assertEqual(answer(conn), (200, {"ok": True}))
                    self.assertEqual(answer(third), (200, {"error": "Lokale Sitzung getrennt"}))
                    time.sleep(0.6)
                    self.assertEqual(len(lines), 1)
                finally:
                    server.shutdown()
                    thread.join()

    def test_presence_expiry_decision_is_atomic(self):
        """Pause the expiry callback at its first lock release; no check/commit gap is allowed."""
        released = threading.Event()
        resume = threading.Event()
        timer_created = threading.Event()
        timers = []
        callback_errors = []

        class PauseAtRelease:
            def __init__(self):
                self.lock = threading.Lock()
            def __enter__(self):
                self.lock.acquire()
                return self
            def __exit__(self, *_):
                self.lock.release()
                if threading.current_thread().name == "b1-expiry-probe" and not released.is_set():
                    released.set()
                    if not resume.wait(5):
                        callback_errors.append("expiry pause not released")

        class ManualTimer:
            def __init__(self, delay, fn):
                self.fn = fn
                self.cancelled = False
            def start(self):
                timers.append(self)
                timer_created.set()
            def cancel(self):
                self.cancelled = True

        # Substitute only the module's threading reference, not the global
        # threading implementation used by HTTPServer, socket or unittest.
        decision_lock = PauseAtRelease()
        locks = iter([decision_lock])
        def lock_factory():
            return next(locks, None) or threading.Lock()
        controlled = SimpleNamespace(Lock=lock_factory, Event=threading.Event,
                                     Thread=threading.Thread, Timer=ManualTimer)
        headers = {"Content-Type": "application/json", "X-Shadow-Token": "test-token", "Origin": "null"}
        body = json.dumps({"op": "signal", "name": "anwesend"})
        def hold(server):
            conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)
            conn.request("POST", "/db", body, headers)
            return conn
        def drop(conn):
            conn.sock.shutdown(socket.SHUT_RDWR)
            conn.close()

        with tempfile.TemporaryDirectory() as root:
            lines = []
            with patch("terminal_lokal.threading", controlled):
                with make_server(Path(root), "test-token", output=lambda line, **kw: lines.append(line),
                                 presence_renew=10) as server:
                    runner = threading.Thread(target=server.serve_forever, daemon=True)
                    runner.start()
                    expiry = None
                    first = second = None
                    try:
                        first = hold(server)
                        drop(first)
                        first = None
                        self.assertTrue(timer_created.wait(3), "last presence must arm expiry")
                        expiry = threading.Thread(target=timers[0].fn, name="b1-expiry-probe", daemon=True)
                        expiry.start()
                        self.assertTrue(released.wait(3), "expiry must reach its decision boundary")
                        # On the old two-lock implementation this is false:
                        # a new window could enter after the guard but before
                        # finish_session. A single atomic decision is visible
                        # before anyone else can enter the released lock.
                        decided = server.disconnected.is_set()
                        second = hold(server)
                        resume.set()
                        expiry.join(3)
                        response = second.getresponse()
                        self.assertEqual((response.status, json.loads(response.read())),
                                         (200, {"error": "Lokale Sitzung getrennt"}))
                        self.assertTrue(decided, "expiry guard and disconnect must linearize under one lock")
                        self.assertFalse(expiry.is_alive())
                        self.assertEqual(callback_errors, [])
                        server.finish_session()
                        self.assertEqual(len(lines), 1)
                    finally:
                        resume.set()
                        if first:
                            first.close()
                        if second:
                            second.close()
                        if expiry:
                            expiry.join(3)
                        server.finish_session()
                        server.shutdown()
                        runner.join()

    def test_wget_has_no_display_endpoint(self):
        with tempfile.TemporaryDirectory() as root:
            path = Path(root)
            (path / "probe.txt").write_text("probe", encoding="utf-8")
            self.assertEqual(set(terminal_file_op(path, {"op": "wget", "parts": ["probe.txt"]})),
                             {"name", "file", "data"})


class IsolatedVideoTests(unittest.TestCase):
    def test_standalone_bridge_without_optional_video_module(self):
        import os
        import re
        import shutil
        import subprocess
        source = Path(__file__).resolve().parents[1] / "terminal_lokal.py"
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            script = root / source.name
            shutil.copyfile(source, script)
            (root / "pgcl-eu3.arch07").mkdir()
            env = {**os.environ, "PYTHONPATH": "", "SHADOW_TERMINAL_HOME": str(root / "home")}
            # Isolated subprocess: no import of the project's video module.
            proc = subprocess.Popen([sys.executable, "-I", str(script), "--serve-only"],
                                    cwd=root, env=env, stdout=subprocess.PIPE,
                                    stderr=subprocess.PIPE, text=True)
            lines = []
            reader = threading.Thread(target=lambda: lines.append(proc.stdout.readline()), daemon=True)
            reader.start()
            try:
                reader.join(5)
                self.assertFalse(reader.is_alive(), "standalone bridge did not report its address")
                self.assertTrue(lines)
                match = re.fullmatch(r"#db=(\d{1,5})\.([\w-]{43})\s*", lines[0])
                self.assertIsNotNone(match, "standalone bridge must start without optional video module")
                port, token = int(match[1]), match[2]
                headers = {"Content-Type": "application/json", "Origin": "null", "X-Shadow-Token": token}
                def post(payload):
                    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
                    try:
                        conn.request("POST", "/db", json.dumps(payload), headers)
                        reply = conn.getresponse()
                        return reply.status, json.loads(reply.read())
                    finally:
                        conn.close()
                self.assertEqual(post({"op": "signal", "name": "auth"}), (200, {"ok": True}))
                self.assertEqual(post({"op": "video-player"}), (200, {"error": "Permission denied"}))
                self.assertEqual(post({"op": "ls", "parts": []})[0], 200)
                self.assertEqual(post({"op": "disconnect"}), (200, {"ok": True}))
                self.assertEqual(proc.wait(timeout=5), 0)
            finally:
                if proc.poll() is None:
                    proc.kill()
                    proc.wait(timeout=5)
                reader.join(5)
                proc.stdout.close()
                proc.stderr.close()

    def test_player_origin_and_authenticated_discovery(self):
        from video_lokal import make_player_server, PLAYER_URL, PLAYER_URLS
        import urllib.parse
        player, urls = make_player_server()
        url = urls['nasa']
        path = urllib.parse.urlsplit(url).path
        with tempfile.TemporaryDirectory() as root, player, make_server(Path(root), "test-token", output=lambda *a, **k: None) as bridge:
            bridge.video_urls = urls
            threads = [threading.Thread(target=s.serve_forever, daemon=True) for s in (player, bridge)]
            for t in threads:
                t.start()
            def call(server, method, target, headers=None, body=None):
                conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=3)
                try:
                    conn.request(method, target, body=body, headers=headers or {})
                    response = conn.getresponse()
                    return response.status, dict(response.getheaders()), response.read()
                finally:
                    conn.close()
            headers = {"Content-Type": "application/json", "Origin": "null", "X-Shadow-Token": "test-token"}
            def post(value, h=headers):
                status, _, body = call(bridge, "POST", "/db", h, json.dumps(value))
                return status, json.loads(body) if body else None
            try:
                self.assertNotEqual(player.server_port, bridge.server_port)
                self.assertEqual(call(player, "GET", "/")[0], 404)
                self.assertEqual(call(player, "GET", path + "?x=1")[0], 404)
                self.assertEqual(call(player, "GET", path, {"Host": "example.invalid"})[0], 403)
                self.assertEqual(call(player, "POST", path)[0], 501)
                self.assertEqual(call(bridge, "GET", path)[0], 501)
                # News videos: a page per video ID, never a caller-selected address
                clip = {"op": "video-player", "video": "Ab1_-xYz09Q"}
                denied = {"error": "Permission denied"}
                self.assertEqual(post(clip)[1], denied)   # before sign-in
                status, meta, body = call(player, "GET", path)
                self.assertEqual(status, 200)
                self.assertIn(PLAYER_URL.encode(), body)
                self.assertIn(b"allow=\"autoplay;", body)
                self.assertNotIn(b"test-token", body)
                self.assertNotIn(b"type=\"checkbox\"", body)
                self.assertEqual(meta["Referrer-Policy"], "strict-origin-when-cross-origin")
                self.assertNotIn("Access-Control-Allow-Origin", meta)
                self.assertEqual(post({"op": "video-player"})[1], {"error": "Permission denied"})
                self.assertEqual(post({"op": "signal", "name": "auth"})[1], {"ok": True})
                self.assertEqual(post({"op": "video-player"}, {**headers, "X-Shadow-Token": "wrong"})[0], 403)
                self.assertEqual(post({"op": "video-player"}, {**headers, "Origin": "https://example.invalid"}), (403, None))
                self.assertEqual(post({"op": "video-player", "url": "https://example.invalid"})[1], {"error": "Permission denied"})
                self.assertEqual(post({"op": "video-player"}), (200, {"ok": True, "url": url}))
                self.assertEqual(set(urls), {"nasa", "sen", "kilauea", "kilauea-v2"})
                self.assertEqual(len(set(urls.values())), 4)
                for key, expected in PLAYER_URLS.items():
                    self.assertEqual(post({"op": "video-player", "source": key}), (200, {"ok": True, "url": urls[key]}))
                    code, _, page = call(player, "GET", urllib.parse.urlsplit(urls[key]).path)
                    self.assertEqual(code, 200)
                    self.assertIn(expected.encode(), page)
                    for other in set(PLAYER_URLS.values()) - {expected}:
                        self.assertNotIn(other.encode(), page)
                for bad in ["unknown", "https://example.invalid", [], None]:
                    self.assertEqual(post({"op": "video-player", "source": bad})[1], {"error": "Permission denied"})
                self.assertEqual(post(clip)[1], denied)   # player without the page for news videos
                bridge.video_clips = player.clip_base
                answer = post(clip)[1]
                self.assertEqual(answer, {"ok": True, "url": player.clip_base + "Ab1_-xYz09Q"})
                target = urllib.parse.urlsplit(answer["url"]).path
                code, meta, page = call(player, "GET", target)
                self.assertEqual((code, meta["Referrer-Policy"]), (200, "strict-origin-when-cross-origin"))
                self.assertIn(b'src="https://www.youtube-nocookie.com/embed/Ab1_-xYz09Q?autoplay=1&amp;rel=0"', page)
                for bad in ["", "Ab1_-xYz09", "Ab1_-xYz09QQ", "Ab1_-xYz09Q\n", "https://a.b", '"><script>1', None, 7, ["Ab1_-xYz09Q"]]:
                    self.assertEqual(post({**clip, "video": bad})[1], denied)
                self.assertEqual(post({**clip, "source": "nasa"})[1], denied)
                for bad in [target + "Q", target[:-1], target + "?x=1", target + "%0a", target.rsplit("/", 1)[0] + "/", "/player/Ab1_-xYz09Q", target.replace("Ab1_", "..%2f")]:
                    self.assertEqual(call(player, "GET", bad)[0], 404)
                self.assertEqual(call(player, "GET", target, {"Host": "example.invalid"})[0], 403)
                bridge.finish_session()
                self.assertEqual(post({"op": "video-player"})[1], {"error": "Lokale Sitzung getrennt"})
            finally:
                for s in (player, bridge):
                    s.shutdown()
                for t in threads:
                    t.join()


if __name__ == "__main__":
    unittest.main()
