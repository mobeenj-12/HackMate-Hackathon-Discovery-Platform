import datetime
from typing import Optional, Tuple

from backend.app.services.datetime_utils import KOLKATA_TZ, to_utc_aware

class HackathonStatus:
    UPCOMING = "UPCOMING"
    REGISTRATION_OPEN = "REGISTRATION OPEN"
    REGISTRATION_CLOSED = "REGISTRATION CLOSED"
    LIVE = "LIVE"
    ENDED = "ENDED"
    UNAVAILABLE = "UNAVAILABLE"

def normalize_to_kolkata(dt: Optional[datetime.datetime]) -> Optional[datetime.datetime]:
    if dt is None:
        return None
    return to_utc_aware(dt).astimezone(KOLKATA_TZ)

def calculate_hackathon_status(
    registration_start: Optional[datetime.datetime],
    registration_deadline: Optional[datetime.datetime],
    event_start: Optional[datetime.datetime],
    event_end: Optional[datetime.datetime],
    current_time: Optional[datetime.datetime] = None
) -> Tuple[str, str]:
    """
    Shared Status Engine adhering to Section 9:
    Evaluates current time against boundaries in Asia/Kolkata timezone.
    Returns (status_code, status_display_label).
    
    Precedence Rules:
    1. If missing all dates -> UNAVAILABLE.
    2. If event_end exists and now > event_end -> ENDED.
    3. If event_start and event_end exist and event_start <= now <= event_end -> LIVE.
    4. If registration_deadline exists:
         - If now > registration_deadline:
             - If event_start exists and now < event_start -> REGISTRATION CLOSED.
             - If no event dates or event_start is in future -> REGISTRATION CLOSED.
         - If registration_start exists and now < registration_start -> UPCOMING.
         - If (registration_start is None or now >= registration_start) and now <= registration_deadline:
             -> REGISTRATION OPEN.
    5. If registration dates missing, check event dates:
         - If event_start and now < event_start -> UPCOMING.
    6. Otherwise -> UNAVAILABLE.
    """
    if not any([registration_start, registration_deadline, event_start, event_end]):
        return (HackathonStatus.UNAVAILABLE, "Status Unavailable")

    if current_time is None:
        now = datetime.datetime.now(KOLKATA_TZ)
    else:
        now = normalize_to_kolkata(current_time)

    reg_start = normalize_to_kolkata(registration_start)
    reg_deadline = normalize_to_kolkata(registration_deadline)
    ev_start = normalize_to_kolkata(event_start)
    ev_end = normalize_to_kolkata(event_end)

    # 1. Check if event has ended
    if ev_end and now > ev_end:
        return (HackathonStatus.ENDED, "Event Ended")

    # 2. Check if event is currently live
    if ev_start and ev_end and (ev_start <= now <= ev_end):
        return (HackathonStatus.LIVE, "Live Now")

    # 3. Check registration deadline
    if reg_deadline:
        if now > reg_deadline:
            if ev_start and now < ev_start:
                return (HackathonStatus.REGISTRATION_CLOSED, "Registration Closed")
            if not ev_start and not ev_end:
                return (HackathonStatus.REGISTRATION_CLOSED, "Registration Closed")
        elif reg_start and now < reg_start:
            return (HackathonStatus.UPCOMING, "Upcoming")
        elif (not reg_start or now >= reg_start) and now <= reg_deadline:
            return (HackathonStatus.REGISTRATION_OPEN, "Registration Open")

    # 4. If only event start exists
    if ev_start and not reg_deadline:
        if now < ev_start:
            return (HackathonStatus.UPCOMING, "Upcoming")
        if not ev_end and now >= ev_start:
            return (HackathonStatus.LIVE, "Live Now")

    return (HackathonStatus.UNAVAILABLE, "Status Unavailable")
