import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class HackathonReport(Base):
    __tablename__ = "hackathon_reports"

    id = Column(String(64), primary_key=True, index=True)
    hackathon_id = Column(String(64), ForeignKey("hackathons.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    reason = Column(String(100), nullable=False) # e.g. "Broken Link", "Inaccurate Information", "Duplicate Listing", "Expired Event"
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)

    # Relationships
    hackathon = relationship("Hackathon", back_populates="reports")
