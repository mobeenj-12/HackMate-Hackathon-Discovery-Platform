import asyncio
import pytest
import uuid
from unittest.mock import patch
from fastapi.testclient import TestClient
import backend.app.main as main
from backend.app.main import app
from backend.app.core.database import SessionLocal, Base, engine
from backend.app.services.seed_data import seed_database_if_empty

client = TestClient(app)

def test_periodic_live_sync_runs_every_15_minutes():
    intervals = []
    scheduled_functions = []

    class StopPeriodicSync(Exception):
        pass

    async def fake_sleep(delay):
        intervals.append(delay)
        if len(intervals) == 2:
            raise StopPeriodicSync

    async def fake_to_thread(function):
        scheduled_functions.append(function)
        return 0

    with patch.object(main.asyncio, "sleep", fake_sleep), \
         patch.object(main.asyncio, "to_thread", fake_to_thread), \
         patch.object(main, "_sync_live_hackathons") as sync:
        with pytest.raises(StopPeriodicSync):
            asyncio.run(main._run_periodic_live_sync())

    assert intervals == [15 * 60, 15 * 60]
    assert scheduled_functions == [sync]

@pytest.fixture(scope="session", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    seed_database_if_empty(db)
    db.close()

def test_health_check():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["service"] == "HackMate"

def test_hackathon_listing_and_filtering():
    response = client.get("/api/v1/hackathons")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert data["total"] > 0
    assert len(data["items"]) > 0

    # Filter by mode Online
    response_online = client.get("/api/v1/hackathons?mode=Online")
    assert response_online.status_code == 200
    online_data = response_online.json()
    for item in online_data["items"]:
        assert item["mode"] == "Online"

def test_hackathon_detail():
    response = client.get("/api/v1/hackathons/sih-2026-national")
    assert response.status_code == 200
    data = response.json()
    assert data["id"] == "sih-2026-national"
    assert data["organizer"] == "Ministry of Education Innovation Cell & AICTE"
    assert data["official_url"] == "https://sih.gov.in"
    assert data["source_label"] == "Source Listed"
    assert "status" in data
    assert data["registration_deadline"].endswith(("Z", "+00:00"))

def test_team_discovery():
    response = client.get("/api/v1/teams?recruitment_status=OPEN")
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) > 0
    for team in data["items"]:
        assert team["recruitment_status"] == "OPEN"
        assert team["open_positions"] > 0

def test_unauthenticated_protected_route():
    # Attempting to save hackathon without token
    response = client.post("/api/v1/saved/sih-2026-national")
    assert response.status_code == 401

def test_authenticated_saved_hackathon_flow():
    # Using dev demo token for Aarav Sharma
    headers = {"Authorization": "Bearer dev_user_aarav_sharma:aarav@college.edu:Aarav Sharma"}
    
    # Save SIH
    res = client.post("/api/v1/saved/sih-2026-national", headers=headers)
    assert res.status_code == 201

    # Verify in saved list
    res_list = client.get("/api/v1/saved", headers=headers)
    assert res_list.status_code == 200
    saved_items = res_list.json()
    saved_ids = [s["id"] for s in saved_items]
    assert "sih-2026-national" in saved_ids

    # Remove
    del_res = client.delete("/api/v1/saved/sih-2026-national", headers=headers)
    assert del_res.status_code == 200

def test_hackathon_owner_delete_authorization():
    owner_headers = {
        "Authorization": "Bearer dev_user_aarav_sharma:aarav@college.edu:Aarav Sharma"
    }
    other_headers = {
        "Authorization": "Bearer dev_user_priya_patel:priya@college.edu:Priya Patel"
    }
    unique = uuid.uuid4().hex[:10]
    payload = {
        "title": f"Owner Delete Test {unique}",
        "organizer": "HackMate Test Organizer",
        "official_url": f"https://example.com/hackathon-{unique}",
        "description": "A test hackathon used to verify owner-only deletion.",
        "mode": "Online",
        "category": "Software",
        "eligibility": "Open to All College Students",
        "min_team_size": 1,
        "max_team_size": 4,
        "required_skills": ["Python"],
    }

    with patch("backend.app.api.hackathons.is_safe_external_url", return_value=(True, "URL is safe")):
        create_res = client.post("/api/v1/hackathons", headers=owner_headers, json=payload)

    assert create_res.status_code == 201
    hackathon_id = create_res.json()["id"]

    owner_detail = client.get(
        f"/api/v1/hackathons/{hackathon_id}",
        headers=owner_headers
    )
    other_detail = client.get(
        f"/api/v1/hackathons/{hackathon_id}",
        headers=other_headers
    )
    assert owner_detail.status_code == 200
    assert owner_detail.json()["is_owner"] is True
    assert other_detail.status_code == 200
    assert other_detail.json()["is_owner"] is False

    unauthenticated = client.delete(f"/api/v1/hackathons/{hackathon_id}")
    assert unauthenticated.status_code == 401

    forbidden = client.delete(
        f"/api/v1/hackathons/{hackathon_id}",
        headers=other_headers
    )
    assert forbidden.status_code == 403

    missing = client.delete(
        "/api/v1/hackathons/non-existent-hackathon",
        headers=owner_headers
    )
    assert missing.status_code == 404

    deleted = client.delete(
        f"/api/v1/hackathons/{hackathon_id}",
        headers=owner_headers
    )
    assert deleted.status_code == 200
    assert deleted.json()["status"] == "success"

    detail_after_delete = client.get(f"/api/v1/hackathons/{hackathon_id}")
    assert detail_after_delete.status_code == 404

    listing = client.get("/api/v1/hackathons?page_size=50")
    assert listing.status_code == 200
    assert hackathon_id not in [item["id"] for item in listing.json()["items"]]
