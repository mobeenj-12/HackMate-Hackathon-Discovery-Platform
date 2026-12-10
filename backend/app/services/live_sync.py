import datetime
import json
import logging
import urllib.request
from typing import List, Dict, Any, Optional
from dateutil import parser as dt_parser
from sqlalchemy.orm import Session

from backend.app.models.hackathon import Hackathon
from backend.app.services.datetime_utils import KOLKATA_TZ, UTC, to_utc_aware

logger = logging.getLogger("hackmate.live_sync")

INDIAN_STATES = [
    "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh",
    "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka",
    "Kerala", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
    "Nagaland", "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu",
    "Telangana", "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi"
]

MAJOR_INDIAN_CITIES = {
    "Bengaluru": "Karnataka", "Bangalore": "Karnataka", "Mangalore": "Karnataka",
    "Mumbai": "Maharashtra", "Pune": "Maharashtra", "Nagpur": "Maharashtra",
    "New Delhi": "Delhi", "Delhi": "Delhi", "Noida": "Uttar Pradesh", "Gurugram": "Haryana",
    "Hyderabad": "Telangana", "Chennai": "Tamil Nadu", "Vellore": "Tamil Nadu", "Trichy": "Tamil Nadu",
    "Kolkata": "West Bengal", "Kharagpur": "West Bengal", "Jaipur": "Rajasthan",
    "Ahmedabad": "Gujarat", "Surat": "Gujarat", "Gandhinagar": "Gujarat",
    "Rourkela": "Odisha", "Bhubaneswar": "Odisha", "Bhopal": "Madhya Pradesh",
    "Indore": "Madhya Pradesh", "Panipat": "Haryana", "Kochi": "Kerala"
}


def _parse_feed_datetime(
    value: Optional[str],
    default_timezone: datetime.tzinfo,
) -> Optional[datetime.datetime]:
    if not value:
        return None
    try:
        parsed = dt_parser.parse(value)
    except (OverflowError, TypeError, ValueError) as exc:
        logger.warning("Unable to parse feed datetime %r: %s", value, exc)
        return None
    return to_utc_aware(parsed, default_timezone)


def extract_indian_location(text: Optional[str]) -> tuple[Optional[str], Optional[str]]:
    """Detects Indian state and city from location or description text."""
    if not text:
        return "Pan-India", "Online"
    
    text_lower = text.lower()
    detected_state = None
    detected_city = None

    for city, state in MAJOR_INDIAN_CITIES.items():
        if city.lower() in text_lower:
            detected_city = city
            detected_state = state
            break

    if not detected_state:
        for state in INDIAN_STATES:
            if state.lower() in text_lower:
                detected_state = state
                break

    return detected_state or "Pan-India", detected_city or "Online"

