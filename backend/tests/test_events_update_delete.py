"""Updating and deleting events (admin only)."""


class TestUpdateEvent:
    def test_admin_can_update_event_details(self, client, admin_headers, create_event):
        event = create_event()

        response = client.put(f"/api/events/{event['id']}",
                              json={"name": "Arijit Singh Live - Day 2", "ticket_price": "1800.00"},
                              headers=admin_headers)

        assert response.status_code == 200
        body = response.json()
        assert body["name"] == "Arijit Singh Live - Day 2"
        assert body["ticket_price"] == "1800.00"
        assert body["venue"] == event["venue"]

    def test_regular_users_cannot_update(self, client, user_headers, create_event):
        event = create_event()

        response = client.put(f"/api/events/{event['id']}", json={"name": "Hacked"}, headers=user_headers)

        assert response.status_code == 403

    def test_rejects_changing_to_a_code_that_another_event_uses(self, client, admin_headers, create_event):
        create_event(code="TAKEN")
        event = create_event(code="MINE")

        response = client.put(f"/api/events/{event['id']}", json={"code": "taken"}, headers=admin_headers)

        assert response.status_code == 409
        assert response.json()["detail"] == "Event code 'TAKEN' already exists"

    def test_allows_keeping_the_same_code(self, client, admin_headers, create_event):
        event = create_event(code="MINE")

        response = client.put(f"/api/events/{event['id']}", json={"code": "MINE", "name": "Renamed"},
                              headers=admin_headers)

        assert response.status_code == 200

    def test_returns_404_for_an_unknown_event(self, client, admin_headers):
        response = client.put("/api/events/999", json={"name": "Ghost"}, headers=admin_headers)

        assert response.status_code == 404
        assert response.json()["detail"] == "Event not found"

    def test_rejects_invalid_values(self, client, admin_headers, create_event):
        event = create_event()

        response = client.put(f"/api/events/{event['id']}", json={"seats_available": -1}, headers=admin_headers)

        assert response.status_code == 422


class TestDeleteEvent:
    def test_admin_can_delete_an_event(self, client, admin_headers, user_headers, create_event):
        event = create_event()

        response = client.delete(f"/api/events/{event['id']}", headers=admin_headers)

        assert response.status_code == 204
        assert client.get("/api/events", headers=user_headers).json() == []

    def test_regular_users_cannot_delete(self, client, user_headers, create_event):
        event = create_event()

        response = client.delete(f"/api/events/{event['id']}", headers=user_headers)

        assert response.status_code == 403

    def test_returns_404_for_an_unknown_event(self, client, admin_headers):
        response = client.delete("/api/events/999", headers=admin_headers)

        assert response.status_code == 404
