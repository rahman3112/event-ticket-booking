"""Event endpoints."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_admin
from app.models import User
from app.schemas import (
    AddSeatsRequest,
    BookingOut,
    BookingRequest,
    EventCreate,
    EventOut,
    EventSearch,
    EventUpdate,
)
from app.services import booking_service, event_service

router = APIRouter(prefix="/api/events", tags=["events"], dependencies=[Depends(get_current_user)])


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_admin)])
def add_event(data: EventCreate, db: Session = Depends(get_db)):
    return event_service.create_event(db, data)


@router.get("", response_model=list[EventOut])
def list_events(db: Session = Depends(get_db)):
    return event_service.list_upcoming(db)


@router.get("/search", response_model=list[EventOut])
def search_events(criteria: EventSearch = Depends(), db: Session = Depends(get_db)):
    return event_service.search(db, criteria)


@router.put("/{event_id}", response_model=EventOut, dependencies=[Depends(require_admin)])
def update_event(event_id: int, data: EventUpdate, db: Session = Depends(get_db)):
    return event_service.update_event(db, event_id, data)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT,
               dependencies=[Depends(require_admin)])
def delete_event(event_id: int, db: Session = Depends(get_db)):
    event_service.delete_event(db, event_id)


@router.post("/{event_id}/book", response_model=BookingOut, status_code=status.HTTP_201_CREATED)
def book(event_id: int, data: BookingRequest, user: User = Depends(get_current_user),
         db: Session = Depends(get_db)):
    return booking_service.book_tickets(db, user, event_id, data.tickets)


@router.post("/{event_id}/add-seats", response_model=EventOut, dependencies=[Depends(require_admin)])
def add_seats(event_id: int, data: AddSeatsRequest, db: Session = Depends(get_db)):
    return booking_service.add_seats(db, event_id, data.seats)
