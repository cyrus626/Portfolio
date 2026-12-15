"""Fetch a web page's preview image (og:image), the way WhatsApp or Slack build link previews.

Only the signed-in admin can trigger this, but the server still refuses to fetch anything
that is not a public website (no localhost, private networks or cloud metadata addresses).
"""
import ipaddress
import socket
from html.parser import HTMLParser
from urllib.parse import urljoin, urlparse

import httpx

MAX_HTML = 1_000_000
MAX_IMAGE = 5 * 1024 * 1024
MAX_REDIRECTS = 3
HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; PortfolioPreviewBot/1.0)",
    "Accept": "text/html,image/*;q=0.9,*/*;q=0.5",
}
META_KEYS = ["og:image:secure_url", "og:image", "og:image:url", "twitter:image", "twitter:image:src"]


class PreviewError(Exception):
    pass


def _assert_public(host: str) -> None:
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror:
        raise PreviewError("Could not find that website")
    for info in infos:
        ip = ipaddress.ip_address(info[4][0].split("%")[0])
        if ip.version == 6 and ip.ipv4_mapped:
            ip = ip.ipv4_mapped
        if not ip.is_global:
            raise PreviewError("That address is not a public website")


def _get(client: httpx.Client, url: str, limit: int, types: tuple, truncate: bool):
    """GET with manual redirects so every hop is checked. Returns (final_url, body)."""
    for _ in range(MAX_REDIRECTS + 1):
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.hostname:
            raise PreviewError("Enter a full link starting with http:// or https://")
        _assert_public(parsed.hostname)
        with client.stream("GET", url) as r:
            if r.is_redirect:
                location = r.headers.get("location")
                if not location:
                    raise PreviewError("The website sent a broken redirect")
                url = urljoin(url, location)
                continue
            if r.status_code >= 400:
                raise PreviewError(f"The website answered with error {r.status_code}")
            ctype = r.headers.get("content-type", "").split(";")[0].strip().lower()
            if not ctype.startswith(types):
                raise PreviewError("The website returned an unexpected kind of file")
            body = bytearray()
            for chunk in r.iter_bytes():
                body += chunk
                if len(body) > limit:
                    if truncate:  # the <head> is at the top, so a cut-off page is fine
                        break
                    raise PreviewError("The preview image is too large")
            return url, bytes(body)
    raise PreviewError("Too many redirects")


class _MetaParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.found: dict[str, str] = {}

    def handle_starttag(self, tag, attrs):
        if tag != "meta":
            return
        a = {k.lower(): v for k, v in attrs if v is not None}
        key = (a.get("property") or a.get("name") or "").lower()
        if key in META_KEYS and a.get("content"):
            self.found.setdefault(key, a["content"].strip())


def fetch_preview_image(page_url: str) -> bytes:
    # trust_env=False: ignore proxy environment variables
    with httpx.Client(timeout=8, headers=HEADERS, follow_redirects=False, trust_env=False) as client:
        final_url, html = _get(client, page_url, MAX_HTML, ("text/html", "application/xhtml"), truncate=True)
        parser = _MetaParser()
        parser.feed(html.decode("utf-8", "ignore"))
        for key in META_KEYS:
            if key in parser.found:
                image_url = urljoin(final_url, parser.found[key])
                break
        else:
            raise PreviewError("No preview image found on that page")
        _, data = _get(client, image_url, MAX_IMAGE, ("image/",), truncate=False)
        return data
