"""Event endpoints."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import get_current_user, require_admin
from app.schemas import EventCreate, EventOut, EventSearch
from app.services import event_service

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
