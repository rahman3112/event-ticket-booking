"""Booking logic: every business rule about tickets and seats lives here."""
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.errors import ForbiddenError, NotFoundError, ValidationError
from app.models import Booking, Event, User, utc_now
from app.services.event_service import get_event


def book_tickets(db: Session, user: User, event_id: int, tickets: int) -> Booking:
    event = get_event(db, event_id)
    if tickets < 1:
        raise ValidationError("Number of tickets must be at least 1")
    if event.starts_at <= utc_now():
        raise ValidationError("This event has already started and cannot be booked")

    # Decrement atomically so two simultaneous bookings can never oversell the event.
    result = db.execute(
        update(Event)
        .where(Event.id == event.id, Event.seats_available >= tickets)
        .values(seats_available=Event.seats_available - tickets)
    )
    if result.rowcount == 0:
        db.rollback()
        db.refresh(event)
        raise ValidationError(f"Only {event.seats_available} seats available")

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price=event.ticket_price * tickets,
        status="confirmed",
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    event = get_event(db, event_id)
    if seats < 1:
        raise ValidationError("Number of seats to add must be at least 1")
    db.execute(update(Event).where(Event.id == event.id)
               .values(seats_available=Event.seats_available + seats))
    db.commit()
    db.refresh(event)
    return event


def list_for_user(db: Session, user: User) -> list[Booking]:
    return list(db.scalars(
        select(Booking).where(Booking.user_id == user.id).order_by(Booking.booked_at.desc(), Booking.id.desc())
    ))


def cancel_booking(db: Session, user: User, booking_id: int) -> Booking:
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise NotFoundError("Booking not found")
    if booking.user_id != user.id:
        raise ForbiddenError("You can only cancel your own bookings")
    if booking.status == "cancelled":
        raise ValidationError("Booking is already cancelled")
    if booking.event.starts_at <= utc_now():
        raise ValidationError("Bookings cannot be cancelled after the event has started")

    booking.status = "cancelled"
    booking.cancelled_at = utc_now()
    db.execute(update(Event).where(Event.id == booking.event_id)
               .values(seats_available=Event.seats_available + booking.tickets))
    db.commit()
    db.refresh(booking)
    return booking
