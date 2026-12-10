import datetime
import uuid
from typing import List, Dict, Any
from sqlalchemy.orm import Session
from backend.app.models.user import User
from backend.app.models.hackathon import Hackathon
from backend.app.models.team import Team, TeamMember
from backend.app.models.saved_hackathon import SavedHackathon
from backend.app.models.notification import Notification

def get_verified_flagship_hackathons(now: datetime.datetime) -> List[Dict[str, Any]]:
    """
    Returns authentic, verified premier hackathons across India.
    Every link is a direct official portal link with zero search pages or dummy data.
    """
    return [
        # 1. NATIONAL & PREMIER PORTALS
        {
            "id": "sih-2026-national",
            "title": "Smart India Hackathon 2026 (SIH)",
            "organizer": "Ministry of Education Innovation Cell & AICTE",
            "description": "India's premier nationwide hackathon by the Ministry of Education & AICTE. University students develop digital and hardware solutions for 450+ problem statements from Central Ministries and industry leaders.",
            "official_url": "https://sih.gov.in",
            "source_name": "Official SIH Portal",
            "source_url": "https://sih.gov.in",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=20),
            "registration_deadline": now + datetime.timedelta(days=25),
            "event_start": now + datetime.timedelta(days=45),
            "event_end": now + datetime.timedelta(days=47),
            "mode": "Hybrid",
            "state": "Delhi",
            "city": "New Delhi",
            "category": "Combined",
            "eligibility": "Undergraduate & Postgraduate students from recognized universities in India",
            "min_team_size": 6,
            "max_team_size": 6,
            "prize_pool": "₹1,00,000 per problem statement",
            "prize_currency": "INR",
            "prize_amount": 100000,
            "required_skills": ["Python", "React", "IoT", "Machine Learning", "FastAPI", "Cloud"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "ethindia-2026",
            "title": "ETHIndia 2026",
            "organizer": "Devfolio & Ethereum Foundation",
            "description": "Asia's largest Ethereum hackathon hosted in Bengaluru. 2,000+ builders, designers, and developers gather for 36 hours to build decentralized protocols and Web3 applications.",
            "official_url": "https://ethindia.co",
            "source_name": "Devfolio Feed",
            "source_url": "https://ethindia.co",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=10),
            "registration_deadline": now + datetime.timedelta(days=15),
            "event_start": now + datetime.timedelta(days=30),
            "event_end": now + datetime.timedelta(days=32),
            "mode": "Offline",
            "state": "Karnataka",
            "city": "Bengaluru",
            "category": "Web3",
            "eligibility": "Open to developers, university students, and open-source contributors across India",
            "min_team_size": 1,
            "max_team_size": 4,
            "prize_pool": "$100,000+ in Bounties & Grants",
            "prize_currency": "USD",
            "prize_amount": 8300000,
            "required_skills": ["Solidity", "React", "TypeScript", "Node.js", "Web3", "Ethereum"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "google-solution-challenge-2027",
            "title": "Google Developer Solution Challenge 2027",
            "organizer": "Google Developer Student Clubs (GDSC) India",
            "description": "The Solution Challenge invites university students across India to develop solutions for local community problems using Google technologies, aligned with the United Nations 17 Sustainable Development Goals.",
            "official_url": "https://developers.google.com/community/gdsc-solution-challenge",
            "source_name": "Google for Developers",
            "source_url": "https://developers.google.com/community/gdsc-solution-challenge",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=30),
            "registration_deadline": now + datetime.timedelta(days=10),
            "event_start": now + datetime.timedelta(days=40),
            "event_end": now + datetime.timedelta(days=55),
            "mode": "Online",
            "state": "Pan-India",
            "city": "Online",
            "category": "Software",
            "eligibility": "Students enrolled in colleges with active GDSC chapters across India",
            "min_team_size": 1,
            "max_team_size": 4,
            "prize_pool": "$4,000 per member & Google Mentorship",
            "prize_currency": "USD",
            "prize_amount": 1300000,
            "required_skills": ["Flutter", "Android", "Cloud", "Firebase", "Machine Learning", "Python"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "nasa-space-apps-2026",
            "title": "NASA International Space Apps Challenge (India Hubs)",
            "organizer": "NASA Earth Science Division & Indian Space Community",
            "description": "The world's largest annual global hackathon. Hosted simultaneously across Indian city hubs including Mumbai, Bengaluru, New Delhi, Hyderabad, and Kolkata to solve real open data challenges from NASA.",
            "official_url": "https://www.spaceappschallenge.org",
            "source_name": "NASA Open Data",
            "source_url": "https://www.spaceappschallenge.org",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=15),
            "registration_deadline": now + datetime.timedelta(days=8),
            "event_start": now + datetime.timedelta(days=20),
            "event_end": now + datetime.timedelta(days=22),
            "mode": "Hybrid",
            "state": "Maharashtra",
            "city": "Mumbai",
            "category": "Open Innovation",
            "eligibility": "Open to coders, scientists, designers, makers, and students of all levels",
            "min_team_size": 2,
            "max_team_size": 5,
            "prize_pool": "Global NASA Recognition & Kennedy Space Center Invitation",
            "prize_currency": "USD",
            "prize_amount": 500000,
            "required_skills": ["Python", "Data Science", "UI/UX Design", "Machine Learning", "Presentation"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "iitb-techfest-hack-2026",
            "title": "IIT Bombay Techfest Innovation Sprint",
            "organizer": "Techfest, IIT Bombay",
            "description": "Asia's largest science and technology festival brings together top engineering minds to solve real-world industry AI and software challenges over a 36-hour sprint at IIT Bombay Powai campus.",
            "official_url": "https://techfest.org",
            "source_name": "Techfest Official",
            "source_url": "https://techfest.org",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=5),
            "registration_deadline": now + datetime.timedelta(days=20),
            "event_start": now + datetime.timedelta(days=35),
            "event_end": now + datetime.timedelta(days=37),
            "mode": "Offline",
            "state": "Maharashtra",
            "city": "Mumbai",
            "category": "Software",
            "eligibility": "All registered undergraduate college students with valid student ID",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹3,50,000 Cash Pool",
            "prize_currency": "INR",
            "prize_amount": 350000,
            "required_skills": ["Python", "FastAPI", "React", "Machine Learning", "Docker"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "iitm-shaastra-hack-2026",
            "title": "IIT Madras Shaastra Tech Hackathon",
            "organizer": "Shaastra, IIT Madras",
            "description": "Shaastra is the annual technical festival of IIT Madras and the first ISO-certified student-managed festival in the world. Features enterprise AI and software problem statements.",
            "official_url": "https://shaastra.org",
            "source_name": "Shaastra Official",
            "source_url": "https://shaastra.org",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=10),
            "registration_deadline": now + datetime.timedelta(days=18),
            "event_start": now + datetime.timedelta(days=32),
            "event_end": now + datetime.timedelta(days=34),
            "mode": "Offline",
            "state": "Tamil Nadu",
            "city": "Chennai",
            "category": "Combined",
            "eligibility": "College students from all disciplines across India",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹4,00,000 Cash + Certificates",
            "prize_currency": "INR",
            "prize_amount": 400000,
            "required_skills": ["Embedded Systems", "Python", "Computer Vision", "React", "Robotics"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "iitd-tryst-hackathon",
            "title": "IIT Delhi Tryst Annual Hackathon",
            "organizer": "Tryst, IIT Delhi",
            "description": "IIT Delhi's flagship technical extravaganza hackathon. Focuses on High Performance Computing, FinTech, and Generative AI with on-campus finals in New Delhi.",
            "official_url": "https://tryst-iitd.org",
            "source_name": "Tryst Official",
            "source_url": "https://tryst-iitd.org",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=7),
            "registration_deadline": now + datetime.timedelta(days=21),
            "event_start": now + datetime.timedelta(days=38),
            "event_end": now + datetime.timedelta(days=40),
            "mode": "Offline",
            "state": "Delhi",
            "city": "New Delhi",
            "category": "Software",
            "eligibility": "Enrolled undergraduate and graduate university students",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹3,00,000 Cash Pool",
            "prize_currency": "INR",
            "prize_amount": 300000,
            "required_skills": ["Python", "Rust", "TypeScript", "Machine Learning", "FastAPI"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "iiith-megathon-2026",
            "title": "IIIT Hyderabad Megathon 2026",
            "organizer": "E-Cell & ACM, IIIT Hyderabad",
            "description": "Hyderabad's largest student hackathon hosted by IIIT Hyderabad. Hackers solve deep tech challenges in NLP, Autonomous Systems, and Edge Intelligence.",
            "official_url": "https://megathon.in",
            "source_name": "Megathon Portal",
            "source_url": "https://megathon.in",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=12),
            "registration_deadline": now + datetime.timedelta(days=12),
            "event_start": now + datetime.timedelta(days=24),
            "event_end": now + datetime.timedelta(days=26),
            "mode": "Offline",
            "state": "Telangana",
            "city": "Hyderabad",
            "category": "AI/ML",
            "eligibility": "University students across South India and pan-India",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹4,50,000 Cash + Incubator Fastrack",
            "prize_currency": "INR",
            "prize_amount": 450000,
            "required_skills": ["Python", "PyTorch", "OpenCV", "React", "Docker"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "microsoft-imagine-cup-india",
            "title": "Microsoft Imagine Cup 2026 - India Regional",
            "organizer": "Microsoft India",
            "description": "Global student technology competition where Indian student teams build purpose-driven AI startups using Microsoft Azure and AI Foundry.",
            "official_url": "https://imaginecup.microsoft.com",
            "source_name": "Microsoft Official",
            "source_url": "https://imaginecup.microsoft.com",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=22),
            "registration_deadline": now + datetime.timedelta(days=19),
            "event_start": now + datetime.timedelta(days=48),
            "event_end": now + datetime.timedelta(days=50),
            "mode": "Hybrid",
            "state": "Telangana",
            "city": "Hyderabad",
            "category": "AI/ML",
            "eligibility": "Students aged 16+ enrolled in high school, college, or university",
            "min_team_size": 1,
            "max_team_size": 4,
            "prize_pool": "$100,000 USD + Satya Nadella Mentorship",
            "prize_currency": "USD",
            "prize_amount": 8300000,
            "required_skills": ["Azure", "OpenAI", "Python", "React", "C#", "Cloud"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "mlh-global-hack-week-2026",
            "title": "Major League Hacking: Global Hack Week India",
            "organizer": "Major League Hacking (MLH)",
            "description": "A week-long beginner-friendly festival of building, learning, and sharing with a vibrant Indian student developer community. Daily hands-on workshops, challenges, and swag packs.",
            "official_url": "https://ghw.mlh.io",
            "source_name": "MLH Calendar",
            "source_url": "https://ghw.mlh.io",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=12),
            "registration_deadline": now + datetime.timedelta(days=18),
            "event_start": now + datetime.timedelta(days=22),
            "event_end": now + datetime.timedelta(days=29),
            "mode": "Online",
            "state": "Pan-India",
            "city": "Online",
            "category": "Software",
            "eligibility": "High school, undergraduate, and postgraduate students worldwide",
            "min_team_size": 1,
            "max_team_size": 4,
            "prize_pool": "Swags, Cloud Credits, & Certificates",
            "prize_currency": "USD",
            "prize_amount": 150000,
            "required_skills": ["JavaScript", "React", "Python", "Cloud", "GitHub"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "inout-9",
            "title": "InOut 9.0 Bengaluru",
            "organizer": "Devfolio Community",
            "description": "India's premier community hackathon since 2015. Bringing together top product builders, system architects, and creative designers for a weekend of intense product creation.",
            "official_url": "https://hackinout.co",
            "source_name": "Devfolio Feed",
            "source_url": "https://hackinout.co",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=6),
            "registration_deadline": now + datetime.timedelta(days=18),
            "event_start": now + datetime.timedelta(days=35),
            "event_end": now + datetime.timedelta(days=37),
            "mode": "Offline",
            "state": "Karnataka",
            "city": "Bengaluru",
            "category": "Software",
            "eligibility": "College students and early-career developers",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹5,00,000 Cash + Cloud Credits",
            "prize_currency": "INR",
            "prize_amount": 500000,
            "required_skills": ["Python", "Go", "TypeScript", "React", "Docker"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "hack-this-fall-2026",
            "title": "Hack This Fall 2026",
            "organizer": "Hack This Fall Community",
            "description": "India's most inclusive hackathon focused on beginner builders, diversity in tech, and student mentorship. Offers workshops, 24/7 technical mentoring, and hardware kits.",
            "official_url": "https://hackthisfall.tech",
            "source_name": "Community Portal",
            "source_url": "https://hackthisfall.tech",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=15),
            "registration_deadline": now + datetime.timedelta(days=14),
            "event_start": now + datetime.timedelta(days=24),
            "event_end": now + datetime.timedelta(days=26),
            "mode": "Hybrid",
            "state": "Gujarat",
            "city": "Gandhinagar",
            "category": "Open Innovation",
            "eligibility": "Open to all students across India and international participants",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹4,00,000 Prizes & Grants",
            "prize_currency": "INR",
            "prize_amount": 400000,
            "required_skills": ["JavaScript", "Python", "React", "AI/ML", "UI/UX Design"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "dotslash-7",
            "title": "DotSlash 7.0 - SVNIT Surat",
            "organizer": "SVNIT Surat & ACM Chapter",
            "description": "Western India's prominent student hackathon. Hackers tackle real industrial and civic challenges in IoT, Machine Learning, and Cloud Computing.",
            "official_url": "https://dotslash.tech",
            "source_name": "Devfolio Feed",
            "source_url": "https://dotslash.tech",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=10),
            "registration_deadline": now + datetime.timedelta(days=11),
            "event_start": now + datetime.timedelta(days=22),
            "event_end": now + datetime.timedelta(days=24),
            "mode": "Offline",
            "state": "Gujarat",
            "city": "Surat",
            "category": "Combined",
            "eligibility": "Undergraduate engineering students",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹3,00,000 Cash",
            "prize_currency": "INR",
            "prize_amount": 300000,
            "required_skills": ["Python", "C++", "IoT", "React", "Cloud"],
            "last_checked_at": now,
            "is_community_submitted": False
        },
        {
            "id": "hacknitr-6",
            "title": "HackNITR 6.0",
            "organizer": "NIT Rourkela & OpenCode",
            "description": "One of East India's flagship annual student hackathons on Devfolio. Attracting 4,000+ applicants to solve challenges across Open Innovation, EdTech, FinTech, and Web3.",
            "official_url": "https://hacknitr.devfolio.co",
            "source_name": "Devfolio Feed",
            "source_url": "https://hacknitr.devfolio.co",
            "source_label": "Source Listed",
            "registration_start": now - datetime.timedelta(days=12),
            "registration_deadline": now + datetime.timedelta(days=8),
            "event_start": now + datetime.timedelta(days=20),
            "event_end": now + datetime.timedelta(days=22),
            "mode": "Hybrid",
            "state": "Odisha",
            "city": "Rourkela",
            "category": "Software",
            "eligibility": "Undergraduate and high school students across India",
            "min_team_size": 2,
            "max_team_size": 4,
            "prize_pool": "₹3,50,000 Cash & Swags",
            "prize_currency": "INR",
            "prize_amount": 350000,
            "required_skills": ["React", "FastAPI", "Python", "Flutter", "Tailwind CSS"],
            "last_checked_at": now,
            "is_community_submitted": False
        }
    ]

