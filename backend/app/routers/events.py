"""Event endpoints."""
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.deps import require_admin
from app.schemas import EventCreate, EventOut
from app.services import event_service

router = APIRouter(prefix="/api/events", tags=["events"])


@router.post("", response_model=EventOut, status_code=status.HTTP_201_CREATED,
             dependencies=[Depends(require_admin)])
def add_event(data: EventCreate, db: Session = Depends(get_db)):
    return event_service.create_event(db, data)
