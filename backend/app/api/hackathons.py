import datetime
import uuid
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc, asc

from backend.app.core.database import get_db
from backend.app.core.security import get_current_user_payload, get_optional_user_payload
from backend.app.models.hackathon import Hackathon
from backend.app.models.team import Team
from backend.app.models.saved_hackathon import SavedHackathon
from backend.app.models.report import HackathonReport
from backend.app.schemas.hackathon import (
    HackathonResponse,
    HackathonListResponse,
    HackathonSubmission,
    HackathonReportCreate
)
from backend.app.services.status_engine import calculate_hackathon_status, HackathonStatus
from backend.app.services.datetime_utils import KOLKATA_TZ, to_utc_aware
from backend.app.services.link_validator import is_safe_external_url
from backend.app.services.skill_matcher import normalize_skill_set

router = APIRouter(prefix="/hackathons", tags=["Hackathons"])

@router.post("/sync", status_code=status.HTTP_200_OK)
def trigger_live_sync(db: Session = Depends(get_db)):
    """Triggers live synchronization of active hackathons from Unstop and Devfolio."""
    from backend.app.services.live_sync import sync_live_hackathons_into_db
    synced_count = sync_live_hackathons_into_db(db)
    return {"status": "success", "synced_count": synced_count}

def enrich_hackathon(hackathon: Hackathon, db: Session, current_user_id: Optional[str] = None) -> HackathonResponse:
    status_code, status_label = calculate_hackathon_status(
        hackathon.registration_start,
        hackathon.registration_deadline,
        hackathon.event_start,
        hackathon.event_end
    )
    
    # Count open teams looking for members
    open_teams = db.query(Team).filter(
        Team.hackathon_id == hackathon.id,
        Team.recruitment_status == "OPEN"
    ).count()

    is_saved = False
    if current_user_id:
        is_saved = db.query(SavedHackathon).filter(
            SavedHackathon.user_id == current_user_id,
            SavedHackathon.hackathon_id == hackathon.id
        ).first() is not None

    # Community Security & Safety Flagging
    report_count = db.query(HackathonReport).filter(HackathonReport.hackathon_id == hackathon.id).count()
    is_suspicious = report_count > 0
    is_quarantined = report_count >= 3

    return HackathonResponse(
        id=hackathon.id,
        title=hackathon.title,
        organizer=hackathon.organizer,
        description=hackathon.description,
        official_url=hackathon.official_url,
        source_name=hackathon.source_name,
        source_url=hackathon.source_url,
        source_label=hackathon.source_label,
        registration_start=hackathon.registration_start,
        registration_deadline=hackathon.registration_deadline,
        event_start=hackathon.event_start,
        event_end=hackathon.event_end,
        mode=hackathon.mode,
        state=hackathon.state,
        city=hackathon.city,
        category=hackathon.category,
        eligibility=hackathon.eligibility,
        min_team_size=hackathon.min_team_size,
        max_team_size=hackathon.max_team_size,
        prize_pool=hackathon.prize_pool,
        prize_currency=hackathon.prize_currency,
        prize_amount=hackathon.prize_amount or 0,
        required_skills=hackathon.required_skills or [],
        status=status_code,
        status_label=status_label,
        is_community_submitted=hackathon.is_community_submitted,
        is_owner=bool(
            current_user_id
            and hackathon.created_by_user_id
            and current_user_id == hackathon.created_by_user_id
        ),
        last_checked_at=hackathon.last_checked_at,
        created_at=hackathon.created_at,
        updated_at=hackathon.updated_at,
        open_teams_count=open_teams,
        is_saved=is_saved,
        report_count=report_count,
        is_suspicious=is_suspicious,
        is_quarantined=is_quarantined
    )

