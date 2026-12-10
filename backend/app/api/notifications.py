import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.security import get_current_user_payload
from backend.app.models.notification import Notification
from backend.app.schemas.notification import NotificationResponse, NotificationUnreadCount

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("", response_model=List[NotificationResponse])
def get_user_notifications(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Returns in-app notifications for the authenticated student, sorted by newest first."""
    user_id = payload.get("sub")
    notifs = db.query(Notification).filter(
        Notification.user_id == user_id
    ).order_by(Notification.created_at.desc()).limit(50).all()
    return notifs

@router.get("/unread-count", response_model=NotificationUnreadCount)
def get_unread_count(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Fast query for active unread notification badge indicator."""
    user_id = payload.get("sub")
    count = db.query(Notification).filter(
        Notification.user_id == user_id,
        Notification.is_read == False
    ).count()
    return NotificationUnreadCount(unread_count=count)

@router.patch("/{notification_id}/read")
def mark_notification_read(
    notification_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Marks a single notification as read. Enforces that only recipient can update."""
    user_id = payload.get("sub")
    notif = db.query(Notification).filter(Notification.id == notification_id).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")

    if notif.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot access another user's notifications.")

    notif.is_read = True
    db.commit()
    return {"status": "success", "message": "Notification marked as read."}

@router.post("/mark-all-read")
def mark_all_notifications_read(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Marks all notifications for the authenticated user as read."""
    user_id = payload.get("sub")
    db.query(Notification).filter(
        Notification.user_id == user_id,
        Notification.is_read == False
    ).update({"is_read": True})
    db.commit()
    return {"status": "success", "message": "All notifications marked as read."}
