import uuid
import datetime
from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.security import get_current_user_payload
from backend.app.models.saved_hackathon import SavedHackathon
from backend.app.models.hackathon import Hackathon
from backend.app.schemas.hackathon import HackathonResponse
from backend.app.api.hackathons import enrich_hackathon

router = APIRouter(prefix="/saved", tags=["Saved Hackathons"])

@router.get("", response_model=List[HackathonResponse])
def get_my_saved_hackathons(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Returns all hackathons saved by the authenticated student."""
    user_id = payload.get("sub")
    saved_records = db.query(SavedHackathon).filter(
        SavedHackathon.user_id == user_id
    ).order_by(SavedHackathon.created_at.desc()).all()

    result = []
    for s in saved_records:
        h = db.query(Hackathon).filter(Hackathon.id == s.hackathon_id).first()
        if h:
            result.append(enrich_hackathon(h, db, user_id))
    return result

@router.post("/{hackathon_id}", status_code=status.HTTP_201_CREATED)
def save_hackathon(
    hackathon_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Saves a hackathon to student's bookmarks."""
    user_id = payload.get("sub")
    hackathon = db.query(Hackathon).filter(Hackathon.id == hackathon_id).first()
    if not hackathon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hackathon not found.")

    existing = db.query(SavedHackathon).filter(
        SavedHackathon.user_id == user_id,
        SavedHackathon.hackathon_id == hackathon_id
    ).first()
    if existing:
        return {"status": "success", "message": "Hackathon is already in your saved list."}

    new_saved = SavedHackathon(
        id=str(uuid.uuid4()),
        user_id=user_id,
        hackathon_id=hackathon_id,
        created_at=datetime.datetime.now(datetime.timezone.utc)
    )
    db.add(new_saved)
    db.commit()

    return {"status": "success", "message": f"Saved '{hackathon.title}' to your list."}

@router.delete("/{hackathon_id}")
def remove_saved_hackathon(
    hackathon_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Removes a hackathon from student's bookmarks."""
    user_id = payload.get("sub")
    saved_record = db.query(SavedHackathon).filter(
        SavedHackathon.user_id == user_id,
        SavedHackathon.hackathon_id == hackathon_id
    ).first()
    if not saved_record:
        return {"status": "success", "message": "Hackathon was not in your saved list."}

    db.delete(saved_record)
    db.commit()

    return {"status": "success", "message": "Removed from saved list."}