@router.get("", response_model=HackathonListResponse)
def list_hackathons(
    q: Optional[str] = Query(None, description="Search term for name, organizer, or description"),
    mode: Optional[str] = Query(None, description="Filter: Online, Offline, Hybrid"),
    category: Optional[str] = Query(None, description="Filter: Software, Hardware, Combined, AI/ML, Web3, Open Innovation"),
    status: Optional[str] = Query(None, description="Filter by status code e.g. 'REGISTRATION OPEN'"),
    state: Optional[str] = Query(None, description="Filter by state"),
    city: Optional[str] = Query(None, description="Filter by city"),
    skill: Optional[str] = Query(None, description="Filter by required skill"),
    source_label: Optional[str] = Query(None, description="Filter by source label"),
    sort_by: str = Query("deadline", description="Sorting: deadline, recent, event_date, prize"),
    order: str = Query("asc", description="Sort order: asc, desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(9, ge=1, le=50),
    auth_payload: Optional[Dict[str, Any]] = Depends(get_optional_user_payload),
    db: Session = Depends(get_db)
):
    current_user_id = auth_payload.get("sub") if auth_payload else None
    query = db.query(Hackathon)

    # Search filter
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Hackathon.title.ilike(term),
                Hackathon.organizer.ilike(term),
                Hackathon.description.ilike(term)
            )
        )

    # Attribute filters
    if mode and mode != "All":
        query = query.filter(Hackathon.mode == mode)
    if category and category != "All":
        query = query.filter(Hackathon.category == category)
    if state and state != "All":
        query = query.filter(Hackathon.state == state)
    if city and city != "All":
        query = query.filter(Hackathon.city == city)
    if source_label and source_label != "All":
        query = query.filter(Hackathon.source_label == source_label)

    # Sorting
    if sort_by == "deadline":
        now_utc = datetime.datetime.now(datetime.timezone.utc)
        if order == "desc":
            query = query.order_by(Hackathon.registration_deadline.desc().nullslast())
        else:
            # Active deadlines first in ascending order, past/expired deadlines at the end
            query = query.order_by(
                (Hackathon.registration_deadline < now_utc),
                Hackathon.registration_deadline.asc().nullslast()
            )
    elif sort_by == "event_date":
        if order == "desc":
            query = query.order_by(Hackathon.event_start.desc().nullslast())
        else:
            query = query.order_by(Hackathon.event_start.asc().nullslast())
    elif sort_by == "prize":
        if order == "desc":
            query = query.order_by(Hackathon.prize_amount.desc().nullslast())
        else:
            query = query.order_by(Hackathon.prize_amount.asc().nullslast())
    elif sort_by == "recent":
        query = query.order_by(Hackathon.created_at.desc())
    else:
        query = query.order_by(Hackathon.created_at.desc())

    all_matches = query.all()

    # In-memory post-filter for calculated fields (Status and Skill array match)
    filtered_items = []
    for h in all_matches:
        item = enrich_hackathon(h, db, current_user_id)
        
        # Check status filter if specified
        if status and status != "All":
            if item.status != status:
                continue

        # Check skill filter if specified
        if skill and skill.strip():
            norm_target = skill.strip().lower()
            norm_skills = [s.lower() for s in (h.required_skills or [])]
            if not any(norm_target in s for s in norm_skills):
                continue

        filtered_items.append(item)

    total = len(filtered_items)
    total_pages = max(1, (total + page_size - 1) // page_size)
    start_idx = (page - 1) * page_size
    paged_items = filtered_items[start_idx : start_idx + page_size]

    return HackathonListResponse(
        items=paged_items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

@router.get("/featured", response_model=List[HackathonResponse])
def get_featured_hackathons(
    limit: int = 6,
    auth_payload: Optional[Dict[str, Any]] = Depends(get_optional_user_payload),
    db: Session = Depends(get_db)
):
    """Returns top featured open/upcoming hackathons for landing page."""
    current_user_id = auth_payload.get("sub") if auth_payload else None
    all_hackathons = db.query(Hackathon).all()
    
    enriched = [enrich_hackathon(h, db, current_user_id) for h in all_hackathons]
    
    # Priority: REGISTRATION OPEN, then UPCOMING
    open_events = [e for e in enriched if e.status == HackathonStatus.REGISTRATION_OPEN]
    upcoming_events = [e for e in enriched if e.status == HackathonStatus.UPCOMING]
    other_events = [e for e in enriched if e.status not in [HackathonStatus.REGISTRATION_OPEN, HackathonStatus.UPCOMING]]

    result = (open_events + upcoming_events + other_events)[:limit]
    return result

@router.get("/closing-soon", response_model=List[HackathonResponse])
def get_closing_soon_hackathons(
    limit: int = 4,
    auth_payload: Optional[Dict[str, Any]] = Depends(get_optional_user_payload),
    db: Session = Depends(get_db)
):
    """Real query for hackathons whose registration deadline is in the near future."""
    current_user_id = auth_payload.get("sub") if auth_payload else None
    all_hackathons = db.query(Hackathon).filter(Hackathon.registration_deadline.isnot(None)).all()
    
    enriched = [enrich_hackathon(h, db, current_user_id) for h in all_hackathons]
    # Filter to only currently open ones, sorted by earliest deadline
    open_events = [e for e in enriched if e.status == HackathonStatus.REGISTRATION_OPEN and e.registration_deadline is not None]
    open_events.sort(key=lambda x: x.registration_deadline)
    
    return open_events[:limit]

@router.get("/{hackathon_id}", response_model=HackathonResponse)
def get_hackathon_detail(
    hackathon_id: str,
    auth_payload: Optional[Dict[str, Any]] = Depends(get_optional_user_payload),
    db: Session = Depends(get_db)
):
    hackathon = db.query(Hackathon).filter(Hackathon.id == hackathon_id).first()
    if not hackathon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hackathon not found.")
    
    current_user_id = auth_payload.get("sub") if auth_payload else None
    return enrich_hackathon(hackathon, db, current_user_id)

@router.post("", response_model=HackathonResponse, status_code=status.HTTP_201_CREATED)
def submit_community_hackathon(
    sub: HackathonSubmission,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """
    Allows authenticated students to submit a hackathon opportunity.
    Labels it 'Community Submitted'.
    Validates URL syntax, applies SSRF checks, validates date constraints, and checks duplicates.
    """
    user_id = payload.get("sub")

    # 1. SSRF Safety Verification
    is_safe, msg = is_safe_external_url(sub.official_url)
    if not is_safe:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Security rejection on registration link: {msg}"
        )

    registration_start = to_utc_aware(sub.registration_start, KOLKATA_TZ)
    registration_deadline = to_utc_aware(sub.registration_deadline, KOLKATA_TZ)
    event_start = to_utc_aware(sub.event_start, KOLKATA_TZ)
    event_end = to_utc_aware(sub.event_end, KOLKATA_TZ)

    # 2. Date Relationship Validation
    if registration_start and registration_deadline:
        if registration_start > registration_deadline:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Registration start date cannot be after the registration deadline."
            )

    if event_start and event_end:
        if event_start > event_end:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Event start date cannot be after the event end date."
            )

    # 3. Duplicate Detection Check
    # Check normalized official URL
    norm_url = sub.official_url.strip().rstrip("/").lower()
    existing_url = db.query(Hackathon).filter(Hackathon.official_url.ilike(norm_url + "%")).first()
    if existing_url:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A hackathon with this official registration URL is already listed ('{existing_url.title}')."
        )

    # Check exact title + organizer duplicate
    existing_title = db.query(Hackathon).filter(
        Hackathon.title.ilike(sub.title.strip()),
        Hackathon.organizer.ilike(sub.organizer.strip())
    ).first()
    if existing_title:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A hackathon with this title and organizer is already listed ('{existing_title.title}')."
        )

    # 4. Normalize Skills
    norm_skills = sorted(list(normalize_skill_set(sub.required_skills)))

    new_id = f"community-{uuid.uuid4().hex[:12]}"
    new_hackathon = Hackathon(
        id=new_id,
        title=sub.title.strip(),
        organizer=sub.organizer.strip(),
        description=sub.description.strip(),
        official_url=sub.official_url.strip(),
        source_name="Community Submitted",
        source_url=sub.source_url or sub.official_url.strip(),
        source_label="Community Submitted",
        registration_start=registration_start,
        registration_deadline=registration_deadline,
        event_start=event_start,
        event_end=event_end,
        mode=sub.mode,
        state=sub.state.strip() if sub.state else None,
        city=sub.city.strip() if sub.city else None,
        category=sub.category,
        eligibility=sub.eligibility.strip() if sub.eligibility else "College Students",
        min_team_size=sub.min_team_size,
        max_team_size=sub.max_team_size,
        prize_pool=sub.prize_pool.strip() if sub.prize_pool else None,
        prize_currency=sub.prize_currency or "INR",
        prize_amount=sub.prize_amount or 0,
        required_skills=norm_skills,
        last_checked_at=datetime.datetime.now(datetime.timezone.utc),
        is_community_submitted=True,
        created_by_user_id=user_id
    )

    db.add(new_hackathon)
    db.commit()
    db.refresh(new_hackathon)

    return enrich_hackathon(new_hackathon, db, user_id)