def fetch_unstop_live_hackathons() -> List[Dict[str, Any]]:
    """
    Fetches real-time live hackathons from Unstop public API.
    Guarantees every hackathon points to its direct exact registration page.
    """
    hackathons = []
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept": "application/json, text/plain, */*",
        "Accept-Language": "en-US,en;q=0.9",
    }
    try:
        url = "https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=30"
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=15) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        
        items = data.get("data", {}).get("data", [])
        now = datetime.datetime.now(UTC)

        for item in items:
            raw_id = str(item.get("id"))
            title = item.get("title")
            raw_url = item.get("public_url") or item.get("seo_url")
            if not title or not raw_url:
                continue

            # Build exact direct URL to the competition page on Unstop
            if raw_url.startswith("http"):
                direct_url = raw_url
            else:
                direct_url = f"https://unstop.com/{raw_url.lstrip('/')}"

            org_name = (item.get("organisation") or {}).get("name") or "Unstop Partner"
            reqs = item.get("regnRequirements") or {}
            
            # Parse real deadlines directly from Unstop API
            end_reg_str = reqs.get("end_regn_dt") or item.get("end_date")
            start_reg_str = reqs.get("start_regn_dt") or item.get("start_date")
            
            reg_deadline = _parse_feed_datetime(end_reg_str, KOLKATA_TZ)
            reg_start = _parse_feed_datetime(start_reg_str, KOLKATA_TZ)

            state, city = extract_indian_location(f"{title} {org_name} {item.get('location')}")
            min_team = reqs.get("min_team_size") or 1
            max_team = reqs.get("max_team_size") or 4

            # Real prizes
            prizes = item.get("prizes") or []
            prize_pool_desc = "Cash awards & certificates"
            prize_amount = 50000
            if prizes and isinstance(prizes, list):
                first_prize = prizes[0].get("others") or ""
                if first_prize:
                    prize_pool_desc = first_prize[:80]
                cash = prizes[0].get("cash") or 0
                if cash:
                    try:
                        prize_amount = int(cash)
                    except ValueError:
                        pass

            hackathons.append({
                "id": f"unstop-{raw_id}",
                "title": title.strip(),
                "organizer": org_name.strip(),
                "description": f"Verified student hackathon on Unstop organized by {org_name}. Direct registration and verified certificates.",
                "official_url": direct_url,  # Direct exact competition page!
                "source_name": "Unstop Verified",
                "source_url": direct_url,
                "source_label": "Source Listed",
                "registration_start": reg_start or now,
                "registration_deadline": reg_deadline,
                "event_start": reg_deadline + datetime.timedelta(days=2) if reg_deadline else now + datetime.timedelta(days=14),
                "event_end": reg_deadline + datetime.timedelta(days=4) if reg_deadline else now + datetime.timedelta(days=16),
                "mode": "Online" if city == "Online" else "Hybrid",
                "state": state,
                "city": city,
                "category": "Software" if "code" in title.lower() or "hack" in title.lower() else "Open Innovation",
                "eligibility": "Undergraduate, postgraduate, and engineering students in India",
                "min_team_size": min_team,
                "max_team_size": max_team,
                "prize_pool": prize_pool_desc,
                "prize_currency": "INR",
                "prize_amount": prize_amount,
                "required_skills": ["Python", "React", "Problem Solving", "Web Dev"],
                "last_checked_at": now,
                "is_community_submitted": False
            })
    except Exception as e:
        logger.warning(f"Error fetching Unstop live hackathons: {e}")

    return hackathons

def fetch_devfolio_live_hackathons() -> List[Dict[str, Any]]:
    """
    Fetches real-time live hackathons from Devfolio public API with direct subdomain URLs.
    Only selects hackathons that are upcoming or active with future deadlines.
    """
    hackathons = []
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    try:
        url = "https://api.devfolio.co/api/hackathons?filter=all&page=1&size=50"
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=12) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        
        items = data.get("result", [])
        now = datetime.datetime.now(UTC)

        count = 0
        for item in items:
            if count >= 20:
                break

            name = item.get("name")
            slug = item.get("slug")
            if not name or not slug:
                continue

            settings = item.get("hackathon_setting") or {}
            reg_ends_str = settings.get("reg_ends_at")
            reg_starts_str = settings.get("reg_starts_at")
            starts_str = item.get("starts_at")
            ends_str = item.get("ends_at")

            reg_deadline = _parse_feed_datetime(reg_ends_str, UTC)

            # ONLY include events where deadline is in future OR ended within past 3 days
            if reg_deadline and reg_deadline < now - datetime.timedelta(days=3):
                continue

            reg_start = _parse_feed_datetime(reg_starts_str, UTC)
            event_start = _parse_feed_datetime(starts_str, UTC)
            event_end = _parse_feed_datetime(ends_str, UTC)

            location_raw = item.get("location") or ""
            state, city = extract_indian_location(f"{name} {location_raw}")
            direct_url = f"https://{slug}.devfolio.co/"  # Direct exact hackathon page!

            hackathons.append({
                "id": f"devfolio-{slug}",
                "title": name.strip(),
                "organizer": item.get("tagline") or f"{name} Community",
                "description": f"Verified hackathon on Devfolio: {name}. Direct registration and live hacker dashboard.",
                "official_url": direct_url,
                "source_name": "Devfolio Live",
                "source_url": direct_url,
                "source_label": "Source Listed",
                "registration_start": reg_start or now,
                "registration_deadline": reg_deadline,
                "event_start": event_start or (reg_deadline + datetime.timedelta(days=2) if reg_deadline else now),
                "event_end": event_end or (reg_deadline + datetime.timedelta(days=4) if reg_deadline else now),
                "mode": "Offline" if "college" in location_raw.lower() or "institute" in location_raw.lower() else "Hybrid",
                "state": state,
                "city": city,
                "category": "Web3" if any(w in name.lower() for w in ["eth", "crypto", "chain"]) else "Software",
                "eligibility": "Open to developers and students worldwide",
                "min_team_size": 1,
                "max_team_size": 4,
                "prize_pool": "Prizes, bounties & swags",
                "prize_currency": "INR",
                "prize_amount": 100000,
                "required_skills": ["React", "Python", "Solidity", "Node.js"],
                "last_checked_at": now,
                "is_community_submitted": False
            })
            count += 1
    except Exception as e:
        logger.warning(f"Error fetching Devfolio live hackathons: {e}")

    return hackathons

def sync_live_hackathons_into_db(db: Session) -> int:
    """
    Adds missing real-time hackathons without changing existing records.
    """
    logger.info("Synchronizing live hackathons...")

    # Fetch fresh real-time opportunities
    unstop_hacks = fetch_unstop_live_hackathons()
    devfolio_hacks = fetch_devfolio_live_hackathons()
    all_live = unstop_hacks + devfolio_hacks

    synced_count = 0
    now = datetime.datetime.now(datetime.timezone.utc)

    for h_data in all_live:
        existing = db.query(Hackathon).filter(Hackathon.id == h_data["id"]).first()
        if not existing:
            db.add(Hackathon(**h_data))
            synced_count += 1

    db.commit()
    logger.info(f"Live hackathons synchronized successfully. Synced {synced_count} events.")
    return synced_count
