from typing import List, Dict, Any, Optional
from backend.app.models.hackathon import Hackathon
from backend.app.models.user import User
from backend.app.services.skill_matcher import normalize_skill_set
from backend.app.services.status_engine import calculate_hackathon_status, HackathonStatus

def score_hackathon_for_student(
    hackathon: Hackathon,
    student: User
) -> Dict[str, Any]:
    """
    Transparent rule-based scoring engine:
    Weights:
    - Status: Open registration +40 points, Upcoming +20 points
    - Skill overlap: Up to +30 points based on Jaccard/intersection
    - Domain/Category match: +20 points if hackathon category matches student's preferred domains
    - Location affinity: +10 points if offline/hybrid in student's state or city
    Total max score = 100.
    """
    score = 0
    reasons = []

    # 1. Status Factor
    status, _ = calculate_hackathon_status(
        hackathon.registration_start,
        hackathon.registration_deadline,
        hackathon.event_start,
        hackathon.event_end
    )
    if status == HackathonStatus.REGISTRATION_OPEN:
        score += 40
        reasons.append("Registration is currently open (+40)")
    elif status == HackathonStatus.UPCOMING:
        score += 20
        reasons.append("Event is upcoming (+20)")
    elif status in [HackathonStatus.ENDED, HackathonStatus.REGISTRATION_CLOSED]:
        score -= 50 # Deprioritize ended/closed events

    # 2. Skill Alignment Factor
    hack_skills = normalize_skill_set(hackathon.required_skills or [])
    student_skills = normalize_skill_set(student.skills or [])
    if hack_skills and student_skills:
        overlap = hack_skills.intersection(student_skills)
        if overlap:
            overlap_ratio = len(overlap) / len(hack_skills)
            skill_pts = round(overlap_ratio * 30)
            score += skill_pts
            reasons.append(f"Matches skills: {', '.join(sorted(list(overlap)))} (+{skill_pts})")

    # 3. Preferred Domain / Category Factor
    pref_domains = [d.lower() for d in (student.preferred_domains or [])]
    if hackathon.category and any(d in hackathon.category.lower() for d in pref_domains):
        score += 20
        reasons.append(f"Matches preferred domain '{hackathon.category}' (+20)")

    # 4. Location Affinity (for Offline / Hybrid events)
    if hackathon.mode in ["Offline", "Hybrid"]:
        if student.state and hackathon.state and student.state.lower() == hackathon.state.lower():
            score += 10
            reasons.append(f"Located in your state ({hackathon.state}) (+10)")
        elif student.city and hackathon.city and student.city.lower() == hackathon.city.lower():
            score += 10
            reasons.append(f"Located in your city ({hackathon.city}) (+10)")
    elif hackathon.mode == "Online":
        score += 5
        reasons.append("Online mode accessible from anywhere (+5)")

    return {
        "score": max(0, min(100, score)),
        "reasons": reasons,
        "status": status
    }

def get_recommended_hackathons(
    hackathons: List[Hackathon],
    student: User,
    limit: int = 6
) -> List[Dict[str, Any]]:
    """Rank hackathons transparently for a specific student profile."""
    scored_items = []
    for h in hackathons:
        res = score_hackathon_for_student(h, student)
        scored_items.append({
            "hackathon": h,
            "score": res["score"],
            "reasons": res["reasons"],
            "status": res["status"]
        })

    # Sort descending by score
    scored_items.sort(key=lambda x: x["score"], reverse=True)
    return scored_items[:limit]