@router.delete("/{hackathon_id}", status_code=status.HTTP_200_OK)
def delete_community_hackathon(
    hackathon_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Deletes a community hackathon only when the authenticated user is its creator."""
    hackathon = db.query(Hackathon).filter(Hackathon.id == hackathon_id).first()
    if not hackathon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hackathon not found.")

    user_id = payload.get("sub")
    if not user_id or hackathon.created_by_user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the hackathon creator can delete this hackathon."
        )

    db.delete(hackathon)
    db.commit()

    return {"status": "success", "message": "Hackathon deleted successfully."}

@router.post("/{hackathon_id}/report", status_code=status.HTTP_201_CREATED)
def report_hackathon_issue(
    hackathon_id: str,
    report_in: HackathonReportCreate,
    payload: Optional[Dict[str, Any]] = Depends(get_optional_user_payload),
    db: Session = Depends(get_db)
):
    """Allows reporting broken links or inaccurate data for an event."""
    hackathon = db.query(Hackathon).filter(Hackathon.id == hackathon_id).first()
    if not hackathon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hackathon not found.")

    user_id = payload.get("sub") if payload else None

    report = HackathonReport(
        id=str(uuid.uuid4()),
        hackathon_id=hackathon_id,
        user_id=user_id,
        reason=report_in.reason.strip(),
        details=report_in.details.strip() if report_in.details else None
    )

    db.add(report)
    db.commit()

    return {"status": "success", "message": "Thank you for helping keep HackMate data accurate. Report recorded."}
