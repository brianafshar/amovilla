"""Best-effort extraction of coordinates from a Google Maps link."""
import re
from urllib.parse import unquote, urlparse
from urllib.request import HTTPRedirectHandler, Request, build_opener

_PATTERNS = [
    re.compile(r"!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)"),
    re.compile(r"@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)"),
    re.compile(r"[?&](?:q|ll|query|destination|center)=(-?\d{1,3}\.\d+)(?:,|%2C)\s*(-?\d{1,3}\.\d+)"),
]


def allowed_host(url):
    host = (urlparse(url).hostname or "").lower()
    return host == "google.com" or host.endswith(".google.com") or host in ("maps.app.goo.gl", "goo.gl")


def parse_coords(url):
    text = unquote(url)
    for pattern in _PATTERNS:
        m = pattern.search(text) or pattern.search(url)
        if m:
            lat, lng = float(m.group(1)), float(m.group(2))
            if -90 <= lat <= 90 and -180 <= lng <= 180:
                return lat, lng
    return None


class _SafeRedirect(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if not allowed_host(newurl):  # never follow a redirect off Google (SSRF guard)
            return None
        return super().redirect_request(req, fp, code, msg, headers, newurl)


def coords_from_maps_url(url, timeout=5):
    """(lat, lng) or None. Long links are parsed offline; short links are resolved by following redirects."""
    if not url or not allowed_host(url):
        return None
    found = parse_coords(url)
    if found:
        return found
    try:
        with build_opener(_SafeRedirect).open(Request(url, headers={"User-Agent": "Mozilla/5.0"}), timeout=timeout) as response:
            return parse_coords(response.geturl())
    except Exception:  # offline server, blocked, timeout: the admin can type the coordinates instead
        return None
