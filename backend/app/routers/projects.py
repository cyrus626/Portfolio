from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Project
from ..schemas import ProjectCard, ProjectCreate, ProjectOut, ProjectUpdate
from ..security import require_admin

router = APIRouter(prefix="/projects", tags=["projects"])

NULLABLE_FIELDS = {"live_url", "github_url", "cover_image_id"}


@router.get("", response_model=list[ProjectCard])
def list_projects(db: Session = Depends(get_db)):
    stmt = select(Project).order_by(Project.sort_order, Project.created_at.desc())
    return db.scalars(stmt).all()


@router.get("/{slug}", response_model=ProjectOut)
def get_project(slug: str, db: Session = Depends(get_db)):
    project = db.scalar(select(Project).where(Project.slug == slug))
    if not project:
        raise HTTPException(404, "Project not found")
    return project


@router.post(
    "", response_model=ProjectOut, status_code=201, dependencies=[Depends(require_admin)]
)
def create_project(body: ProjectCreate, db: Session = Depends(get_db)):
    if db.scalar(select(Project.id).where(Project.slug == body.slug)):
        raise HTTPException(409, "A project with this slug already exists")
    project = Project(**body.model_dump())
    db.add(project)
    db.commit()
    db.refresh(project)
    return project


@router.put(
    "/{project_id}", response_model=ProjectOut, dependencies=[Depends(require_admin)]
)
def update_project(project_id: int, body: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(404, "Project not found")
    data = {
        k: v
        for k, v in body.model_dump(exclude_unset=True).items()
        if v is not None or k in NULLABLE_FIELDS
    }
    new_slug = data.get("slug")
    if new_slug and new_slug != project.slug:
        if db.scalar(select(Project.id).where(Project.slug == new_slug)):
            raise HTTPException(409, "A project with this slug already exists")
    for key, value in data.items():
        setattr(project, key, value)
    db.commit()
    db.refresh(project)
    return project


@router.delete("/{project_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.get(Project, project_id)
    if not project:
        raise HTTPException(404, "Project not found")
    db.delete(project)
    db.commit()
