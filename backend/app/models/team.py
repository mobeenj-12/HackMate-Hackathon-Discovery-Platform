import datetime
from sqlalchemy import Column, String, Text, Integer, DateTime, ForeignKey, UniqueConstraint, JSON
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class Team(Base):
    __tablename__ = "teams"

    id = Column(String(64), primary_key=True, index=True)
    hackathon_id = Column(String(64), ForeignKey("hackathons.id", ondelete="CASCADE"), nullable=False, index=True)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    leader_id = Column(String(64), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False, index=True)
    
    max_team_size = Column(Integer, nullable=False, default=4)
    # Recruitment status: OPEN, FULL, CLOSED, ARCHIVED
    recruitment_status = Column(String(20), nullable=False, default="OPEN", index=True)
    
    # Required skills for team recruitment
    required_skills = Column(JSON, default=list, nullable=False)
    
    # Timestamps
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), onupdate=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)

    # Relationships
    hackathon = relationship("Hackathon", back_populates="teams")
    leader = relationship("User", back_populates="teams_led", foreign_keys=[leader_id])
    members = relationship("TeamMember", back_populates="team", cascade="all, delete-orphan")
    join_requests = relationship("JoinRequest", back_populates="team", cascade="all, delete-orphan")

class TeamMember(Base):
    __tablename__ = "team_members"

    id = Column(String(64), primary_key=True, index=True)
    team_id = Column(String(64), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(String(20), nullable=False, default="member") # leader, member
    joined_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)

    # Relationships
    team = relationship("Team", back_populates="members")
    user = relationship("User", back_populates="memberships")

    # Enforce one membership per user per team
    __table_args__ = (
        UniqueConstraint("team_id", "user_id", name="uq_team_user_membership"),
    )
