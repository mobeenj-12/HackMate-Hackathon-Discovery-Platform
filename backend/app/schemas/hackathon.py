from pydantic import BaseModel, Field, HttpUrl, field_validator
from typing import Optional, List
import datetime

class HackathonBase(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    organizer: str = Field(..., min_length=2, max_length=255)
    description: str = Field(..., min_length=10)
    official_url: str = Field(..., max_length=1024)
    source_name: Optional[str] = "Community Submitted"
    source_url: Optional[str] = None
    
    registration_start: Optional[datetime.datetime] = None
    registration_deadline: Optional[datetime.datetime] = None
    event_start: Optional[datetime.datetime] = None
    event_end: Optional[datetime.datetime] = None
    
    mode: str = Field("Online", description="Online, Offline, or Hybrid")
    state: Optional[str] = None
    city: Optional[str] = None
    category: str = Field("Software", description="Software, Hardware, Combined, AI/ML, Web3, Open Innovation")
    eligibility: Optional[str] = "Open to All College Students"
    min_team_size: int = Field(1, ge=1, le=20)
    max_team_size: int = Field(4, ge=1, le=20)
    prize_pool: Optional[str] = None
    prize_currency: Optional[str] = "INR"
    prize_amount: Optional[int] = 0
    required_skills: List[str] = Field(default_factory=list)

    @field_validator("official_url")
    def validate_url_protocol(cls, v: str) -> str:
        v_stripped = v.strip()
        if not (v_stripped.startswith("http://") or v_stripped.startswith("https://")):
            raise ValueError("Official registration URL must begin with http:// or https://")
        return v_stripped

    @field_validator("max_team_size")
    def validate_team_sizes(cls, v: int, info) -> int:
        min_size = info.data.get("min_team_size", 1)
        if v < min_size:
            raise ValueError("Maximum team size cannot be smaller than minimum team size.")
        return v

class HackathonSubmission(HackathonBase):
    """Schema for community submission by authenticated students."""
    pass

class HackathonReportCreate(BaseModel):
    reason: str = Field(..., min_length=3, max_length=100)
    details: Optional[str] = Field(None, max_length=1000)

class HackathonResponse(HackathonBase):
    id: str
    source_label: str
    status: str
    status_label: str
    is_community_submitted: bool
    is_owner: bool = False
    last_checked_at: Optional[datetime.datetime] = None
    created_at: datetime.datetime
    updated_at: datetime.datetime
    open_teams_count: Optional[int] = 0
    is_saved: Optional[bool] = False
    report_count: Optional[int] = 0
    is_suspicious: Optional[bool] = False
    is_quarantined: Optional[bool] = False

    class Config:
        from_attributes = True

class HackathonListResponse(BaseModel):
    items: List[HackathonResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
