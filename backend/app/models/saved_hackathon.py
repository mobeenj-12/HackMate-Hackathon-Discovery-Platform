import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class SavedHackathon(Base):
    __tablename__ = "saved_hackathons"

    id = Column(String(64), primary_key=True, index=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    hackathon_id = Column(String(64), ForeignKey("hackathons.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False)

    # Relationships
    user = relationship("User", back_populates="saved_hackathons")
    hackathon = relationship("Hackathon", back_populates="saved_by")

    # Enforce one save per user per hackathon
    __table_args__ = (
        UniqueConstraint("user_id", "hackathon_id", name="uq_user_hackathon_saved"),
    )
