import os
from pathlib import Path
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings
from pydantic_settings import SettingsConfigDict

PROJECT_ROOT = Path(__file__).resolve().parents[3]
BACKEND_ENV_FILE = PROJECT_ROOT / "backend" / ".env"

class Settings(BaseSettings):
    PROJECT_NAME: str = "HackMate"
    VERSION: str = "1.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./hackmate.db")
    
    # Supabase Auth
    SUPABASE_URL: str = os.getenv("SUPABASE_URL", "")
    SUPABASE_ANON_KEY: str = os.getenv("SUPABASE_ANON_KEY", "")
    SUPABASE_JWT_SECRET: str = os.getenv("SUPABASE_JWT_SECRET", "")
    SUPABASE_JWT_ISSUER: str = os.getenv("SUPABASE_JWT_ISSUER", "")
    SUPABASE_JWT_AUDIENCE: str = os.getenv("SUPABASE_JWT_AUDIENCE", "authenticated")
    
    # CORS
    FRONTEND_ORIGIN: str = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
    ALLOWED_ORIGINS: List[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    
    # Environment
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")
    DEFAULT_TIMEZONE: str = "Asia/Kolkata"
    
    model_config = SettingsConfigDict(
        case_sensitive=True,
        env_file=str(BACKEND_ENV_FILE),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @field_validator("DATABASE_URL")
    @classmethod
    def normalize_database_url(cls, value: str) -> str:
        if value.startswith("postgres://"):
            return "postgresql://" + value[len("postgres://"):]
        if value.startswith("sqlite:///") and value != "sqlite:///:memory:":
            relative_path = value[len("sqlite:///"):]
            path = Path(relative_path)
            if not path.is_absolute():
                path = PROJECT_ROOT / path
                return f"sqlite:///{path.as_posix()}"
        return value

settings = Settings()

# Add configured origin(s) if not already in list (strip trailing slashes for CORS exact match)
for origin in settings.FRONTEND_ORIGIN.split(","):
    cleaned_origin = origin.strip().rstrip("/")
    if cleaned_origin and cleaned_origin not in settings.ALLOWED_ORIGINS:
        settings.ALLOWED_ORIGINS.append(cleaned_origin)
