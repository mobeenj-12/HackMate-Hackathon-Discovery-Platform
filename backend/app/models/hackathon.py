import datetime
from sqlalchemy import Column, String, Text, Boolean, DateTime, Integer, JSON, Index
from sqlalchemy.types import TypeDecorator
from sqlalchemy.orm import relationship
from backend.app.core.database import Base
from backend.app.services.datetime_utils import UTC


class UTCDateTime(TypeDecorator):
    impl = DateTime
    cache_ok = True

    def process_bind_param(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("Hackathon datetimes must include a timezone.")
        return value.astimezone(UTC).replace(tzinfo=None)

    def process_result_value(self, value, dialect):
        if value is None:
            return None
        if value.tzinfo is None or value.utcoffset() is None:
            value = value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

class Hackathon(Base):
    __tablename__ = "hackathons"

    id = Column(String(64), primary_key=True, index=True)
    title = Column(String(255), nullable=False, index=True)
    organizer = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=False)
    official_url = Column(String(1024), nullable=False)
    
    # Source & Attribution
    source_name = Column(String(100), nullable=False, default="Community Submitted")
    source_url = Column(String(1024), nullable=True)
    source_label = Column(String(50), nullable=False, default="Community Submitted") 
    # e.g. "Source Listed", "Community Submitted", "Information Incomplete", "Link Check Failed", "Manually Seeded Development Record"
    
    # Datetimes are stored as UTC and returned with an explicit UTC offset.
    registration_start = Column(UTCDateTime(), nullable=True)
    registration_deadline = Column(UTCDateTime(), nullable=True, index=True)
    event_start = Column(UTCDateTime(), nullable=True, index=True)
    event_end = Column(UTCDateTime(), nullable=True)
    
    # Mode & Location
    mode = Column(String(20), nullable=False, default="Online", index=True) # Online, Offline, Hybrid
    state = Column(String(100), nullable=True, index=True)
    city = Column(String(100), nullable=True, index=True)
    
    # Classification & Eligibility
    category = Column(String(100), nullable=False, default="Software", index=True) # Software, Hardware, Combined, AI/ML, Web3, Open Innovation
    eligibility = Column(String(255), nullable=True) # e.g. "College Students", "Open to All", "Engineering Undergrads"
    
    # Team Size & Prizes
    min_team_size = Column(Integer, nullable=False, default=1)
    max_team_size = Column(Integer, nullable=False, default=4)
    prize_pool = Column(String(100), nullable=True) # e.g. "₹1,00,000", "$10,000", "Swags & Certificate"
    prize_currency = Column(String(10), nullable=True, default="INR")
    prize_amount = Column(Integer, nullable=True, default=0, index=True) # numeric for sorting
    
    # Skills / Tags
    required_skills = Column(JSON, default=list, nullable=False)
    
    # Health and Verification
    last_checked_at = Column(UTCDateTime(), nullable=True)
    is_community_submitted = Column(Boolean, default=False, nullable=False)
    created_by_user_id = Column(String(64), nullable=True)
    
    # Timestamps
    created_at = Column(UTCDateTime(), default=lambda: datetime.datetime.now(UTC), nullable=False, index=True)
    updated_at = Column(UTCDateTime(), default=lambda: datetime.datetime.now(UTC), onupdate=lambda: datetime.datetime.now(UTC), nullable=False)

    # Relationships
    teams = relationship("Team", back_populates="hackathon", cascade="all, delete-orphan")
    saved_by = relationship("SavedHackathon", back_populates="hackathon", cascade="all, delete-orphan")
    reports = relationship("HackathonReport", back_populates="hackathon", cascade="all, delete-orphan")

# Composite indexes for search and filtering efficiency
Index("idx_hackathon_search", Hackathon.title, Hackathon.organizer)
Index("idx_hackathon_filter", Hackathon.mode, Hackathon.category, Hackathon.registration_deadline)
