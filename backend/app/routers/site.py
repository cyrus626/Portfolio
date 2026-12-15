from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SiteSettings
from ..schemas import SettingsIn
from ..security import require_admin

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("", response_model=SettingsIn)
def read_site_settings(db: Session = Depends(get_db)):
    row = db.get(SiteSettings, 1)
    return SettingsIn(**(row.data or {})) if row else SettingsIn()


@router.put("", response_model=SettingsIn, dependencies=[Depends(require_admin)])
def update_site_settings(body: SettingsIn, db: Session = Depends(get_db)):
    row = db.get(SiteSettings, 1)
    if not row:
        row = SiteSettings(id=1)
        db.add(row)
    row.data = body.model_dump()
    db.commit()
    return body
