from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
import datetime

class UserBase(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=255)
    college: str = Field(..., min_length=2, max_length=255)
    branch: str = Field(..., min_length=2, max_length=255)
    academic_year: str = Field(..., min_length=1, max_length=50) # e.g. "1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"
    bio: Optional[str] = Field(None, max_length=1000)
    avatar_url: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    preferred_domains: List[str] = Field(default_factory=list)
    state: Optional[str] = None
    city: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    is_email_public: bool = False

class UserCreate(UserBase):
    id: str # Supabase Auth UUID
    email: EmailStr

class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=255)
    college: Optional[str] = Field(None, min_length=2, max_length=255)
    branch: Optional[str] = Field(None, min_length=2, max_length=255)
    academic_year: Optional[str] = None
    bio: Optional[str] = Field(None, max_length=1000)
    avatar_url: Optional[str] = None
    skills: Optional[List[str]] = None
    preferred_domains: Optional[List[str]] = None
    state: Optional[str] = None
    city: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    is_email_public: Optional[bool] = None

class UserResponse(UserBase):
    id: str
    email: EmailStr
    created_at: datetime.datetime
    updated_at: datetime.datetime

    class Config:
        from_attributes = True

class PublicUserResponse(BaseModel):
    id: str
    full_name: str
    college: str
    branch: str
    academic_year: str
    bio: Optional[str] = None
    avatar_url: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    preferred_domains: List[str] = Field(default_factory=list)
    state: Optional[str] = None
    city: Optional[str] = None
    github_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    email: Optional[str] = None # Only populated if is_email_public is True

    class Config:
        from_attributes = True
