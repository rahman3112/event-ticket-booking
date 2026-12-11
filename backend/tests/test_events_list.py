"""Listing upcoming events and searching them."""
from datetime import datetime, timedelta, timezone

from app.models import Event


def add_past_event(db_session, code="PAST-001"):
    db_session.add(Event(
        code=code, name="Yesterday's Gig", venue="Old Hall", category="concert",
        starts_at=(datetime.now(timezone.utc) - timedelta(days=1)).replace(tzinfo=None),
        ticket_price=100, seats_available=10,
    ))
    db_session.commit()


class TestListEvents:
    def test_requires_authentication(self, client):
        assert client.get("/api/events").status_code == 401

    def test_lists_upcoming_events_soonest_first(self, client, user_headers, create_event):
        from tests.conftest import future
        create_event(code="LATER", starts_at=future(days=30))
        create_event(code="SOONER", starts_at=future(days=2))

        response = client.get("/api/events", headers=user_headers)

        assert response.status_code == 200
        assert [e["code"] for e in response.json()] == ["SOONER", "LATER"]

    def test_hides_events_that_have_already_started(self, client, user_headers, db_session, create_event):
        create_event(code="UPCOMING")
        add_past_event(db_session)

        response = client.get("/api/events", headers=user_headers)

        assert [e["code"] for e in response.json()] == ["UPCOMING"]


class TestSearchEvents:
    def _seed(self, create_event):
        from tests.conftest import future
        create_event(code="ROCK", name="Rock Night", venue="Hitex Arena", category="concert",
                     ticket_price="800.00", starts_at=future(days=5))
        create_event(code="PYCON", name="PyCon India", venue="HICC Hyderabad", category="conference",
                     ticket_price="2500.00", starts_at=future(days=20))
        create_event(code="IPL", name="IPL Final", venue="Uppal Stadium", category="sports",
                     ticket_price="3000.00", starts_at=future(days=40))

    def _codes(self, client, headers, **params):
        response = client.get("/api/events/search", params=params, headers=headers)
        assert response.status_code == 200, response.text
        return sorted(e["code"] for e in response.json())

    def test_searches_by_partial_name_case_insensitively(self, client, user_headers, create_event):
        self._seed(create_event)
        assert self._codes(client, user_headers, name="pycon") == ["PYCON"]

    def test_searches_by_venue(self, client, user_headers, create_event):
        self._seed(create_event)
        assert self._codes(client, user_headers, venue="stadium") == ["IPL"]

    def test_filters_by_category(self, client, user_headers, create_event):
        self._seed(create_event)
        assert self._codes(client, user_headers, category="concert") == ["ROCK"]

    def test_filters_by_date_range(self, client, user_headers, create_event):
        from tests.conftest import future
        self._seed(create_event)
        assert self._codes(client, user_headers, date_from=future(days=10), date_to=future(days=30)) == ["PYCON"]

    def test_filters_by_price_range(self, client, user_headers, create_event):
        self._seed(create_event)
        assert self._codes(client, user_headers, min_price="1000", max_price="2600") == ["PYCON"]

    def test_combines_filters(self, client, user_headers, create_event):
        self._seed(create_event)
        assert self._codes(client, user_headers, category="sports", max_price="1000") == []

    def test_never_returns_past_events(self, client, user_headers, db_session, create_event):
        self._seed(create_event)
        add_past_event(db_session)
        assert "PAST-001" not in self._codes(client, user_headers, category="concert")

    def test_rejects_a_price_range_where_min_exceeds_max(self, client, user_headers):
        response = client.get("/api/events/search", params={"min_price": "500", "max_price": "100"},
                              headers=user_headers)
        assert response.status_code == 400
        assert response.json()["detail"] == "min_price cannot be greater than max_price"

    def test_requires_authentication(self, client):
        assert client.get("/api/events/search").status_code == 401
