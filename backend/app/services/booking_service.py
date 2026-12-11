"""Booking logic: every business rule about tickets and seats lives here."""
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.errors import ForbiddenError, NotFoundError, ValidationError
from app.models import Booking, BookingStatus, Event, User, utc_now
from app.services.event_service import get_event


def _change_seats(db: Session, event: Event, delta: int) -> bool:
    """Adjust seats in a single UPDATE. The guard stops seats going below zero,
    so two concurrent bookings can never oversell an event."""
    result = db.execute(
        update(Event)
        .where(Event.id == event.id, Event.seats_available + delta >= 0)
        .values(seats_available=Event.seats_available + delta)
    )
    return result.rowcount == 1


def book_tickets(db: Session, user: User, event_id: int, tickets: int) -> Booking:
    event = get_event(db, event_id)
    if tickets < 1:
        raise ValidationError("Number of tickets must be at least 1")
    if event.has_started:
        raise ValidationError("This event has already started and cannot be booked")
    if not _change_seats(db, event, -tickets):
        db.rollback()
        db.refresh(event)
        raise ValidationError(f"Only {event.seats_available} seats available")

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=tickets,
        total_price=event.ticket_price * tickets,  # price is frozen at booking time
        status=BookingStatus.CONFIRMED,
    )
    db.add(booking)
    db.commit()
    db.refresh(booking)
    return booking


def add_seats(db: Session, event_id: int, seats: int) -> Event:
    event = get_event(db, event_id)
    if seats < 1:
        raise ValidationError("Number of seats to add must be at least 1")
    _change_seats(db, event, seats)
    db.commit()
    db.refresh(event)
    return event


def list_for_user(db: Session, user: User) -> list[Booking]:
    query = (select(Booking)
             .where(Booking.user_id == user.id)
             .order_by(Booking.booked_at.desc(), Booking.id.desc()))
    return list(db.scalars(query))


def _get_booking(db: Session, booking_id: int) -> Booking:
    booking = db.get(Booking, booking_id)
    if booking is None:
        raise NotFoundError("Booking not found")
    return booking


def cancel_booking(db: Session, user: User, booking_id: int) -> Booking:
    booking = _get_booking(db, booking_id)
    if booking.user_id != user.id:
        raise ForbiddenError("You can only cancel your own bookings")
    if booking.status == BookingStatus.CANCELLED:
        raise ValidationError("Booking is already cancelled")
    if booking.event.has_started:
        raise ValidationError("Bookings cannot be cancelled after the event has started")

    booking.status = BookingStatus.CANCELLED
    booking.cancelled_at = utc_now()
    _change_seats(db, booking.event, booking.tickets)
    db.commit()
    db.refresh(booking)
    return booking
