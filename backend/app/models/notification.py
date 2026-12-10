import datetime
from sqlalchemy import Column, String, Text, Boolean, DateTime, ForeignKey, Index
from sqlalchemy.orm import relationship
from backend.app.core.database import Base

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(64), primary_key=True, index=True)
    user_id = Column(String(64), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(50), nullable=False) # join_request_received, join_request_accepted, join_request_rejected, team_full, recruitment_closed, system
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    link = Column(String(512), nullable=True) # Direct target route in app
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    created_at = Column(DateTime, default=lambda: datetime.datetime.now(datetime.timezone.utc), nullable=False, index=True)

    # Relationships
    user = relationship("User", back_populates="notifications")

# Fast index for fetching user unread notifications
Index("idx_user_notifications_unread", Notification.user_id, Notification.is_read)
