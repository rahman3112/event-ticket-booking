"""Event management logic."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import ConflictError
from app.models import Event
from app.schemas import EventCreate


def _ensure_code_is_free(db: Session, code: str, *, ignore_id: int | None = None) -> None:
    existing = db.scalar(select(Event).where(Event.code == code))
    if existing is not None and existing.id != ignore_id:
        raise ConflictError(f"Event code '{code}' already exists")


def create_event(db: Session, data: EventCreate) -> Event:
    _ensure_code_is_free(db, data.code)
    event = Event(**data.model_dump())
    db.add(event)
    db.commit()
    db.refresh(event)
    return event
