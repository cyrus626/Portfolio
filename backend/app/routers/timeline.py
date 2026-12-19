"""Experience and Education share the same shape, so one factory builds both routers."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Education, Experience
from ..schemas import EducationIn, EducationOut, ExperienceIn, ExperienceOut
from ..security import require_admin


def make_router(prefix: str, Model, In, Out) -> APIRouter:
    router = APIRouter(prefix=prefix, tags=[prefix.strip("/")])

    @router.get("", response_model=list[Out])
    def list_items(db: Session = Depends(get_db)):
        # current entries first, then newest start date first
        stmt = select(Model).order_by(Model.is_current.desc(), Model.start_date.desc(), Model.id.desc())
        return db.scalars(stmt).all()

    @router.post("", response_model=Out, status_code=201, dependencies=[Depends(require_admin)])
    def create_item(body: In, db: Session = Depends(get_db)):
        item = Model(**body.model_dump())
        db.add(item)
        db.commit()
        db.refresh(item)
        return item

    @router.put("/{item_id}", response_model=Out, dependencies=[Depends(require_admin)])
    def update_item(item_id: int, body: In, db: Session = Depends(get_db)):
        item = db.get(Model, item_id)
        if not item:
            raise HTTPException(404, "Not found")
        for key, value in body.model_dump().items():
            setattr(item, key, value)
        db.commit()
        db.refresh(item)
        return item

    @router.delete("/{item_id}", status_code=204, dependencies=[Depends(require_admin)])
    def delete_item(item_id: int, db: Session = Depends(get_db)):
        item = db.get(Model, item_id)
        if not item:
            raise HTTPException(404, "Not found")
        db.delete(item)
        db.commit()

    return router


experience_router = make_router("/experience", Experience, ExperienceIn, ExperienceOut)
education_router = make_router("/education", Education, EducationIn, EducationOut)
