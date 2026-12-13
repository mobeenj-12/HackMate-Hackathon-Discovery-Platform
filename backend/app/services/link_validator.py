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
        return True

    if (ip.is_private or ip.is_loopback or ip.is_link_local or
            ip.is_multicast or ip.is_unspecified or ip.is_reserved):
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
        parsed.port
    except (ValueError, urllib.parse.ParseError) as exc:
        return False, f"Invalid URL structure: {exc}"

    if parsed.scheme.lower() not in ("http", "https"):
        return False, "URL scheme must be HTTP or HTTPS."

    hostname = parsed.hostname
    if not hostname:
        return False, "URL must contain a valid domain name."

    if parsed.username or parsed.password:
        return False, "URL must not contain embedded credentials."

    # Deny standard localhost references
    lower_host = hostname.lower()
    if lower_host in ("localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal"):
        return False, "Access to private or local addresses is prohibited."

    if any(character.isspace() for character in lower_host):
        return False, "URL contains an invalid hostname."

    try:
        ipaddress.ip_address(lower_host)
    except ValueError:
        normalized_host = lower_host.rstrip(".")
        labels = normalized_host.split(".")
        if (not normalized_host or len(normalized_host) > 253 or
                any(not label or len(label) > 63 or
                    not all(char.isalnum() or char == "-" for char in label) or
                    label.startswith("-") or label.endswith("-")
                    for label in labels)):
            return False, "URL contains an invalid hostname."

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

    current_url = url
    try:
        async with httpx.AsyncClient(timeout=timeout_seconds, follow_redirects=False) as client:
            for _ in range(4):
                safe, msg = is_safe_external_url(current_url)
                if not safe:
                    return False, msg

                response = await client.head(current_url)
                if response.status_code in [403, 405]:
                    async with client.stream(
                        "GET",
                        current_url,
                        headers={"User-Agent": "HackMateBot/1.0 (+https://hackmate.student)"}
                    ) as streamed_response:
                        response = streamed_response
                        bytes_read = 0
                        async for chunk in streamed_response.aiter_bytes():
                            bytes_read += len(chunk)
                            if bytes_read > 64 * 1024:
                                break

                if response.is_redirect:
                    location = response.headers.get("location")
                    if not location:
                        return False, "Redirect did not provide a destination."
                    current_url = urllib.parse.urljoin(current_url, location)
                    continue

                if response.status_code < 400:
                    return True, f"Link reachable (HTTP {response.status_code})"
                return False, f"Link returned error status {response.status_code}"

            return False, "Too many redirects."
    except httpx.TimeoutException:
        return False, "Connection timed out."
    except httpx.HTTPError:
        return False, "Connection failed."
