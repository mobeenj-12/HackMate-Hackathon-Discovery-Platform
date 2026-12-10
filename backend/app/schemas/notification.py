from pydantic import BaseModel
from typing import Optional, List
import datetime
from backend.app.schemas.hackathon import HackathonResponse

class SavedHackathonResponse(BaseModel):
    id: str
    user_id: str
    hackathon_id: str
    created_at: datetime.datetime
    hackathon: Optional[HackathonResponse] = None

    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    id: str
    user_id: str
    type: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class NotificationUnreadCount(BaseModel):
    unread_count: int
