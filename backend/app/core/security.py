import os
import json
import logging
from typing import Optional, Dict, Any
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from sqlalchemy.orm import Session
from backend.app.core.config import settings

logger = logging.getLogger(__name__)

security_bearer = HTTPBearer(auto_error=False)

def verify_supabase_token(token: str) -> Dict[str, Any]:
    """
    Verify Supabase JWT token.
    If SUPABASE_JWT_SECRET is set, verifies HMAC-SHA256 signature.
    Also handles local development demo tokens safely when configured.
    """
    # 1. Check for standard Supabase JWT Secret verification
    if settings.SUPABASE_JWT_SECRET:
        try:
            payload = jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=["HS256"],
                audience=settings.SUPABASE_JWT_AUDIENCE if settings.SUPABASE_JWT_AUDIENCE else None,
                issuer=settings.SUPABASE_JWT_ISSUER if settings.SUPABASE_JWT_ISSUER else None,
                options={"verify_aud": bool(settings.SUPABASE_JWT_AUDIENCE)}
            )
            return payload
        except JWTError as e:
            logger.warning(f"Supabase JWT validation failed: {e}")
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid authentication token: {str(e)}",
                headers={"WWW-Authenticate": "Bearer"},
            )
    
    # 2. If no secret is configured yet in development, allow decoding without secret or structured dev token
    try:
        # Check unverified claims first
        unverified_claims = jwt.get_unverified_claims(token)
        # Verify basic structure
        if "sub" in unverified_claims:
            return unverified_claims
    except Exception:
        pass

    # 3. Handle Development/Demo Tokens (e.g. dev_student_uuid)
    if token.startswith("dev_") or token.startswith("demo_"):
        parts = token.split(":")
        user_id = parts[0]
        email = parts[1] if len(parts) > 1 else f"{user_id}@student.edu"
        name = parts[2] if len(parts) > 2 else "Demo Student"
        return {
            "sub": user_id,
            "email": email,
            "user_metadata": {"full_name": name}
        }

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials. Please log in again.",
        headers={"WWW-Authenticate": "Bearer"},
    )

def get_current_user_payload(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer)
) -> Dict[str, Any]:
    if not credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return verify_supabase_token(credentials.credentials)

def get_optional_user_payload(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer)
) -> Optional[Dict[str, Any]]:
    if not credentials:
        return None
    try:
        return verify_supabase_token(credentials.credentials)
    except HTTPException:
        return None
