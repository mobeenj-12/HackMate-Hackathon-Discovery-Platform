import datetime
import pytz
import pytest

from backend.app.services.datetime_utils import UTC, to_utc_aware
from backend.app.services.live_sync import _parse_feed_datetime
from backend.app.models.hackathon import UTCDateTime
from backend.app.services.status_engine import calculate_hackathon_status, HackathonStatus, KOLKATA_TZ
from backend.app.services.skill_matcher import calculate_skill_match, normalize_skill, normalize_skill_set
from backend.app.services.link_validator import is_safe_external_url, is_safe_ip_address

def test_feed_deadlines_normalize_to_utc_before_status_calculation():
    deadline = _parse_feed_datetime("2026-11-30T18:28:59+05:30", KOLKATA_TZ)
    assert deadline == datetime.datetime(2026, 11, 30, 12, 58, 59, tzinfo=UTC)
    assert _parse_feed_datetime("2026-11-30T18:28:59", KOLKATA_TZ) == deadline
    assert _parse_feed_datetime("2026-11-30T18:29:00.000Z", UTC) == datetime.datetime(
        2026, 11, 30, 18, 29, tzinfo=UTC
    )

    reg_start = _parse_feed_datetime("2026-11-29T00:00:00+05:30", KOLKATA_TZ)
    event_start = _parse_feed_datetime("2026-12-02T18:28:59+05:30", KOLKATA_TZ)
    event_end = _parse_feed_datetime("2026-12-04T18:28:59+05:30", KOLKATA_TZ)
    now = KOLKATA_TZ.localize(datetime.datetime(2026, 11, 30, 19, 34))
    status, _ = calculate_hackathon_status(reg_start, deadline, event_start, event_end, now)
    assert status == HackathonStatus.REGISTRATION_CLOSED

def test_utc_datetime_storage_requires_timezone_and_restores_utc():
    value = KOLKATA_TZ.localize(datetime.datetime(2026, 11, 30, 18, 28, 59))
    normalized = to_utc_aware(value)
    column_type = UTCDateTime()

    assert column_type.process_bind_param(normalized, None) == datetime.datetime(2026, 11, 30, 12, 58, 59)
    assert column_type.process_result_value(datetime.datetime(2026, 11, 30, 12, 58, 59), None) == normalized
    with pytest.raises(ValueError, match="must include a timezone"):
        column_type.process_bind_param(datetime.datetime(2026, 11, 30, 18, 28, 59), None)

def test_status_engine_registration_open():
    now = datetime.datetime.now(KOLKATA_TZ)
    reg_start = now - datetime.timedelta(days=2)
    reg_deadline = now + datetime.timedelta(days=5)
    ev_start = now + datetime.timedelta(days=10)
    ev_end = now + datetime.timedelta(days=12)

    status_code, label = calculate_hackathon_status(reg_start, reg_deadline, ev_start, ev_end, current_time=now)
    assert status_code == HackathonStatus.REGISTRATION_OPEN
    assert label == "Registration Open"

def test_status_engine_upcoming():
    now = datetime.datetime.now(KOLKATA_TZ)
    reg_start = now + datetime.timedelta(days=2)
    reg_deadline = now + datetime.timedelta(days=10)
    ev_start = now + datetime.timedelta(days=15)
    ev_end = now + datetime.timedelta(days=17)

    status_code, label = calculate_hackathon_status(reg_start, reg_deadline, ev_start, ev_end, current_time=now)
    assert status_code == HackathonStatus.UPCOMING
    assert label == "Upcoming"

def test_status_engine_registration_closed():
    now = datetime.datetime.now(KOLKATA_TZ)
    reg_start = now - datetime.timedelta(days=10)
    reg_deadline = now - datetime.timedelta(days=2)
    ev_start = now + datetime.timedelta(days=5)
    ev_end = now + datetime.timedelta(days=7)

    status_code, label = calculate_hackathon_status(reg_start, reg_deadline, ev_start, ev_end, current_time=now)
    assert status_code == HackathonStatus.REGISTRATION_CLOSED
    assert label == "Registration Closed"

def test_status_engine_live():
    now = datetime.datetime.now(KOLKATA_TZ)
    reg_start = now - datetime.timedelta(days=20)
    reg_deadline = now - datetime.timedelta(days=5)
    ev_start = now - datetime.timedelta(hours=2)
    ev_end = now + datetime.timedelta(hours=20)

    status_code, label = calculate_hackathon_status(reg_start, reg_deadline, ev_start, ev_end, current_time=now)
    assert status_code == HackathonStatus.LIVE
    assert label == "Live Now"

def test_status_engine_ended():
    now = datetime.datetime.now(KOLKATA_TZ)
    reg_start = now - datetime.timedelta(days=30)
    reg_deadline = now - datetime.timedelta(days=15)
    ev_start = now - datetime.timedelta(days=10)
    ev_end = now - datetime.timedelta(days=8)

    status_code, label = calculate_hackathon_status(reg_start, reg_deadline, ev_start, ev_end, current_time=now)
    assert status_code == HackathonStatus.ENDED
    assert label == "Event Ended"

def test_status_engine_unavailable_when_no_dates():
    status_code, label = calculate_hackathon_status(None, None, None, None)
    assert status_code == HackathonStatus.UNAVAILABLE
    assert label == "Status Unavailable"

def test_skill_matcher_normalized_aliases():
    assert normalize_skill("react.js") == "React"
    assert normalize_skill("NodeJS") == "Node.js"
    assert normalize_skill("JS") == "JavaScript"
    assert normalize_skill("Figma") == "UI/UX Design"
    assert normalize_skill("py") == "Python"

def test_skill_matcher_calculation():
    # Prompt example:
    # Required: React, Node.js, Figma
    # Student: React, Node.js, Java
    # Matches: React, Node.js -> 2/3 = 66.7%
    required = ["React", "Node.js", "Figma"]
    student = ["React", "Node.js", "Java"]

    result = calculate_skill_match(required, student)
    assert result["match_percentage"] == 66.7
    assert "React" in result["matching_skills"]
    assert "Node.js" in result["matching_skills"]
    assert "UI/UX Design" in result["missing_skills"]
    assert result["status"] == "CALCULATED"

def test_skill_matcher_empty_required():
    result = calculate_skill_match([], ["React", "Python"])
    assert result["match_percentage"] is None
    assert result["status"] == "NOT_ENOUGH_INFORMATION"

def test_link_validator_ssrf_protection():
    # Loopback & private IP rejection
    safe, msg = is_safe_external_url("http://127.0.0.1:8000")
    assert safe is False

    safe, msg = is_safe_external_url("http://localhost:3000")
    assert safe is False

    assert is_safe_ip_address("64:ff9b::dc6:c4f1") is True
    assert is_safe_ip_address("64:ff9b::c0a8:0101") is False

    safe, msg = is_safe_external_url("ftp://example.com")
    assert safe is False
    assert "scheme" in msg.lower()

    # Public valid domain
    safe, msg = is_safe_external_url("https://sih.gov.in")
    assert safe is True
