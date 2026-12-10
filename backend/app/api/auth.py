from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional
from backend.app.core.database import get_db
from backend.app.core.security import get_current_user_payload
from backend.app.models.user import User
from backend.app.schemas.user import UserResponse, UserCreate

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.get("/me", response_model=Optional[UserResponse])
def get_current_student_profile(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """
    Returns the student profile for the authenticated session.
    If the user has authenticated with Supabase but has not yet created their profile,
    returns null so the frontend can prompt the student to complete their profile.
    """
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload.")
    
    user = db.query(User).filter(User.id == user_id).first()
    return user

@router.post("/verify")
def verify_session(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Verifies that the Supabase access token is active and returns basic identity metadata."""
    user_id = payload.get("sub")
    email = payload.get("email")
    user = db.query(User).filter(User.id == user_id).first()
    
    return {
        "authenticated": True,
        "user_id": user_id,
        "email": email,
        "has_profile": user is not None,
        "user": user
    }
