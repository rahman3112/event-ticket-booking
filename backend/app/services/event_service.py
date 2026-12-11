"""Event management logic."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import ConflictError, ValidationError
from app.models import Event, utc_now
from app.schemas import EventCreate, EventSearch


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


def _upcoming():
    return select(Event).where(Event.starts_at > utc_now()).order_by(Event.starts_at, Event.id)


def list_upcoming(db: Session) -> list[Event]:
    return list(db.scalars(_upcoming()))


def search(db: Session, criteria: EventSearch) -> list[Event]:
    if (criteria.min_price is not None and criteria.max_price is not None
            and criteria.min_price > criteria.max_price):
        raise ValidationError("min_price cannot be greater than max_price")
    query = _upcoming()
    if criteria.name:
        query = query.where(Event.name.ilike(f"%{criteria.name.strip()}%"))
    if criteria.venue:
        query = query.where(Event.venue.ilike(f"%{criteria.venue.strip()}%"))
    if criteria.category:
        query = query.where(Event.category == criteria.category.value)
    if criteria.date_from:
        query = query.where(Event.starts_at >= criteria.date_from)
    if criteria.date_to:
        query = query.where(Event.starts_at <= criteria.date_to)
    if criteria.min_price is not None:
        query = query.where(Event.ticket_price >= criteria.min_price)
    if criteria.max_price is not None:
        query = query.where(Event.ticket_price <= criteria.max_price)
    return list(db.scalars(query))