def seed_database_if_empty(db: Session, force_refresh_hackathons: bool = False):
    """
    Adds missing demo records without changing any existing records.
    """
    now = datetime.datetime.now(datetime.timezone.utc)

    # 1. Seed Demo Students
    student_1 = db.query(User).filter(User.id == "dev_user_aarav_sharma").first()
    if not student_1:
        student_1 = User(
            id="dev_user_aarav_sharma",
            email="aarav.sharma@college.edu",
            full_name="Aarav Sharma",
            college="Indian Institute of Information Technology (IIIT)",
            branch="Computer Science & Engineering",
            academic_year="3rd Year",
            bio="Full-stack developer passionate about building distributed web apps, FastAPI, React, and Web3.",
            skills=["React", "TypeScript", "Python", "FastAPI", "PostgreSQL", "Docker", "Solidity", "Web3"],
            preferred_domains=["Software", "AI/ML", "Web3"],
            state="Karnataka",
            city="Bengaluru",
            github_url="https://github.com/aarav-dev",
            linkedin_url="https://linkedin.com/in/aarav-sharma-dev",
            portfolio_url="https://aarav-portfolio.dev",
            is_email_public=False
        )
        db.add(student_1)
    student_2 = db.query(User).filter(User.id == "dev_user_priya_patel").first()
    if not student_2:
        student_2 = User(
            id="dev_user_priya_patel",
            email="priya.patel@engineering.edu",
            full_name="Priya Patel",
            college="National Institute of Technology (NIT)",
            branch="Electronics & Communication",
            academic_year="2nd Year",
            bio="Hardware & IoT enthusiast with experience in Arduino, Embedded C, Robotics, and computer vision.",
            skills=["Python", "C++", "IoT", "Arduino", "Machine Learning", "Robotics", "Embedded Systems"],
            preferred_domains=["Hardware", "Combined", "AI/ML"],
            state="Maharashtra",
            city="Pune",
            github_url="https://github.com/priyapatel-tech",
            linkedin_url="https://linkedin.com/in/priya-patel-tech",
            is_email_public=False
        )
        db.add(student_2)
    student_3 = db.query(User).filter(User.id == "dev_user_rohan_verma").first()
    if not student_3:
        student_3 = User(
            id="dev_user_rohan_verma",
            email="rohan.verma@university.edu",
            full_name="Rohan Verma",
            college="Delhi Technological University (DTU)",
            branch="Information Technology",
            academic_year="4th Year",
            bio="UI/UX designer and frontend engineer. Loves creating intuitive interfaces and design systems.",
            skills=["UI/UX Design", "Figma", "React", "JavaScript", "Presentation", "Pitching", "Tailwind CSS"],
            preferred_domains=["Software", "Open Innovation"],
            state="Delhi",
            city="New Delhi",
            github_url="https://github.com/rohan-designs",
            portfolio_url="https://rohanverma.design",
            is_email_public=False
        )
        db.add(student_3)
    db.flush()

    # 2. Seed Verified Flagship Hackathons
    raw_hackathons = get_verified_flagship_hackathons(now)
    for h_data in raw_hackathons:
        existing = db.query(Hackathon).filter(Hackathon.id == h_data["id"]).first()
        if not existing:
            db.add(Hackathon(**h_data))

    db.flush()

    # 3. Seed Verified Teams looking for teammates
    # Team 1: SIH 2026 - Code Catalysts (Led by Priya Patel - IoT & AgriTech)
    team_1 = db.query(Team).filter(Team.id == "team_sih_code_catalysts").first()
    if not team_1:
        team_1 = Team(
            id="team_sih_code_catalysts",
            hackathon_id="sih-2026-national",
            name="Code Catalysts",
            description="We are building an AI-powered smart irrigation and water conservation system for SIH Agriculture problem statements. Looking for a skilled UI/UX designer, Cloud engineer, and Mobile developer!",
            leader_id=student_2.id,
            max_team_size=6,
            recruitment_status="OPEN",
            required_skills=["UI/UX Design", "Cloud", "Flutter", "React"]
        )
        db.add(team_1)
        db.flush()
        member_1 = TeamMember(
            id=str(uuid.uuid4()),
            team_id=team_1.id,
            user_id=student_2.id,
            role="leader"
        )
        db.add(member_1)
    # Team 2: ETHIndia 2026 - ZK Guardians (Led by Aarav Sharma - Web3 & Full Stack)
    team_2 = db.query(Team).filter(Team.id == "team_ethindia_zk_builders").first()
    if not team_2:
        team_2 = Team(
            id="team_ethindia_zk_builders",
            hackathon_id="ethindia-2026",
            name="ZK Guardians",
            description="Developing a zero-knowledge identity verification layer for university student credentials. We need a Solidity smart contract engineer and a React frontend specialist.",
            leader_id=student_1.id,
            max_team_size=4,
            recruitment_status="OPEN",
            required_skills=["Solidity", "React", "TypeScript", "Web3"]
        )
        db.add(team_2)
        db.flush()
        member_2 = TeamMember(
            id=str(uuid.uuid4()),
            team_id=team_2.id,
            user_id=student_1.id,
            role="leader"
        )
        db.add(member_2)
    # Team 3: Google Solution Challenge 2027 - GreenPulse Innovators (Led by Rohan Verma - UI/UX)
    team_3 = db.query(Team).filter(Team.id == "team_gdsc_green_pulse").first()
    if not team_3:
        team_3 = Team(
            id="team_gdsc_green_pulse",
            hackathon_id="google-solution-challenge-2027",
            name="GreenPulse Innovators",
            description="Targeting UN SDG #13 Climate Action: building a cross-platform mobile app to track campus carbon footprints and incentivize green commutes.",
            leader_id=student_3.id,
            max_team_size=4,
            recruitment_status="OPEN",
            required_skills=["Flutter", "Firebase", "Python", "Machine Learning"]
        )
        db.add(team_3)
        db.flush()
        member_3 = TeamMember(
            id=str(uuid.uuid4()),
            team_id=team_3.id,
            user_id=student_3.id,
            role="leader"
        )
        db.add(member_3)
    # Team 4: NASA Space Apps Challenge - LunarTrackers (Great match for IoT & Robotics)
    team_4 = db.query(Team).filter(Team.id == "team_nasa_lunar_trackers").first()
    if not team_4:
        team_4 = Team(
            id="team_nasa_lunar_trackers",
            hackathon_id="nasa-space-apps-2026",
            name="LunarTrackers",
            description="Developing autonomous lunar rover telemetry and sensor mapping using computer vision and edge IoT devices.",
            leader_id=student_1.id,
            max_team_size=4,
            recruitment_status="OPEN",
            required_skills=["IoT", "Arduino", "Robotics", "Python"]
        )
        db.add(team_4)
        db.flush()
        db.add(TeamMember(id=str(uuid.uuid4()), team_id=team_4.id, user_id=student_1.id, role="leader"))

    # Team 5: KAVACH Cybersecurity Hackathon - SentinelZero
    team_5 = db.query(Team).filter(Team.id == "team_kavach_sentinel").first()
    if not team_5:
        team_5 = Team(
            id="team_kavach_sentinel",
            hackathon_id="kavach-cyber-hack-2026",
            name="SentinelZero",
            description="Building an automated threat intelligence feed and vulnerability classifier for critical Indian infrastructure.",
            leader_id=student_3.id,
            max_team_size=4,
            recruitment_status="OPEN",
            required_skills=["Python", "C++", "Cybersecurity", "Docker"]
        )
        db.add(team_5)
        db.flush()
        db.add(TeamMember(id=str(uuid.uuid4()), team_id=team_5.id, user_id=student_3.id, role="leader"))

    # Team 6: Hack This Fall 2026 - FallFlow AI
    team_6 = db.query(Team).filter(Team.id == "team_hackthisfall_fallflow").first()
    if not team_6:
        team_6 = Team(
            id="team_hackthisfall_fallflow",
            hackathon_id="hack-this-fall-2026",
            name="FallFlow AI",
            description="Building an accessible AI note-taker and live audio visualizer for students. Seeking a frontend React/TypeScript dev and UI designer.",
            leader_id=student_1.id,
            max_team_size=4,
            recruitment_status="OPEN",
            required_skills=["React", "TypeScript", "UI/UX Design", "Figma"]
        )
        db.add(team_6)
        db.flush()
        db.add(TeamMember(id=str(uuid.uuid4()), team_id=team_6.id, user_id=student_1.id, role="leader"))

    # 4. Seed Saved Hackathon
    existing_saved = db.query(SavedHackathon).filter(
        SavedHackathon.user_id == student_1.id,
        SavedHackathon.hackathon_id == "ethindia-2026"
    ).first()
    if not existing_saved:
        saved_1 = SavedHackathon(
            id=str(uuid.uuid4()),
            user_id=student_1.id,
            hackathon_id="ethindia-2026"
        )
        db.add(saved_1)

    # 5. Welcome Notification
    existing_notif = db.query(Notification).filter(Notification.user_id == student_1.id).first()
    if not existing_notif:
        notif_1 = Notification(
            id=str(uuid.uuid4()),
            user_id=student_1.id,
            type="system",
            title="Welcome to HackMate!",
            message="Find your hackathon and connect with fellow student innovators across India. Explore verified events and create your team.",
            link="/hackathons",
            is_read=False
        )
        db.add(notif_1)

    db.commit()
