import io
import logging
import uuid
from urllib.parse import urlparse

import httpx
from botocore.exceptions import BotoCoreError, ClientError
from fastapi import APIRouter, Depends, HTTPException, Response, UploadFile
from PIL import Image as PILImage
from PIL import ImageOps
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import preview, storage
from ..config import get_settings
from ..database import get_db
from ..models import Image
from ..schemas import FromUrlIn, ImageOut
from ..security import require_admin

router = APIRouter(prefix="/images", tags=["images"])
settings = get_settings()
log = logging.getLogger(__name__)

PILImage.MAX_IMAGE_PIXELS = 40_000_000  # reject decompression bombs
ALLOWED_FORMATS = {"JPEG", "PNG", "WEBP", "GIF"}
MAX_DIMENSION = 1600
STORAGE_ERRORS = (BotoCoreError, ClientError)


def process_image(raw: bytes) -> tuple[bytes, int, int]:
    """Validate, resize (max 1600px) and convert to WebP. Returns (bytes, width, height)."""
    try:
        probe = PILImage.open(io.BytesIO(raw))
        if probe.format not in ALLOWED_FORMATS:
            raise HTTPException(415, "Only JPEG, PNG, WEBP or GIF images are allowed")
        probe.verify()
        img = PILImage.open(io.BytesIO(raw))
        img = ImageOps.exif_transpose(img)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(400, "Not a valid image")

    img.thumbnail((MAX_DIMENSION, MAX_DIMENSION))
    has_alpha = img.mode in ("RGBA", "LA", "P") and (img.mode != "P" or "transparency" in img.info)
    img = img.convert("RGBA" if has_alpha else "RGB")

    out = io.BytesIO()
    img.save(out, format="WEBP", quality=82, method=6)
    return out.getvalue(), img.width, img.height


def store_image(db: Session, filename: str, raw: bytes) -> Image:
    """Process an image, put it in Neon Object Storage and record it in Postgres."""
    data, width, height = process_image(raw)
    key = f"images/{uuid.uuid4().hex}.webp"
    try:
        storage.put(key, data, "image/webp")
    except STORAGE_ERRORS:
        log.exception("Object storage upload failed")
        raise HTTPException(502, "Image storage is unavailable")

    row = Image(
        filename=filename[:255],
        content_type="image/webp",
        size=len(data),
        width=width,
        height=height,
        object_key=key,
    )
    try:
        db.add(row)
        db.commit()
    except Exception:
        db.rollback()
        try:
            storage.delete(key)  # don't leave an orphan in the bucket
        except STORAGE_ERRORS:
            log.exception("Could not clean up %s", key)
        raise
    db.refresh(row)
    return row


@router.post("", response_model=ImageOut, status_code=201, dependencies=[Depends(require_admin)])
def upload_image(file: UploadFile, db: Session = Depends(get_db)):
    limit = settings.max_upload_mb * 1024 * 1024
    raw = file.file.read(limit + 1)
    if len(raw) > limit:
        raise HTTPException(413, f"File larger than {settings.max_upload_mb} MB")
    return store_image(db, file.filename or "image", raw)


@router.post("/from-url", response_model=ImageOut, status_code=201, dependencies=[Depends(require_admin)])
def image_from_url(body: FromUrlIn, db: Session = Depends(get_db)):
    """Save a website's link-preview image (og:image) as one of your own images."""
    url = body.url.strip()
    try:
        raw = preview.fetch_preview_image(url)
    except preview.PreviewError as e:
        raise HTTPException(422, str(e))
    except httpx.HTTPError:
        raise HTTPException(422, "Could not reach that website")
    host = urlparse(url).hostname or "site"
    return store_image(db, f"preview-{host}.webp", raw)


@router.get("", response_model=list[ImageOut], dependencies=[Depends(require_admin)])
def list_images(db: Session = Depends(get_db)):
    return db.scalars(select(Image).order_by(Image.id.desc())).all()


@router.get("/{image_id}")
def get_image(image_id: int, db: Session = Depends(get_db)):
    row = db.execute(
        select(Image.object_key, Image.content_type).where(Image.id == image_id)
    ).first()
    if not row:
        raise HTTPException(404, "Image not found")
    try:
        data = storage.get(row.object_key)
    except STORAGE_ERRORS:
        log.exception("Object storage read failed")
        raise HTTPException(502, "Image storage is unavailable")
    if data is None:
        raise HTTPException(404, "Image not found")
    return Response(
        content=data,
        media_type=row.content_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@router.delete("/{image_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_image(image_id: int, db: Session = Depends(get_db)):
    image = db.get(Image, image_id)
    if not image:
        raise HTTPException(404, "Image not found")
    try:
        storage.delete(image.object_key)
    except STORAGE_ERRORS:
        log.exception("Object storage delete failed")
        raise HTTPException(502, "Image storage is unavailable")
    db.delete(image)
    db.commit()
