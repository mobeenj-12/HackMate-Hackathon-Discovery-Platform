import datetime
import uuid
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, desc

from backend.app.core.database import get_db
from backend.app.core.security import get_current_user_payload, get_optional_user_payload
from backend.app.models.team import Team, TeamMember
from backend.app.models.hackathon import Hackathon
from backend.app.models.user import User
from backend.app.models.join_request import JoinRequest
from backend.app.models.notification import Notification
from backend.app.schemas.team import (
    TeamCreate,
    TeamUpdate,
    TeamResponse,
    TeamListResponse,
    TeamMemberResponse,
    TeamLeadershipTransfer,
    JoinRequestCreate,
    JoinRequestReview,
    JoinRequestResponse
)
from backend.app.schemas.user import PublicUserResponse
from backend.app.services.skill_matcher import calculate_skill_match, normalize_skill_set, normalize_skill

router = APIRouter(prefix="/teams", tags=["Teams"])

def enrich_team(team: Team, db: Session, current_user: Optional[User] = None) -> TeamResponse:
    members = db.query(TeamMember).filter(TeamMember.team_id == team.id).all()
    current_size = len(members)
    open_positions = max(0, team.max_team_size - current_size)

    # Leader Public Info
    leader = db.query(User).filter(User.id == team.leader_id).first()
    leader_public = None
    if leader:
        leader_public = PublicUserResponse(
            id=leader.id,
            full_name=leader.full_name,
            college=leader.college,
            branch=leader.branch,
            academic_year=leader.academic_year,
            bio=leader.bio,
            avatar_url=leader.avatar_url,
            skills=leader.skills or [],
            preferred_domains=leader.preferred_domains or [],
            state=leader.state,
            city=leader.city,
            github_url=leader.github_url,
            linkedin_url=leader.linkedin_url,
            portfolio_url=leader.portfolio_url,
            email=leader.email if leader.is_email_public else None
        )

    # Enriched Members List
    member_responses = []
    user_membership_role = None
    for m in members:
        u = db.query(User).filter(User.id == m.user_id).first()
        u_public = None
        if u:
            u_public = PublicUserResponse(
                id=u.id,
                full_name=u.full_name,
                college=u.college,
                branch=u.branch,
                academic_year=u.academic_year,
                bio=u.bio,
                avatar_url=u.avatar_url,
                skills=u.skills or [],
                preferred_domains=u.preferred_domains or [],
                github_url=u.github_url,
                linkedin_url=u.linkedin_url,
                portfolio_url=u.portfolio_url,
                email=u.email if u.is_email_public else None
            )
        if current_user and m.user_id == current_user.id:
            user_membership_role = m.role

        member_responses.append(TeamMemberResponse(
            id=m.id,
            team_id=m.team_id,
            user_id=m.user_id,
            role=m.role,
            joined_at=m.joined_at,
            user=u_public
        ))

    # Skill Match calculation if authenticated student
    skill_match_info = None
    user_has_pending = False
    if current_user:
        skill_match_info = calculate_skill_match(team.required_skills or [], current_user.skills or [])
        pending_req = db.query(JoinRequest).filter(
            JoinRequest.team_id == team.id,
            JoinRequest.user_id == current_user.id,
            JoinRequest.status == "PENDING"
        ).first()
        user_has_pending = pending_req is not None

    hackathon = db.query(Hackathon).filter(Hackathon.id == team.hackathon_id).first()

    return TeamResponse(
        id=team.id,
        hackathon_id=team.hackathon_id,
        name=team.name,
        description=team.description,
        leader_id=team.leader_id,
        max_team_size=team.max_team_size,
        recruitment_status=team.recruitment_status,
        required_skills=team.required_skills or [],
        created_at=team.created_at,
        updated_at=team.updated_at,
        leader=leader_public,
        members=member_responses,
        current_size=current_size,
        open_positions=open_positions,
        hackathon_title=hackathon.title if hackathon else None,
        hackathon_mode=hackathon.mode if hackathon else None,
        hackathon_deadline=hackathon.registration_deadline if hackathon else None,
        skill_match=skill_match_info,
        user_membership_role=user_membership_role,
        user_has_pending_request=user_has_pending
    )

