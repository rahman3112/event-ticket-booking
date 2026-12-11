"""Shared fixtures: each test gets a fresh SQLite database file and an API client."""
import os

# Cheap password hashing keeps the suite fast; production uses the default cost.
os.environ.setdefault("BCRYPT_ROUNDS", "4")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db, make_engine
from app.main import app


@pytest.fixture()
def db_session(tmp_path):
    engine = make_engine(f"sqlite:///{tmp_path / 'test.db'}")
    Base.metadata.create_all(bind=engine)
    TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        engine.dispose()


@pytest.fixture()
def client(db_session):
    app.dependency_overrides[get_db] = lambda: db_session
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


# --- users and auth ---------------------------------------------------------
from datetime import datetime, timedelta, timezone  # noqa: E402

from app.schemas import UserCreate  # noqa: E402
from app.services.user_service import register_user  # noqa: E402


def _token_for(client, db_session, email, *, is_admin):
    register_user(
        db_session, UserCreate(name=email.split("@")[0], email=email, password="secret123"),
        is_admin=is_admin,
    )
    token = client.post("/api/auth/login", json={"email": email, "password": "secret123"})
    return {"Authorization": f"Bearer {token.json()['access_token']}"}


@pytest.fixture()
def user_headers(client, db_session):
    return _token_for(client, db_session, "user@example.com", is_admin=False)


@pytest.fixture()
def other_user_headers(client, db_session):
    return _token_for(client, db_session, "other@example.com", is_admin=False)


@pytest.fixture()
def admin_headers(client, db_session):
    return _token_for(client, db_session, "admin@example.com", is_admin=True)


def future(days=10):
    return (datetime.now(timezone.utc) + timedelta(days=days)).replace(microsecond=0).isoformat()


@pytest.fixture()
def event_payload():
    def make(**overrides):
        payload = {
            "code": "CONCERT-001",
            "name": "Arijit Singh Live",
            "venue": "GMC Balayogi Stadium, Hyderabad",
            "category": "concert",
            "starts_at": future(),
            "ticket_price": "1500.00",
            "seats_available": 100,
        }
        payload.update(overrides)
        return payload

    return make


@pytest.fixture()
def create_event(client, admin_headers, event_payload):
    def make(**overrides):
        response = client.post("/api/events", json=event_payload(**overrides), headers=admin_headers)
        assert response.status_code == 201, response.text
        return response.json()

    return make
