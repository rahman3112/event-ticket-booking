"""Event management logic."""
from sqlalchemy import delete, exists, select
from sqlalchemy.orm import Session

from app.errors import ConflictError, NotFoundError, ValidationError
from app.models import Booking, BookingStatus, Event, utc_now
from app.schemas import EventCreate, EventSearch, EventUpdate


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


def get_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise NotFoundError("Event not found")
    return event


def update_event(db: Session, event_id: int, data: EventUpdate) -> Event:
    event = get_event(db, event_id)
    changes = data.model_dump(exclude_unset=True, exclude_none=True)
    if "code" in changes:
        _ensure_code_is_free(db, changes["code"], ignore_id=event.id)
    for field, value in changes.items():
        setattr(event, field, value.value if field == "category" else value)
    db.commit()
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    event = get_event(db, event_id)
    has_confirmed = db.scalar(select(exists().where(
        Booking.event_id == event.id, Booking.status == BookingStatus.CONFIRMED)))
    if has_confirmed:
        raise ConflictError("Cannot delete an event with confirmed bookings")
    db.execute(delete(Booking).where(Booking.event_id == event.id))
    db.delete(event)
    db.commit()
