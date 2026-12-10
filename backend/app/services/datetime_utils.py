import datetime
from typing import Optional

import pytz

UTC = datetime.timezone.utc
KOLKATA_TZ = pytz.timezone("Asia/Kolkata")


def _with_timezone(
    value: datetime.datetime,
    default_timezone: datetime.tzinfo,
) -> datetime.datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        localize = getattr(default_timezone, "localize", None)
        if callable(localize):
            return localize(value)
        return value.replace(tzinfo=default_timezone)
    return value


def to_utc_aware(
    value: Optional[datetime.datetime],
    default_timezone: datetime.tzinfo = UTC,
) -> Optional[datetime.datetime]:
    if value is None:
        return None
    return _with_timezone(value, default_timezone).astimezone(UTC)
