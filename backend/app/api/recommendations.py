from typing import List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from backend.app.core.database import get_db
from backend.app.core.security import get_current_user_payload
from backend.app.models.user import User
from backend.app.models.hackathon import Hackathon
from backend.app.services.recommendation_engine import get_recommended_hackathons
from backend.app.api.hackathons import enrich_hackathon

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])

@router.get("")
def get_user_recommendations(
    limit: int = 6,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """
    Transparent rule-based recommendation feed.
    Scores events based on student's skills, preferred domains, mode preference, and registration availability.
    """
    user_id = payload.get("sub")
    student = db.query(User).filter(User.id == user_id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complete your student profile to view tailored recommendations."
        )

    all_hackathons = db.query(Hackathon).all()
    recommendations_raw = get_recommended_hackathons(all_hackathons, student, limit=limit)

    results = []
    for item in recommendations_raw:
        h = item["hackathon"]
        enriched = enrich_hackathon(h, db, user_id)
        results.append({
            "hackathon": enriched,
            "match_score": item["score"],
            "reasons": item["reasons"],
            "status": item["status"]
        })

    return {
        "title": "Recommended for You",
        "description": "Rule-based recommendations ranked transparently using your skills, domains, and event status.",
        "items": results
    }
