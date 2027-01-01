"""Isolated player pages: a fixed environmental catalog, plus one page per YouTube video ID named by a
news item (docs/meldungen.md). The page never accepts an address. No archive access or proxy."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import re
import secrets

VIDEO_ID = re.compile(r"[A-Za-z0-9_-]{11}")
CLIP_URL = "https://www.youtube-nocookie.com/embed/{}?autoplay=1&amp;rel=0"

PLAYER_URL = "https://www.youtube-nocookie.com/embed/1NnJYU17ulc?autoplay=1"
PLAYER_URLS = {"nasa": PLAYER_URL,
               "sen": "https://www.youtube-nocookie.com/embed/fO9e9jnhYK8?autoplay=1",
               "kilauea": "https://www.youtube-nocookie.com/embed/HggWKlZv9yk?autoplay=1",
               "kilauea-v2": "https://www.youtube-nocookie.com/embed/JH8npQ8FhjA?autoplay=1"}
TEMPLATE = ("""<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Externe visuelle Quelle</title><style>
html,body{margin:0;width:100%;height:100%;background:#080c10;overflow:hidden}
iframe{display:block;width:100%;height:100%;border:0}
</style></head><body>
<iframe title="Offizieller YouTube-Player" src="__PLAYER_URL__"
referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen; camera 'none'; microphone 'none'; geolocation 'none'; display-capture 'none'" allowfullscreen></iframe>
</body></html>""")


def make_player_server():
    paths = {key: "/player/" + secrets.token_urlsafe(24) for key in PLAYER_URLS}
    pages = {paths[key]: TEMPLATE.replace("__PLAYER_URL__", url).encode("utf-8")
             for key, url in PLAYER_URLS.items()}
    clips = "/player/" + secrets.token_urlsafe(24) + "/"

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
                self.send_error(403)
                return
            page = pages.get(self.path)
            if page is None and self.path.startswith(clips) and VIDEO_ID.fullmatch(self.path[len(clips):]):
                page = TEMPLATE.replace("__PLAYER_URL__", CLIP_URL.format(self.path[len(clips):])).encode("utf-8")
            if page is None:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(page)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; frame-src https://www.youtube-nocookie.com; base-uri 'none'; form-action 'none'")
            self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), display-capture=()")
            self.end_headers()
            self.wfile.write(page)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    server.clip_base = f"http://127.0.0.1:{server.server_port}{clips}"
    return server, {key: f"http://127.0.0.1:{server.server_port}{path}"
                    for key, path in paths.items()}
