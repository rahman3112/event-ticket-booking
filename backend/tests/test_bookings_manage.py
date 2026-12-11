"""Listing and cancelling a user's own bookings."""
from datetime import datetime, timedelta

from app.models import Booking, Event, utc_now


def book(client, headers, event_id, tickets=2):
    response = client.post(f"/api/events/{event_id}/book", json={"tickets": tickets}, headers=headers)
    assert response.status_code == 201, response.text
    return response.json()


def seats_left(client, headers, event_id):
    events = {e["id"]: e for e in client.get("/api/events", headers=headers).json()}
    return events[event_id]["seats_available"]


class TestMyBookings:
    def test_lists_only_the_current_users_bookings(self, client, user_headers, other_user_headers, create_event):
        event = create_event()
        mine = book(client, user_headers, event["id"], 2)
        book(client, other_user_headers, event["id"], 3)

        response = client.get("/api/bookings/me", headers=user_headers)

        assert response.status_code == 200
        assert [b["id"] for b in response.json()] == [mine["id"]]

    def test_lists_newest_bookings_first_with_event_details(self, client, user_headers, create_event):
        first = book(client, user_headers, create_event(code="A")["id"])
        second = book(client, user_headers, create_event(code="B")["id"])

        bookings = client.get("/api/bookings/me", headers=user_headers).json()

        assert [b["id"] for b in bookings] == [second["id"], first["id"]]
        assert bookings[0]["event"]["code"] == "B"

    def test_is_empty_for_a_new_user(self, client, user_headers):
        assert client.get("/api/bookings/me", headers=user_headers).json() == []

    def test_requires_authentication(self, client):
        assert client.get("/api/bookings/me").status_code == 401


class TestCancelBooking:
    def test_owner_can_cancel_and_seats_are_returned(self, client, user_headers, create_event):
        event = create_event(seats_available=10)
        booking = book(client, user_headers, event["id"], 4)

        response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

        assert response.status_code == 200
        assert response.json()["status"] == "cancelled"
        assert response.json()["cancelled_at"]
        assert seats_left(client, user_headers, event["id"]) == 10

    def test_another_user_cannot_cancel_it(self, client, user_headers, other_user_headers, create_event):
        event = create_event(seats_available=10)
        booking = book(client, user_headers, event["id"], 4)

        response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=other_user_headers)

        assert response.status_code == 403
        assert response.json()["detail"] == "You can only cancel your own bookings"
        assert seats_left(client, user_headers, event["id"]) == 6

    def test_cannot_cancel_twice(self, client, user_headers, create_event):
        event = create_event(seats_available=10)
        booking = book(client, user_headers, event["id"], 4)
        client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

        response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "Booking is already cancelled"
        assert seats_left(client, user_headers, event["id"]) == 10

    def test_cannot_cancel_after_the_event_has_started(self, client, user_headers, create_event, db_session):
        event = create_event(seats_available=10)
        booking = book(client, user_headers, event["id"], 4)
        stored = db_session.get(Event, event["id"])
        stored.starts_at = utc_now() - timedelta(minutes=5)
        db_session.commit()

        response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "Bookings cannot be cancelled after the event has started"
        db_session.refresh(stored)
        assert stored.seats_available == 6
        assert db_session.get(Booking, booking["id"]).status == "confirmed"

    def test_returns_404_for_an_unknown_booking(self, client, user_headers):
        assert client.post("/api/bookings/999/cancel", headers=user_headers).status_code == 404

    def test_requires_authentication(self, client):
        assert client.post("/api/bookings/1/cancel").status_code == 401
