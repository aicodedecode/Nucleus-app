"""Serve work/dist on localhost:8765 from a background thread (used by the e2e tests)."""
import functools, http.server, os, socket, threading

PORT = 8765
DIST = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'dist')


class Quiet(http.server.SimpleHTTPRequestHandler):
    def handle(self):
        try:
            super().handle()
        except (BrokenPipeError, ConnectionResetError):
            pass

    def log_message(self, *a):
        pass


def ensure_server():
    s = socket.socket()
    try:
        s.connect(('127.0.0.1', PORT))
        s.close()
        return None  # something already serving
    except OSError:
        pass
    handler = functools.partial(Quiet, directory=DIST)
    httpd = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), handler)
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd
