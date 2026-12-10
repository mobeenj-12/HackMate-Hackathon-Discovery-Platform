import asyncio
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI, Request, status
from fastapi import Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.core.database import engine, Base, SessionLocal, get_db
from backend.app.models import *  # ensure all models registered
from backend.app.services.seed_data import seed_database_if_empty

from backend.app.api.auth import router as auth_router
from backend.app.api.users import router as users_router
from backend.app.api.hackathons import router as hackathons_router
from backend.app.api.teams import router as teams_router
from backend.app.api.saved import router as saved_router
from backend.app.api.notifications import router as notifications_router
from backend.app.api.recommendations import router as recommendations_router

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("hackmate")

LIVE_HACKATHON_SYNC_INTERVAL_SECONDS = 15 * 60


def _sync_live_hackathons():
    from backend.app.services.live_sync import sync_live_hackathons_into_db

    db = SessionLocal()
    try:
        return sync_live_hackathons_into_db(db)
    finally:
        db.close()


async def _run_periodic_live_sync():
    while True:
        await asyncio.sleep(LIVE_HACKATHON_SYNC_INTERVAL_SECONDS)
        try:
            synced_count = await asyncio.to_thread(_sync_live_hackathons)
        except Exception:
            logger.exception("Scheduled live hackathon synchronization failed.")
        else:
            logger.info("Scheduled live hackathon synchronization completed. Synced %s events.", synced_count)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize database tables
    logger.info("Initializing database schema...")
    Base.metadata.create_all(bind=engine)
    
    # Auto-seed initial development/legitimate dataset
    db = SessionLocal()
    try:
        seed_database_if_empty(db)
        logger.info("Database seed verified successfully.")
        from backend.app.services.live_sync import sync_live_hackathons_into_db
        sync_live_hackathons_into_db(db)
        logger.info("Live hackathons synchronized successfully.")
    except Exception as e:
        logger.error(f"Error during database seed or live sync: {e}")
    finally:
        db.close()

    sync_task = asyncio.create_task(_run_periodic_live_sync())
    try:
        yield
    finally:
        sync_task.cancel()
        try:
            await sync_task
        except asyncio.CancelledError:
            pass

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.VERSION,
    description="HackMate: Find Your Hackathon. Find Your People. Student-focused opportunity & team discovery REST API.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_origin_regex=r"https?://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Safe Health Check (no secrets exposed)
@app.get("/health", tags=["System"])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
    except SQLAlchemyError as exc:
        logger.error("Database health check failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is unavailable.",
        )

    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "environment": settings.ENVIRONMENT,
        "timezone": settings.DEFAULT_TIMEZONE,
        "database": "connected",
    }

# Register API Routers
api_prefix = settings.API_V1_STR
app.include_router(auth_router, prefix=api_prefix)
app.include_router(users_router, prefix=api_prefix)
app.include_router(hackathons_router, prefix=api_prefix)
app.include_router(teams_router, prefix=api_prefix)
app.include_router(saved_router, prefix=api_prefix)
app.include_router(notifications_router, prefix=api_prefix)
app.include_router(recommendations_router, prefix=api_prefix)

# Production Safe Error Handling
@app.exception_handler(Exception)
async def generic_exception_handler(request: Request, exc: Exception):
    logger.error(f"Unhandled error on {request.method} {request.url.path}: {exc}", exc_info=True)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "An internal server error occurred. Please try again later."}
    )
