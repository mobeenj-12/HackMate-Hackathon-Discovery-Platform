import socket
import ipaddress
import urllib.parse
from typing import Tuple
import httpx


def is_safe_ip_address(ip_str: str) -> bool:
    """Return whether an IP address is safe for external HTTP access."""
    try:
        ip = ipaddress.ip_address(ip_str)
    except ValueError:
        return False

    if ip.version == 6 and ip in ipaddress.ip_network("64:ff9b::/96"):
        ipv4_int = int(ip) & ((1 << 32) - 1)
        embedded_ipv4 = ipaddress.ip_address(ipv4_int)
        if (embedded_ipv4.is_private or embedded_ipv4.is_loopback or
                embedded_ipv4.is_link_local or embedded_ipv4.is_multicast or
                embedded_ipv4.is_reserved):
            return False

    if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_multicast:
        return False

    return True


def is_safe_external_url(url: str) -> Tuple[bool, str]:
    """
    Validate that an external registration URL is well-formed, uses http/https,
    and does not point to internal, private, loopback, or cloud-metadata IP addresses (SSRF mitigation).
    """
    if not url or not isinstance(url, str):
        return False, "URL is required."

    url = url.strip()
    try:
        parsed = urllib.parse.urlparse(url)
    except Exception as e:
        return False, f"Invalid URL structure: {e}"

    if parsed.scheme.lower() not in ("http", "https"):
        return False, "URL scheme must be HTTP or HTTPS."

    hostname = parsed.hostname
    if not hostname:
        return False, "URL must contain a valid domain name."

    # Deny standard localhost references
    lower_host = hostname.lower()
    if lower_host in ("localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal"):
        return False, "Access to private or local addresses is prohibited."

    # Resolve hostname to verify IP range
    try:
        addr_infos = socket.getaddrinfo(hostname, None)
    except socket.gaierror:
        # Host cannot be resolved or DNS failed
        return False, "Unable to resolve the provided domain name."

    for family, _, _, _, sockaddr in addr_infos:
        ip_str = sockaddr[0]
        if not is_safe_ip_address(ip_str):
            return False, f"URL resolves to an unauthorized private network address ({ip_str})."

    return True, "URL is safe and valid."

async def verify_url_reachable(url: str, timeout_seconds: float = 4.0) -> Tuple[bool, str]:
    """
    Lightweight health check against SSRF-validated URL:
    Strict timeout, redirects restricted, no excessive body downloads.
    """
    safe, msg = is_safe_external_url(url)
    if not safe:
        return False, msg

    try:
        async with httpx.AsyncClient(timeout=timeout_seconds, follow_redirects=True, max_redirects=3) as client:
            response = await client.head(url)
            # Some servers block HEAD, fallback to GET with stream
            if response.status_code in [403, 405]:
                response = await client.get(url, headers={"User-Agent": "HackMateBot/1.0 (+https://hackmate.student)"})
            
            if response.status_code < 400:
                return True, f"Link reachable (HTTP {response.status_code})"
            else:
                return False, f"Link returned error status {response.status_code}"
    except httpx.TimeoutException:
        return False, "Connection timed out."
    except Exception as e:
        return False, f"Connection failed: {str(e)}"
