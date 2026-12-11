"""Booking tickets and adding seats."""
from datetime import datetime, timedelta, timezone

import pytest

from app.models import Event


def seats_left(client, headers, event_id):
    events = {e["id"]: e for e in client.get("/api/events", headers=headers).json()}
    return events[event_id]["seats_available"]


class TestBookTickets:
    def test_books_tickets_and_reduces_seats(self, client, user_headers, create_event):
        event = create_event(seats_available=100, ticket_price="1500.00")

        response = client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers)

        assert response.status_code == 201
        booking = response.json()
        assert booking["tickets"] == 2
        assert booking["total_price"] == "3000.00"
        assert booking["status"] == "confirmed"
        assert booking["booked_at"]
        assert booking["event"]["id"] == event["id"]
        assert seats_left(client, user_headers, event["id"]) == 98

    def test_can_book_every_remaining_seat(self, client, user_headers, create_event):
        event = create_event(seats_available=3)

        response = client.post(f"/api/events/{event['id']}/book", json={"tickets": 3}, headers=user_headers)

        assert response.status_code == 201
        assert seats_left(client, user_headers, event["id"]) == 0

    @pytest.mark.parametrize("tickets", [0, -2])
    def test_rejects_fewer_than_one_ticket_without_changing_seats(self, client, user_headers, create_event, tickets):
        event = create_event(seats_available=10)

        response = client.post(f"/api/events/{event['id']}/book", json={"tickets": tickets}, headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "Number of tickets must be at least 1"
        assert seats_left(client, user_headers, event["id"]) == 10

    @pytest.mark.parametrize("tickets", [1.5, "two", None])
    def test_rejects_non_whole_ticket_numbers(self, client, user_headers, create_event, tickets):
        event = create_event(seats_available=10)

        response = client.post(f"/api/events/{event['id']}/book", json={"tickets": tickets}, headers=user_headers)

        assert response.status_code == 422
        assert seats_left(client, user_headers, event["id"]) == 10

    def test_rejects_more_tickets_than_seats_without_changing_seats(self, client, user_headers, create_event):
        event = create_event(seats_available=5)

        response = client.post(f"/api/events/{event['id']}/book", json={"tickets": 6}, headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "Only 5 seats available"
        assert seats_left(client, user_headers, event["id"]) == 5

    def test_rejects_booking_a_sold_out_event(self, client, user_headers, create_event):
        event = create_event(seats_available=0)

        response = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "Only 0 seats available"

    def test_rejects_booking_an_event_that_has_started(self, client, user_headers, db_session):
        past = Event(code="OLD", name="Old", venue="Hall", category="theatre",
                     starts_at=(datetime.now(timezone.utc) - timedelta(hours=1)).replace(tzinfo=None),
                     ticket_price=100, seats_available=10)
        db_session.add(past)
        db_session.commit()

        response = client.post(f"/api/events/{past.id}/book", json={"tickets": 1}, headers=user_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "This event has already started and cannot be booked"
        db_session.refresh(past)
        assert past.seats_available == 10

    def test_total_uses_the_price_at_the_time_of_booking(self, client, user_headers, admin_headers, create_event):
        event = create_event(ticket_price="1000.00")
        booking = client.post(f"/api/events/{event['id']}/book", json={"tickets": 2}, headers=user_headers).json()

        client.put(f"/api/events/{event['id']}", json={"ticket_price": "5000.00"}, headers=admin_headers)

        mine = client.get("/api/bookings/me", headers=user_headers).json()
        assert booking["total_price"] == "2000.00"
        assert mine[0]["total_price"] == "2000.00"

    def test_returns_404_for_an_unknown_event(self, client, user_headers):
        response = client.post("/api/events/999/book", json={"tickets": 1}, headers=user_headers)

        assert response.status_code == 404

    def test_requires_authentication(self, client, create_event):
        event = create_event()

        assert client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}).status_code == 401


class TestAddSeats:
    def test_admin_can_add_seats(self, client, admin_headers, create_event):
        event = create_event(seats_available=10)

        response = client.post(f"/api/events/{event['id']}/add-seats", json={"seats": 50}, headers=admin_headers)

        assert response.status_code == 200
        assert response.json()["seats_available"] == 60

    def test_regular_users_cannot_add_seats(self, client, user_headers, create_event):
        event = create_event()

        response = client.post(f"/api/events/{event['id']}/add-seats", json={"seats": 5}, headers=user_headers)

        assert response.status_code == 403

    @pytest.mark.parametrize("seats", [0, -10])
    def test_rejects_adding_fewer_than_one_seat(self, client, admin_headers, create_event, seats):
        event = create_event(seats_available=10)

        response = client.post(f"/api/events/{event['id']}/add-seats", json={"seats": seats}, headers=admin_headers)

        assert response.status_code == 400
        assert response.json()["detail"] == "Number of seats to add must be at least 1"

    def test_returns_404_for_an_unknown_event(self, client, admin_headers):
        response = client.post("/api/events/999/add-seats", json={"seats": 5}, headers=admin_headers)

        assert response.status_code == 404
