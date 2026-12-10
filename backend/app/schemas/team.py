from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
import datetime
from backend.app.schemas.user import PublicUserResponse

class TeamMemberResponse(BaseModel):
    id: str
    team_id: str
    user_id: str
    role: str
    joined_at: datetime.datetime
    user: Optional[PublicUserResponse] = None

    class Config:
        from_attributes = True

class TeamBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    hackathon_id: str
    max_team_size: int = Field(4, ge=2, le=20)
    required_skills: List[str] = Field(default_factory=list)

class TeamCreate(TeamBase):
    pass

class TeamUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=100)
    description: Optional[str] = Field(None, max_length=1000)
    max_team_size: Optional[int] = Field(None, ge=2, le=20)
    required_skills: Optional[List[str]] = None
    recruitment_status: Optional[str] = None # OPEN, FULL, CLOSED, ARCHIVED

class TeamLeadershipTransfer(BaseModel):
    new_leader_id: str

class JoinRequestCreate(BaseModel):
    message: Optional[str] = Field(None, max_length=500)

class JoinRequestReview(BaseModel):
    status: str = Field(..., pattern="^(ACCEPTED|REJECTED)$")

class JoinRequestResponse(BaseModel):
    id: str
    team_id: str
    user_id: str
    message: Optional[str] = None
    status: str
    created_at: datetime.datetime
    applicant: Optional[PublicUserResponse] = None
    team_name: Optional[str] = None
    hackathon_title: Optional[str] = None

    class Config:
        from_attributes = True

class TeamResponse(TeamBase):
    id: str
    leader_id: str
    recruitment_status: str
    created_at: datetime.datetime
    updated_at: datetime.datetime
    leader: Optional[PublicUserResponse] = None
    members: List[TeamMemberResponse] = Field(default_factory=list)
    current_size: int = 0
    open_positions: int = 0
    hackathon_title: Optional[str] = None
    hackathon_mode: Optional[str] = None
    hackathon_deadline: Optional[datetime.datetime] = None
    
    # Skill Match (calculated when viewed by an authenticated student)
    skill_match: Optional[Dict[str, Any]] = None
    user_membership_role: Optional[str] = None
    user_has_pending_request: Optional[bool] = False

    class Config:
        from_attributes = True

class TeamListResponse(BaseModel):
    items: List[TeamResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