@router.get("", response_model=TeamListResponse)
def list_teams(
    hackathon_id: Optional[str] = Query(None, description="Filter teams by hackathon"),
    skill: Optional[str] = Query(None, description="Filter by required skill"),
    recruitment_status: Optional[str] = Query("OPEN", description="OPEN, FULL, CLOSED, ARCHIVED, or All"),
    sort_by: Optional[str] = Query("newest", description="newest, skill_match, capacity"),
    page: int = Query(1, ge=1),
    page_size: int = Query(9, ge=1, le=50),
    auth_payload: Optional[Dict[str, Any]] = Depends(get_optional_user_payload),
    db: Session = Depends(get_db)
):
    current_user = None
    if auth_payload and "sub" in auth_payload:
        current_user = db.query(User).filter(User.id == auth_payload["sub"]).first()

    query = db.query(Team)

    if hackathon_id and hackathon_id.strip():
        query = query.filter(Team.hackathon_id == hackathon_id.strip())

    if recruitment_status and recruitment_status != "All":
        query = query.filter(Team.recruitment_status == recruitment_status)

    query = query.order_by(Team.created_at.desc())
    teams = query.all()

    filtered_teams = []
    for t in teams:
        # Check skill filter if provided
        if skill and skill.strip():
            target_norm = normalize_skill(skill).lower()
            team_skills = [normalize_skill(s).lower() for s in (t.required_skills or [])]
            if not any(target_norm == s or target_norm in s for s in team_skills):
                continue
        filtered_teams.append(enrich_team(t, db, current_user))

    # Optional sorting
    if sort_by == "skill_match" and current_user:
        filtered_teams.sort(
            key=lambda item: (item.skill_match.match_percentage if item.skill_match and item.skill_match.match_percentage is not None else -1),
            reverse=True
        )

    total = len(filtered_teams)
    total_pages = max(1, (total + page_size - 1) // page_size)
    start_idx = (page - 1) * page_size
    paged = filtered_teams[start_idx : start_idx + page_size]

    return TeamListResponse(
        items=paged,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

@router.get("/my/all")
def get_my_teams_and_requests(
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Returns all teams where current user is a member/leader, plus sent/received join requests."""
    user_id = payload.get("sub")
    current_user = db.query(User).filter(User.id == user_id).first()

    # 1. Teams user is a member of (including led teams)
    memberships = db.query(TeamMember).filter(TeamMember.user_id == user_id).all()
    team_ids = [m.team_id for m in memberships]
    teams = db.query(Team).filter(Team.id.in_(team_ids)).all() if team_ids else []
    my_teams = [enrich_team(t, db, current_user) for t in teams]

    # 2. Sent Requests by current user
    sent_requests_raw = db.query(JoinRequest).filter(JoinRequest.user_id == user_id).order_by(JoinRequest.created_at.desc()).all()
    sent_requests = []
    for r in sent_requests_raw:
        t = db.query(Team).filter(Team.id == r.team_id).first()
        h = db.query(Hackathon).filter(Hackathon.id == t.hackathon_id).first() if t else None
        sent_requests.append({
            "id": r.id,
            "team_id": r.team_id,
            "team_name": t.name if t else "Unknown Team",
            "hackathon_title": h.title if h else "Unknown Event",
            "status": r.status,
            "message": r.message,
            "created_at": r.created_at
        })

    # 3. Received Requests for teams led by current user
    led_team_ids = [t.id for t in teams if t.leader_id == user_id]
    received_requests = []
    if led_team_ids:
        rec_reqs = db.query(JoinRequest).filter(
            JoinRequest.team_id.in_(led_team_ids),
            JoinRequest.status == "PENDING"
        ).order_by(JoinRequest.created_at.desc()).all()

        for r in rec_reqs:
            applicant = db.query(User).filter(User.id == r.user_id).first()
            team_obj = db.query(Team).filter(Team.id == r.team_id).first()
            applicant_public = None
            skill_match = None
            if applicant:
                applicant_public = PublicUserResponse(
                    id=applicant.id,
                    full_name=applicant.full_name,
                    college=applicant.college,
                    branch=applicant.branch,
                    academic_year=applicant.academic_year,
                    bio=applicant.bio,
                    avatar_url=applicant.avatar_url,
                    skills=applicant.skills or [],
                    preferred_domains=applicant.preferred_domains or [],
                    github_url=applicant.github_url,
                    linkedin_url=applicant.linkedin_url,
                    portfolio_url=applicant.portfolio_url
                )
                if team_obj:
                    skill_match = calculate_skill_match(team_obj.required_skills or [], applicant.skills or [])

            received_requests.append({
                "id": r.id,
                "team_id": r.team_id,
                "team_name": team_obj.name if team_obj else "Unknown Team",
                "user_id": r.user_id,
                "message": r.message,
                "status": r.status,
                "created_at": r.created_at,
                "applicant": applicant_public,
                "skill_match": skill_match
            })

    return {
        "teams": my_teams,
        "sent_requests": sent_requests,
        "received_requests": received_requests
    }

@router.get("/{team_id}", response_model=TeamResponse)
def get_team_detail(
    team_id: str,
    auth_payload: Optional[Dict[str, Any]] = Depends(get_optional_user_payload),
    db: Session = Depends(get_db)
):
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found.")

    current_user = None
    if auth_payload and "sub" in auth_payload:
        current_user = db.query(User).filter(User.id == auth_payload["sub"]).first()

    return enrich_team(team, db, current_user)

@router.post("", response_model=TeamResponse, status_code=status.HTTP_201_CREATED)
def create_team(
    team_in: TeamCreate,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """
    Authenticated student creates a team for a hackathon.
    The creator automatically becomes the team leader and first member.
    """
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please complete your student profile before creating a team."
        )

    hackathon = db.query(Hackathon).filter(Hackathon.id == team_in.hackathon_id).first()
    if not hackathon:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Hackathon not found.")

    # Validate team size against hackathon rules if specified
    if team_in.max_team_size > hackathon.max_team_size:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This hackathon allows a maximum team size of {hackathon.max_team_size} members according to official rules."
        )

    # Check if user already leads a team for this hackathon
    existing_leader_team = db.query(Team).join(TeamMember).filter(
        Team.hackathon_id == hackathon.id,
        TeamMember.user_id == user_id,
        TeamMember.role == "leader"
    ).first()
    if existing_leader_team:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"You are already leading team '{existing_leader_team.name}' for this hackathon."
        )

    team_id = f"team-{uuid.uuid4().hex[:12]}"
    norm_skills = sorted(list(normalize_skill_set(team_in.required_skills)))

    new_team = Team(
        id=team_id,
        hackathon_id=team_in.hackathon_id,
        name=team_in.name.strip(),
        description=team_in.description.strip() if team_in.description else None,
        leader_id=user_id,
        max_team_size=team_in.max_team_size,
        recruitment_status="OPEN",
        required_skills=norm_skills
    )

    db.add(new_team)
    db.flush()

    # Create Leader Membership
    leader_membership = TeamMember(
        id=str(uuid.uuid4()),
        team_id=new_team.id,
        user_id=user_id,
        role="leader"
    )
    db.add(leader_membership)
    db.commit()
    db.refresh(new_team)

    return enrich_team(new_team, db, user)

@router.patch("/{team_id}", response_model=TeamResponse)
def update_team_details(
    team_id: str,
    team_update: TeamUpdate,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Leader-only: updates team details."""
    user_id = payload.get("sub")
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found.")

    if team.leader_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the team leader can modify team settings.")

    current_members_count = db.query(TeamMember).filter(TeamMember.team_id == team.id).count()

    if team_update.max_team_size is not None:
        if team_update.max_team_size < current_members_count:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot reduce capacity to {team_update.max_team_size} because team currently has {current_members_count} members."
            )
        team.max_team_size = team_update.max_team_size

    if team_update.name is not None:
        team.name = team_update.name.strip()
    if team_update.description is not None:
        team.description = team_update.description.strip()
    if team_update.required_skills is not None:
        team.required_skills = sorted(list(normalize_skill_set(team_update.required_skills)))
    if team_update.recruitment_status is not None:
        if team_update.recruitment_status in ["OPEN", "FULL", "CLOSED", "ARCHIVED"]:
            team.recruitment_status = team_update.recruitment_status

    db.commit()
    db.refresh(team)

    current_user = db.query(User).filter(User.id == user_id).first()
    return enrich_team(team, db, current_user)

@router.post("/{team_id}/close", response_model=TeamResponse)
def close_recruitment(
    team_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    user_id = payload.get("sub")
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found.")
    if team.leader_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the team leader can close recruitment.")

    team.recruitment_status = "CLOSED"
    db.commit()
    db.refresh(team)
    current_user = db.query(User).filter(User.id == user_id).first()
    return enrich_team(team, db, current_user)

@router.post("/{team_id}/open", response_model=TeamResponse)
def open_recruitment(
    team_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    user_id = payload.get("sub")
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found.")
    if team.leader_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the team leader can open recruitment.")

    members_count = db.query(TeamMember).filter(TeamMember.team_id == team.id).count()
    if members_count >= team.max_team_size:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot open recruitment: team is already full.")

    team.recruitment_status = "OPEN"
    db.commit()
    db.refresh(team)
    current_user = db.query(User).filter(User.id == user_id).first()
    return enrich_team(team, db, current_user)

@router.post("/{team_id}/transfer-leadership", response_model=TeamResponse)
def transfer_team_leadership(
    team_id: str,
    transfer: TeamLeadershipTransfer,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Leader-only: Explicitly and safely transfers leadership to another existing member."""
    user_id = payload.get("sub")
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found.")
    if team.leader_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only the current team leader can transfer leadership.")

    if transfer.new_leader_id == user_id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You are already the leader.")

    # Verify recipient is a current member
    new_leader_member = db.query(TeamMember).filter(
        TeamMember.team_id == team.id,
        TeamMember.user_id == transfer.new_leader_id
    ).first()
    if not new_leader_member:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="New leader must be an existing member of the team.")

    # Update leader roles
    old_leader_member = db.query(TeamMember).filter(
        TeamMember.team_id == team.id,
        TeamMember.user_id == user_id
    ).first()
    if old_leader_member:
        old_leader_member.role = "member"

    new_leader_member.role = "leader"
    team.leader_id = transfer.new_leader_id

    # Create notification for new leader
    notif = Notification(
        id=str(uuid.uuid4()),
        user_id=transfer.new_leader_id,
        type="system",
        title="Team Leadership Transferred",
        message=f"You are now the leader of team '{team.name}'.",
        link=f"/teams/{team.id}"
    )
    db.add(notif)

    db.commit()
    db.refresh(team)
    current_user = db.query(User).filter(User.id == user_id).first()
    return enrich_team(team, db, current_user)

@router.post("/{team_id}/leave")
def leave_team(
    team_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Member leaves the team. Leader cannot leave without first transferring leadership."""
    user_id = payload.get("sub")
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found.")

    if team.leader_id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="As team leader, you cannot leave the team without transferring leadership first or deleting the team."
        )

    membership = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == user_id
    ).first()
    if not membership:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="You are not a member of this team.")

    db.delete(membership)

    # If recruitment was FULL, set it back to OPEN
    if team.recruitment_status == "FULL":
        team.recruitment_status = "OPEN"

    # Notify leader
    leaver = db.query(User).filter(User.id == user_id).first()
    leaver_name = leaver.full_name if leaver else "A member"
    notif = Notification(
        id=str(uuid.uuid4()),
        user_id=team.leader_id,
        type="system",
        title="Member Left Team",
        message=f"{leaver_name} has left team '{team.name}'. A slot is now open.",
        link=f"/teams/{team.id}"
    )
    db.add(notif)

    db.commit()
    return {"status": "success", "message": f"Successfully left team '{team.name}'."}

# ==========================================
# JOIN REQUEST WORKFLOW (Section 15)
# ==========================================

@router.post("/{team_id}/join-requests", status_code=status.HTTP_201_CREATED)
def request_to_join_team(
    team_id: str,
    req_in: JoinRequestCreate,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Student submits a request to join an open team."""
    user_id = payload.get("sub")
    applicant = db.query(User).filter(User.id == user_id).first()
    if not applicant:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please complete your student profile before requesting to join teams."
        )

    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Team not found.")

    # 1. Team recruitment check
    if team.recruitment_status != "OPEN":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This team is currently {team.recruitment_status.lower()} and not accepting new members."
        )

    # 2. Check current capacity
    members_count = db.query(TeamMember).filter(TeamMember.team_id == team.id).count()
    if members_count >= team.max_team_size:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This team has already reached its maximum capacity."
        )

    # 3. Check if applicant is already a member
    already_member = db.query(TeamMember).filter(
        TeamMember.team_id == team.id,
        TeamMember.user_id == user_id
    ).first()
    if already_member:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You are already a member of this team.")

    # 4. Check for active pending request
    existing_request = db.query(JoinRequest).filter(
        JoinRequest.team_id == team.id,
        JoinRequest.user_id == user_id,
        JoinRequest.status == "PENDING"
    ).first()
    if existing_request:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have an active pending join request for this team."
        )

    # 5. Create request
    join_req = JoinRequest(
        id=f"req-{uuid.uuid4().hex[:12]}",
        team_id=team.id,
        user_id=user_id,
        message=req_in.message.strip() if req_in.message else None,
        status="PENDING"
    )
    db.add(join_req)

    # 6. Notify Team Leader
    leader_notif = Notification(
        id=str(uuid.uuid4()),
        user_id=team.leader_id,
        type="join_request_received",
        title=f"New Join Request for {team.name}",
        message=f"{applicant.full_name} has requested to join your team '{team.name}'.",
        link=f"/my-teams"
    )
    db.add(leader_notif)

    db.commit()
    db.refresh(join_req)

    return {
        "status": "success",
        "message": f"Join request sent to the leader of '{team.name}'.",
        "request_id": join_req.id
    }

@router.patch("/join-requests/{request_id}")
def review_join_request(
    request_id: str,
    review: JoinRequestReview,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """
    Team Leader reviews an applicant's join request (ACCEPTED or REJECTED).
    Concurrency safe: uses DB transaction and enforces max capacity constraint.
    """
    user_id = payload.get("sub")
    
    # Run in transaction
    join_req = db.query(JoinRequest).filter(JoinRequest.id == request_id).first()
    if not join_req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Join request not found.")

    if join_req.status != "PENDING":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"This request has already been {join_req.status.lower()}."
        )

    team = db.query(Team).filter(Team.id == join_req.team_id).first()
    if not team:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Associated team no longer exists.")

    # Leader Permission Check
    if team.leader_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the team leader has permission to manage join requests."
        )

    # Prevent applicant from accepting their own request if edge case
    if join_req.user_id == user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An applicant cannot review their own join request."
        )

    decision = review.status.upper()

    if decision == "REJECTED":
        join_req.status = "REJECTED"
        # Notify applicant
        notif = Notification(
            id=str(uuid.uuid4()),
            user_id=join_req.user_id,
            type="join_request_rejected",
            title="Join Request Update",
            message=f"Your request to join team '{team.name}' was not accepted by the team leader.",
            link=f"/teams/{team.id}"
        )
        db.add(notif)
        db.commit()
        return {"status": "success", "message": "Join request rejected."}

    elif decision == "ACCEPTED":
        # Concurrency check: verify team capacity
        current_members_count = db.query(TeamMember).filter(TeamMember.team_id == team.id).count()
        if current_members_count >= team.max_team_size:
            # Capacity exceeded
            team.recruitment_status = "FULL"
            db.commit()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Cannot accept request: team has already reached its maximum capacity of {team.max_team_size} members."
            )

        # Check if user already joined somehow
        existing_member = db.query(TeamMember).filter(
            TeamMember.team_id == team.id,
            TeamMember.user_id == join_req.user_id
        ).first()
        if existing_member:
            join_req.status = "ACCEPTED"
            db.commit()
            return {"status": "success", "message": "Applicant is already a member."}

        # Add member safely
        new_membership = TeamMember(
            id=str(uuid.uuid4()),
            team_id=team.id,
            user_id=join_req.user_id,
            role="member"
        )
        db.add(new_membership)
        join_req.status = "ACCEPTED"

        # Check if team is now full
        if (current_members_count + 1) >= team.max_team_size:
            team.recruitment_status = "FULL"
            # Optional notification that team is now full
            leader_full_notif = Notification(
                id=str(uuid.uuid4()),
                user_id=team.leader_id,
                type="team_full",
                title="Team is Now Full!",
                message=f"Team '{team.name}' has reached its maximum capacity of {team.max_team_size} members.",
                link=f"/teams/{team.id}"
            )
            db.add(leader_full_notif)

        # Notify Applicant
        applicant_notif = Notification(
            id=str(uuid.uuid4()),
            user_id=join_req.user_id,
            type="join_request_accepted",
            title="Join Request Accepted! 🎉",
            message=f"Congratulations! You are now a member of team '{team.name}'.",
            link=f"/teams/{team.id}"
        )
        db.add(applicant_notif)

        db.commit()
        return {"status": "success", "message": f"Applicant accepted into team '{team.name}'."}

    raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid review status.")

@router.delete("/join-requests/{request_id}")
def cancel_join_request(
    request_id: str,
    payload: Dict[str, Any] = Depends(get_current_user_payload),
    db: Session = Depends(get_db)
):
    """Applicant cancels their pending join request."""
    user_id = payload.get("sub")
    join_req = db.query(JoinRequest).filter(JoinRequest.id == request_id).first()
    if not join_req:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Join request not found.")

    if join_req.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot cancel another student's request.")

    if join_req.status != "PENDING":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only pending requests can be cancelled.")

    join_req.status = "CANCELLED"
    db.commit()
    return {"status": "success", "message": "Join request cancelled."}
