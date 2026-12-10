import datetime
from sqlalchemy import Column, String, Text, Boolean, DateTime, JSON
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(String(64), primary_key=True, index=True) # Supabase UUID
    email = Column(String(255), unique=True, index=True, nullable=False)
    full_name = Column(String(255), nullable=False)
    college = Column(String(255), nullable=False)
    branch = Column(String(255), nullable=False)
    academic_year = Column(String(50), nullable=False) # e.g. "1st Year", "2nd Year", "3rd Year", "4th Year"
    
    # Optional Profile Fields
    avatar_url = Column(String(1024), nullable=True)
    bio = Column(Text, nullable=True)
    skills = Column(JSON, default=list, nullable=False) # List of normalized skills
    preferred_domains = Column(JSON, default=list, nullable=False) # Web, AI/ML, Cloud, Cyber, etc.
    state = Column(String(100), nullable=True)
    city = Column(String(100), nullable=True)
    github_url = Column(String(512), nullable=True)
    linkedin_url = Column(String(512), nullable=True)
    portfolio_url = Column(String(512), nullable=True)
    
    # Privacy
    is_email_public = Column(Boolean, default=False, nullable=False)
    
    # Timestamps
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), onupdate=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)

    # Relationships
    teams_led = relationship("Team", back_populates="leader", foreign_keys="Team.leader_id")
    memberships = relationship("TeamMember", back_populates="user", cascade="all, delete-orphan")
    join_requests = relationship("JoinRequest", back_populates="applicant", cascade="all, delete-orphan")
    saved_hackathons = relationship("SavedHackathon", back_populates="user", cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")
