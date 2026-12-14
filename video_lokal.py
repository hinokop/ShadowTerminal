"""Isolated, fixed NASA player page. No archive access, proxy or generic serving."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import secrets

PLAYER_URL = "https://www.youtube-nocookie.com/embed/1NnJYU17ulc?autoplay=1"
PAGE = ("""<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>NASA / ISS</title><style>
html,body{margin:0;width:100%;height:100%;background:#080c10;overflow:hidden}
iframe{display:block;width:100%;height:100%;border:0}
</style></head><body>
<iframe title="Offizieller NASA-Stream auf YouTube" src="__PLAYER_URL__"
referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; fullscreen; camera 'none'; microphone 'none'; geolocation 'none'; display-capture 'none'" allowfullscreen></iframe>
</body></html>""".replace("__PLAYER_URL__", PLAYER_URL)).encode("utf-8")


def make_player_server():
    path = "/player/" + secrets.token_urlsafe(24)

    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            if self.headers.get("Host") != f"127.0.0.1:{self.server.server_port}":
                self.send_error(403)
                return
            if self.path != path:
                self.send_error(404)
                return
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(PAGE)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Referrer-Policy", "strict-origin-when-cross-origin")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; frame-src https://www.youtube-nocookie.com; base-uri 'none'; form-action 'none'")
            self.send_header("Permissions-Policy", "camera=(), microphone=(), geolocation=(), display-capture=()")
            self.end_headers()
            self.wfile.write(PAGE)

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    return server, f"http://127.0.0.1:{server.server_port}{path}"
