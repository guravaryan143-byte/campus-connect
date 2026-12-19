"""Shared helpers for the browser tests (Playwright + a throw-away local web server)."""
import contextlib
import http.server
import socketserver
import threading
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FRONTEND = ROOT / "frontend"


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=str(FRONTEND), **k)

    def log_message(self, *args):  # keep test output clean
        pass


@contextlib.contextmanager
def serve():
    """Serve ./frontend on a free port for the duration of the with-block."""
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), _QuietHandler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    try:
        yield f"http://127.0.0.1:{port}/index.html"
    finally:
        httpd.shutdown()
        httpd.server_close()


def bot_count(page):
    return page.locator(".msg--bot:not(.typing)").count()


def ask(page, text, via="enter"):
    """Type a message, send it, and wait until the bot has fully replied."""
    before = bot_count(page)
    page.fill("#message-input", text)
    if via == "enter":
        page.press("#message-input", "Enter")
    else:
        page.click("#send-btn")
    wait_for_reply(page, before)


def wait_for_reply(page, before):
    page.wait_for_function(
        "(n) => document.querySelectorAll('.msg--bot:not(.typing)').length > n && !document.querySelector('.typing')",
        arg=before,
        timeout=8000,
    )
    page.wait_for_timeout(450)  # let the entrance animation finish
