from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, Any
from backend.app.core.database import get_db
from backend.app.core.security import get_current_user_payload
from backend.app.models.user import User
from backend.app.schemas.user import UserCreate, UserUpdate, UserResponse, PublicUserResponse
from backend.app.services.skill_matcher import normalize_skill_set

router = APIRouter(prefix="/users", tags=["Students"])

@router.post("", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def create_student_profile(
    user_in: UserCreate,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """
    Creates a new student profile after Supabase authentication.
    Verifies that the provided ID matches the authenticated session token.
    """
    token_sub = payload.get("sub")
    if user_in.id != token_sub:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot create a profile for a different user ID."
        )

    # Check for existing profile
    existing = db.query(User).filter(User.id == token_sub).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Student profile already exists. Use PUT /users/me to update."
        )

    # Normalize skills
    normalized_skills = sorted(list(normalize_skill_set(user_in.skills)))

    new_user = User(
        id=token_sub,
        email=user_in.email,
        full_name=user_in.full_name.strip(),
        college=user_in.college.strip(),
        branch=user_in.branch.strip(),
        academic_year=user_in.academic_year.strip(),
        bio=user_in.bio.strip() if user_in.bio else None,
        avatar_url=user_in.avatar_url,
        skills=normalized_skills,
        preferred_domains=user_in.preferred_domains,
        state=user_in.state.strip() if user_in.state else None,
        city=user_in.city.strip() if user_in.city else None,
        github_url=user_in.github_url,
        linkedin_url=user_in.linkedin_url,
        portfolio_url=user_in.portfolio_url,
        is_email_public=user_in.is_email_public
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@router.put("/me", response_model=UserResponse)
def update_student_profile(
    user_update: UserUpdate,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """
    Updates the authenticated student's profile.
    Prevents unauthorized editing: strictly acts on session user ID.
    """
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student profile not found.")

    update_data = user_update.model_dump(exclude_unset=True)

    if "skills" in update_data and update_data["skills"] is not None:
        update_data["skills"] = sorted(list(normalize_skill_set(update_data["skills"])))

    for field, value in update_data.items():
        if isinstance(value, str):
            value = value.strip()
        setattr(user, field, value)

    db.commit()
    db.refresh(user)
    return user

@router.get("/{user_id}", response_model=PublicUserResponse)
def get_public_student_profile(
    user_id: str,
    db: Session = Depends(get_db)
):
    """
    Returns the public view of a student's profile.
    Sanitizes private information: email is hidden unless the student has explicitly enabled is_email_public.
    """
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")

    public_email = user.email if user.is_email_public else None

    return PublicUserResponse(
        id=user.id,
        full_name=user.full_name,
        college=user.college,
        branch=user.branch,
        academic_year=user.academic_year,
        bio=user.bio,
        avatar_url=user.avatar_url,
        skills=user.skills or [],
        preferred_domains=user.preferred_domains or [],
        state=user.state,
        city=user.city,
        github_url=user.github_url,
        linkedin_url=user.linkedin_url,
        portfolio_url=user.portfolio_url,
        email=public_email
    )
