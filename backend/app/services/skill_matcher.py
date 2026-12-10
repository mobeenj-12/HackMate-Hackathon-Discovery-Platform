from typing import List, Dict, Any, Optional, Set

# Known skill alias dictionary mapping variations to standard canonical forms
SKILL_ALIASES = {
    "react.js": "React",
    "reactjs": "React",
    "react": "React",
    "next.js": "Next.js",
    "nextjs": "Next.js",
    "node": "Node.js",
    "node.js": "Node.js",
    "nodejs": "Node.js",
    "express": "Express.js",
    "express.js": "Express.js",
    "js": "JavaScript",
    "javascript": "JavaScript",
    "ts": "TypeScript",
    "typescript": "TypeScript",
    "python": "Python",
    "py": "Python",
    "fastapi": "FastAPI",
    "django": "Django",
    "flask": "Flask",
    "ml": "Machine Learning",
    "machine learning": "Machine Learning",
    "ai": "Artificial Intelligence",
    "artificial intelligence": "Artificial Intelligence",
    "deep learning": "Deep Learning",
    "nlp": "NLP",
    "figma": "UI/UX Design",
    "ui/ux": "UI/UX Design",
    "ui/ux design": "UI/UX Design",
    "ui": "UI/UX Design",
    "ux": "UI/UX Design",
    "flutter": "Flutter",
    "android": "Android",
    "kotlin": "Kotlin",
    "java": "Java",
    "c++": "C++",
    "cpp": "C++",
    "c#": "C#",
    "csharp": "C#",
    "go": "Go",
    "golang": "Go",
    "rust": "Rust",
    "sql": "SQL",
    "postgresql": "PostgreSQL",
    "postgres": "PostgreSQL",
    "mongodb": "MongoDB",
    "docker": "Docker",
    "kubernetes": "Kubernetes",
    "k8s": "Kubernetes",
    "aws": "AWS",
    "cloud": "Cloud",
    "gcp": "GCP",
    "azure": "Azure",
    "cybersecurity": "Cybersecurity",
    "security": "Cybersecurity",
    "blockchain": "Blockchain",
    "solidity": "Solidity",
    "web3": "Web3",
    "web 3": "Web3",
    "web 3.0": "Web3",
    "smart contracts": "Smart Contracts",
    "smart contract": "Smart Contracts",
    "iot": "IoT",
    "arduino": "Arduino",
    "robotics": "Robotics",
    "embedded systems": "Embedded Systems",
    "embedded c": "Embedded Systems",
    "embedded": "Embedded Systems",
    "edge ai": "Edge AI",
    "computer vision": "Computer Vision",
    "cv": "Computer Vision",
    "tailwind css": "Tailwind CSS",
    "tailwind": "Tailwind CSS",
    "firebase": "Firebase",
    "graphql": "GraphQL",
    "html": "HTML",
    "css": "CSS",
    "html/css": "HTML/CSS",
    "presentation": "Presentation",
    "pitching": "Pitching"
}

def normalize_skill(skill_name: str) -> str:
    """Normalize a raw skill string to its canonical representation."""
    cleaned = skill_name.strip().lower()
    return SKILL_ALIASES.get(cleaned, skill_name.strip().title())

def normalize_skill_set(skills: List[str]) -> Set[str]:
    """Normalize a collection of skill strings into a deduplicated set of canonical names."""
    if not skills:
        return set()
    return {normalize_skill(s) for s in skills if s and s.strip()}

def calculate_skill_match(
    team_required_skills: List[str],
    student_skills: List[str]
) -> Dict[str, Any]:
    """
    Explainable rule-based skill matcher:
    - Normalizes both required and candidate skills
    - Calculates exact set intersection
    - Returns match percentage, matching skills list, and missing skills list
    - If team has no required skills specified, returns match_percentage=None with explanation
    """
    if not team_required_skills or len(team_required_skills) == 0:
        return {
            "match_percentage": None,
            "matching_skills": [],
            "missing_skills": [],
            "explanation": "No required skills specified by this team.",
            "status": "NOT_ENOUGH_INFORMATION"
        }

    norm_required = normalize_skill_set(team_required_skills)
    norm_student = normalize_skill_set(student_skills)

    if not norm_required:
        return {
            "match_percentage": None,
            "matching_skills": [],
            "missing_skills": [],
            "explanation": "No required skills specified by this team.",
            "status": "NOT_ENOUGH_INFORMATION"
        }

    matching = norm_required.intersection(norm_student)
    missing = norm_required.difference(norm_student)

    percentage = round((len(matching) / len(norm_required)) * 100, 1)

    return {
        "match_percentage": percentage,
        "matching_skills": sorted(list(matching)),
        "missing_skills": sorted(list(missing)),
        "total_required": len(norm_required),
        "total_matched": len(matching),
        "explanation": f"Matches {len(matching)} of {len(norm_required)} required skills ({percentage}%)",
        "status": "CALCULATED"
    }
