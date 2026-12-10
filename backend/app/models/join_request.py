import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class JoinRequest(Base):
    __tablename__ = "join_requests"

    id = Column(String(64), primary_key=True, index=True)
    team_id = Column(String(64), ForeignKey("teams.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    message = Column(Text, nullable=True)
    
    # Status: PENDING, ACCEPTED, REJECTED, CANCELLED, EXPIRED
    status = Column(String(20), nullable=False, default="PENDING", index=True)
    
    # Timestamps
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)
    updated_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), onupdate=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)

    # Relationships
    team = relationship("Team", back_populates="join_requests")
    applicant = relationship("User", back_populates="join_requests")

# Fast lookup for pending requests
Index("idx_user_team_status", JoinRequest.user_id, JoinRequest.team_id, JoinRequest.status)
