from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Skill
from ..schemas import SkillIn, SkillOut
from ..security import require_admin

router = APIRouter(prefix="/skills", tags=["skills"])


@router.get("", response_model=list[SkillOut])
def list_skills(db: Session = Depends(get_db)):
    return db.scalars(select(Skill).order_by(Skill.category, Skill.sort_order, Skill.name)).all()


@router.post("", response_model=SkillOut, status_code=201, dependencies=[Depends(require_admin)])
def create_skill(body: SkillIn, db: Session = Depends(get_db)):
    skill = Skill(**body.model_dump())
    db.add(skill)
    db.commit()
    db.refresh(skill)
    return skill


@router.put("/{skill_id}", response_model=SkillOut, dependencies=[Depends(require_admin)])
def update_skill(skill_id: int, body: SkillIn, db: Session = Depends(get_db)):
    skill = db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(404, "Skill not found")
    for key, value in body.model_dump().items():
        setattr(skill, key, value)
    db.commit()
    db.refresh(skill)
    return skill


@router.delete("/{skill_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_skill(skill_id: int, db: Session = Depends(get_db)):
    skill = db.get(Skill, skill_id)
    if not skill:
        raise HTTPException(404, "Skill not found")
    db.delete(skill)
    db.commit()
