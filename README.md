# 🚀 HackMate

> **Find Your Hackathon. Find Your People.**  
> An authentic, student-first hackathon discovery and explainable team-matching platform built specifically for Indian engineering students and developers.

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?style=flat&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/Frontend-React%2018%20+%20Vite-61DAFB?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript%20+%20Python-3178C6?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![SQLite / PostgreSQL](https://img.shields.io/badge/Database-SQLite%20/%20PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## 🌟 The Problem HackMate Solves

College students and developers across India face common pain points when trying to participate in hackathons:
1. **Broken Search & Expired Portals**: Aggregator sites redirect students to generic search queries (`?searchTerm=...`) or outdated 404 robot pages instead of the active competition.
2. **Fabricated Deadlines**: Many directories show misleading "Registration Open" badges on annual challenges that ended months ago.
3. **Black-Box Teammate Discovery**: Students struggle to find teammates whose skills actually complement what their squad needs.
4. **Phishing & Unverified Links**: Deceptive external registration links pose security and credential theft risks.

**HackMate solves all of this** through **automated real-time API syncs**, **strict IST deadline tracking**, **explainable rule-based skill matching**, and a **3-tier anti-phishing defense system**.

---

## ✨ Core Features

### 1. 🔄 Live Ingestion & 100% Genuine Direct Links
- **Public REST API Integrations**: Ingests live hackathons directly from **Unstop** and **Devfolio** APIs.
- **Flagship Registry**: Permanent verified pipelines for national hackathons (**Smart India Hackathon (SIH)**, **ETHIndia**, **Google Solution Challenge**, **NASA Space Apps**, and premier IIT/NIT fests).
- **Zero Search Query URLs**: Every link redirects directly to the specific competition slug (`https://unstop.com/hackathons/<slug>`) with zero intermediate search redirects.
- **Automatic Live Sync**: The backend refreshes Unstop and Devfolio listings on startup and every 15 minutes; the in-app sync button (`POST /api/v1/hackathons/sync`) remains available for manual refreshes.

### 2. ⏱️ Real-Time Indian Standard Time (IST) Status Engine
- Calibrated strictly to `Asia/Kolkata` (UTC+05:30) using Python's `zoneinfo`.
- Normalizes external-feed and community-submission datetimes to UTC before storage; timezone-naive Unstop/community dates are interpreted as IST, while timezone-naive Devfolio dates are interpreted as UTC.
- **4-State State Machine**:
  - `UPCOMING`: Registration has not opened yet.
  - `REGISTRATION OPEN`: Actively accepting participants.
  - `REGISTRATION CLOSED`: Deadline passed, event in progress.
  - `EVENT ENDED`: Concluded competition.
- Automatic ascending deadline sorting: active deadlines closing soonest appear first; expired events are sunk to the bottom.

### 3. 🧠 Explainable Rule-Based Skill Matching
- **Canonical Skill Normalization**: Maps dozens of human aliases into canonical tags (e.g., `react.js` / `reactjs` $\rightarrow$ `React`, `ts` $\rightarrow$ `TypeScript`, `ml` $\rightarrow$ `Machine Learning`).
- **Mathematical Set Intersection**:
  $$\text{Match Percentage} = \frac{|S_{\text{required}} \cap S_{\text{student}}|}{|S_{\text{required}}|} \times 100$$
- **Explainable Insights**: Shows exact breakdown (e.g., *"Matches 2 of 4 required skills (50.0%): [Python, Machine Learning]. Missing: [Flutter, Firebase]"*).
- **Context-Aware Views**:
  - **Prospective Applicants**: See their match percentage and highlighted badges.
  - **Squad Leaders**: See squad vacancies and recruitment status without self-comparison errors.

### 4. 🛡️ 3-Tier Anti-Phishing & SSRF Security Guard
- **Pre-Submission Validation**: Built with Python `socket`, `ipaddress`, and `urllib.parse`.
  - Blocks `javascript:`, `data:`, and non-HTTP(S) schemes.
  - Resolves domain DNS and blocks private/loopback/cloud-metadata IPs (e.g., `127.0.0.1`, `192.168.x.x`, `169.254.169.254`).
  - Verifies host reachability via `httpx` with timeout and redirect limits.
- **Community Threat Reporting**: Real-time reporting engine (`POST /api/v1/hackathons/{id}/report`).
- **Automated Quarantine Threshold**:
  - **1–2 Reports**: Displays visible Amber Community Warning banner and intercepts clicks with a safety confirmation prompt.
  - **$\ge 3$ Reports**: **Automatic Quarantine** — the registration button is disabled with a red banner to protect all students.

### 5. 👥 Team Formation & Squad Management
- Create squads for specific hackathons with customizable team size constraints ($1-6$ members).
- Specify exact desired skill tags for vacant roles.
- Incoming application inbox with 1-click **Accept** or **Decline**.
- Role management and squad leadership transfer.

---

## 🏗️ Architecture & Tech Stack

```
┌────────────────────────────────────────────────────────┐
│             React + Vite Frontend (Port 5173)          │
│   Tailwind CSS • Lucide Icons • React Router v6 • Axios │
└───────────────────────────┬────────────────────────────┘
                            │ /api/v1 Proxy
┌───────────────────────────▼────────────────────────────┐
│            FastAPI Backend Engine (Port 8001)          │
│   Pydantic v2 • SQLAlchemy ORM • Uvicorn ASGI Server    │
├────────────────────────────────────────────────────────┤
│ Services:                                              │
│  ├── live_sync.py        (Unstop & Devfolio APIs)      │
│  ├── status_engine.py    (Real-time IST Life-cycle)    │
│  ├── skill_matcher.py    (Canonical Jaccard Matching)  │
│  ├── recommendation.py   (100-Point Weighted Ranking)  │
│  └── link_validator.py   (Anti-Phishing & Anti-SSRF)   │
└───────────────────────────┬────────────────────────────┘
                            │ SQLAlchemy Engine
┌───────────────────────────▼────────────────────────────┐
│    Database: SQLite (Local) / PostgreSQL / Supabase   │
└────────────────────────────────────────────────────────┘
```

---

## 🚀 Getting Started

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

---

### Method 1: Launch with the Startup Script (Windows)

1. Install the prerequisites listed above.
2. Open PowerShell in the repository root (the folder containing `start.ps1`).
3. Start the backend and frontend with one command:
   ```powershell
   .\start.ps1
   ```
   The script creates or reuses `backend\.venv`, verifies dependencies, starts FastAPI on port 8001, waits for `GET /health`, and then starts Vite on port 5173. It cleans up both processes when stopped with `Ctrl+C`. It also reuses an already healthy backend instead of starting a duplicate.

- Open the web app at **[http://localhost:5173](http://localhost:5173)**.
- Open the FastAPI docs at **[http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs)**.

If PowerShell blocks the script because of the execution policy, allow scripts for the current PowerShell session and run it again:
```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\start.ps1
```

For Command Prompt, the equivalent one-command launcher is:
```cmd
start.bat
```

---

### Method 2: Manual Step-by-Step Setup

#### 1. Clone the Repository
```bash
git clone https://github.com/mobeenj-12/hackmate.git
cd hackmate
```

#### 2. Backend Setup
```bash
# Create a local Python environment and install backend dependencies
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .\backend\requirements.txt

# Start FastAPI server on port 8001
& .\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8001
```
> The database schema is initialized and verified automatically on startup.  
> Open API Docs: **[http://127.0.0.1:8001/docs](http://127.0.0.1:8001/docs)**

#### 3. Frontend Setup
In a new terminal:
```bash
cd frontend

# Install Node dependencies
npm.cmd install

# Start Vite dev server on port 5173
npm.cmd run dev
```
> Web Application: **[http://localhost:5173](http://localhost:5173)**

---

## 🧪 Testing

Run backend tests:
```bash
python -m pytest
```

Build and type-check frontend:
```bash
cd frontend
npm run build
```

---

## 🌐 API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Server health check and IST timezone status |
| `GET` | `/api/v1/hackathons` | Discover hackathons with multi-filter & deadline sorting |
| `GET` | `/api/v1/hackathons/{id}` | Detailed hackathon view with quota and status |
| `POST` | `/api/v1/hackathons/sync` | Trigger live background sync from Unstop & Devfolio |
| `POST` | `/api/v1/hackathons/{id}/report` | Report broken link, phishing, or inaccurate info |
| `GET` | `/api/v1/teams` | Browse open teams with live skill-alignment score |
| `POST` | `/api/v1/teams` | Create a new squad for a hackathon |
| `POST` | `/api/v1/teams/{id}/join` | Submit a join request with customized note |
| `GET` | `/api/v1/teams/my/all` | Active squads, sent requests, and incoming applications |
| `GET` | `/api/v1/recommendations` | 100-point personalized hackathon recommendation feed |

---

## 👥 Demo Student Personas

For testing matching algorithms and squad recruitment:
- **Priya Patel** (`priya.patel@engineering.edu`): 2nd Year, NIT. Skills: `Python`, `C++`, `IoT`, `Arduino`, `Machine Learning`, `Robotics`, `Embedded Systems`.
- **Aarav Sharma** (`aarav.sharma@college.edu`): 3rd Year, IIIT. Skills: `React`, `TypeScript`, `Python`, `FastAPI`, `Docker`, `Web3`, `Solidity`.
- **Rohan Verma** (`rohan.verma@university.edu`): 4th Year, DTU. Skills: `UI/UX Design`, `Figma`, `React`, `JavaScript`, `Tailwind CSS`.

---

## 📄 License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
