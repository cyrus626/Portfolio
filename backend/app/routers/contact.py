from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Message
from ..ratelimit import limiter
from ..schemas import ContactIn, MessageOut
from ..security import require_admin

router = APIRouter(prefix="/contact", tags=["contact"])


@router.post("", status_code=201)
@limiter.limit("3/hour")
def send_message(request: Request, body: ContactIn, db: Session = Depends(get_db)):
    db.add(Message(name=body.name, email=str(body.email), message=body.message))
    db.commit()
    return {"ok": True}


@router.get("", response_model=list[MessageOut], dependencies=[Depends(require_admin)])
def list_messages(db: Session = Depends(get_db)):
    return db.scalars(select(Message).order_by(Message.created_at.desc())).all()


@router.delete("/{message_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_message(message_id: int, db: Session = Depends(get_db)):
    msg = db.get(Message, message_id)
    if not msg:
        raise HTTPException(404, "Message not found")
    db.delete(msg)
    db.commit()
