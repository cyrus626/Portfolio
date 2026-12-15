import logging
import re
import uuid

from botocore.exceptions import BotoCoreError, ClientError
from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile
from sqlalchemy.orm import Session

from .. import storage
from ..database import get_db
from ..models import Profile
from ..schemas import ProfileIn, ProfileOut
from ..security import require_admin

router = APIRouter(prefix="/profile", tags=["profile"])
log = logging.getLogger(__name__)

STORAGE_ERRORS = (BotoCoreError, ClientError)
MAX_CV_BYTES = 10 * 1024 * 1024


def _get_or_create(db: Session) -> Profile:
    profile = db.get(Profile, 1)
    if not profile:
        profile = Profile(id=1)
        db.add(profile)
    return profile


def _safe_filename(name: str | None) -> str:
    base = re.sub(r"[^A-Za-z0-9._ -]", "", (name or "").strip())[:100]
    if not base:
        return "CV.pdf"
    return base if base.lower().endswith(".pdf") else base + ".pdf"


@router.get("", response_model=ProfileOut)
def get_profile(db: Session = Depends(get_db)):
    profile = db.get(Profile, 1)
    return profile if profile else ProfileOut()


@router.put("", response_model=ProfileOut, dependencies=[Depends(require_admin)])
def update_profile(body: ProfileIn, db: Session = Depends(get_db)):
    profile = _get_or_create(db)
    for key, value in body.model_dump().items():
        setattr(profile, key, value)
    db.commit()
    db.refresh(profile)
    return profile


@router.post("/cv", response_model=ProfileOut, dependencies=[Depends(require_admin)])
def upload_cv(file: UploadFile, db: Session = Depends(get_db)):
    """Store the CV PDF in Neon Object Storage, replacing any previous one."""
    raw = file.file.read(MAX_CV_BYTES + 1)
    if len(raw) > MAX_CV_BYTES:
        raise HTTPException(413, "CV larger than 10 MB")
    if not raw.startswith(b"%PDF-"):
        raise HTTPException(415, "The CV must be a PDF file")

    key = f"cv/{uuid.uuid4().hex}.pdf"
    try:
        storage.put(key, raw, "application/pdf")
    except STORAGE_ERRORS:
        log.exception("CV upload to object storage failed")
        raise HTTPException(502, "File storage is unavailable")

    profile = _get_or_create(db)
    old_key = profile.cv_key
    profile.cv_key = key
    profile.cv_filename = _safe_filename(file.filename)
    try:
        db.commit()
    except Exception:
        db.rollback()
        try:
            storage.delete(key)
        except STORAGE_ERRORS:
            log.exception("Could not clean up %s", key)
        raise
    db.refresh(profile)

    if old_key:
        try:
            storage.delete(old_key)
        except STORAGE_ERRORS:
            log.exception("Could not delete old CV %s", old_key)
    return profile


@router.get("/cv")
def download_cv(db: Session = Depends(get_db)):
    profile = db.get(Profile, 1)
    if not profile or not profile.cv_key:
        raise HTTPException(404, "No CV uploaded")
    try:
        data = storage.get(profile.cv_key)
    except STORAGE_ERRORS:
        log.exception("CV read from object storage failed")
        raise HTTPException(502, "File storage is unavailable")
    if data is None:
        raise HTTPException(404, "No CV uploaded")
    name = profile.cv_filename or "CV.pdf"
    return Response(
        content=data,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{name}"',
            "Cache-Control": "public, max-age=300",
        },
    )


@router.delete("/cv", status_code=204, dependencies=[Depends(require_admin)])
def delete_cv(db: Session = Depends(get_db)):
    profile = db.get(Profile, 1)
    if not profile or not profile.cv_key:
        return
    try:
        storage.delete(profile.cv_key)
    except STORAGE_ERRORS:
        log.exception("CV delete from object storage failed")
        raise HTTPException(502, "File storage is unavailable")
    profile.cv_key = None
    profile.cv_filename = ""
    db.commit()
