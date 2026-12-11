"""Adding events: admin only, unique code, valid fields."""


class TestCreateEvent:
    def test_admin_can_add_an_event(self, client, admin_headers, event_payload):
        response = client.post("/api/events", json=event_payload(), headers=admin_headers)

        assert response.status_code == 201
        body = response.json()
        assert body["id"]
        assert body["code"] == "CONCERT-001"
        assert body["category"] == "concert"
        assert body["ticket_price"] == "1500.00"
        assert body["seats_available"] == 100

    def test_requires_authentication(self, client, event_payload):
        response = client.post("/api/events", json=event_payload())

        assert response.status_code == 401

    def test_regular_users_cannot_add_events(self, client, user_headers, event_payload):
        response = client.post("/api/events", json=event_payload(), headers=user_headers)

        assert response.status_code == 403
        assert response.json()["detail"] == "Admin access required"

    def test_rejects_a_duplicate_event_code(self, client, admin_headers, event_payload, create_event):
        create_event(code="CONCERT-001")

        response = client.post(
            "/api/events", json=event_payload(code="CONCERT-001", name="Another"), headers=admin_headers
        )

        assert response.status_code == 409
        assert response.json()["detail"] == "Event code 'CONCERT-001' already exists"

    def test_event_codes_are_compared_case_insensitively(self, client, admin_headers, event_payload, create_event):
        create_event(code="CONCERT-001")

        response = client.post("/api/events", json=event_payload(code="concert-001"), headers=admin_headers)

        assert response.status_code == 409

    def test_rejects_an_unknown_category(self, client, admin_headers, event_payload):
        response = client.post("/api/events", json=event_payload(category="party"), headers=admin_headers)

        assert response.status_code == 422

    def test_rejects_a_negative_price(self, client, admin_headers, event_payload):
        response = client.post("/api/events", json=event_payload(ticket_price="-1"), headers=admin_headers)

        assert response.status_code == 422

    def test_rejects_negative_seats(self, client, admin_headers, event_payload):
        response = client.post("/api/events", json=event_payload(seats_available=-5), headers=admin_headers)

        assert response.status_code == 422

    def test_rejects_missing_required_fields(self, client, admin_headers):
        response = client.post("/api/events", json={"name": "Incomplete"}, headers=admin_headers)

        assert response.status_code == 422
