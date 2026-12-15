import hmac

from fastapi import APIRouter, Depends, HTTPException, Request, status

from ..config import get_settings
from ..ratelimit import limiter
from ..schemas import LoginIn, TokenOut
from ..security import create_token, require_admin, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])
settings = get_settings()


@router.post("/login", response_model=TokenOut)
@limiter.limit("5/minute")
@limiter.limit("30/hour", key_func=lambda request: "global-login")  # blunts spoofed-IP brute force
def login(request: Request, body: LoginIn):
    user_ok = hmac.compare_digest(body.username.encode(), settings.admin_username.encode())
    pass_ok = verify_password(body.password, settings.admin_password_hash)
    if not (user_ok and pass_ok):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid credentials")
    return TokenOut(access_token=create_token(settings.admin_username))


@router.get("/me")
def me(user: str = Depends(require_admin)):
    """Lets the admin UI check whether its stored token is still valid."""
    return {"username": user}
