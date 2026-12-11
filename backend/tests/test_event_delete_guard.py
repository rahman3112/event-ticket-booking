"""Deleting events must not silently drop people's confirmed bookings."""
from app.models import Booking


def test_cannot_delete_an_event_with_confirmed_bookings(client, admin_headers, user_headers, create_event):
    event = create_event()
    client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers)

    response = client.delete(f"/api/events/{event['id']}", headers=admin_headers)

    assert response.status_code == 409
    assert response.json()["detail"] == "Cannot delete an event with confirmed bookings"


def test_can_delete_an_event_whose_bookings_are_all_cancelled(client, admin_headers, user_headers,
                                                              create_event, db_session):
    event = create_event()
    booking = client.post(f"/api/events/{event['id']}/book", json={"tickets": 1}, headers=user_headers).json()
    client.post(f"/api/bookings/{booking['id']}/cancel", headers=user_headers)

    response = client.delete(f"/api/events/{event['id']}", headers=admin_headers)

    assert response.status_code == 204
    assert db_session.query(Booking).count() == 0
