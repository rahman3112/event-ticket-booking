"""Seeding the first admin account from configuration."""
from app.models import User
from app.security import verify_password
from app.services.user_service import ensure_admin


def test_creates_an_admin_when_none_exists(db_session):
    admin = ensure_admin(db_session, "Admin@Example.com", "s3cret-pass")

    assert admin.is_admin
    assert admin.email == "admin@example.com"
    assert verify_password("s3cret-pass", admin.hashed_password)


def test_is_idempotent(db_session):
    ensure_admin(db_session, "admin@example.com", "s3cret-pass")
    ensure_admin(db_session, "admin@example.com", "s3cret-pass")

    assert db_session.query(User).count() == 1


def test_promotes_an_existing_user(client, db_session):
    client.post("/api/auth/register", json={"name": "Asha", "email": "asha@example.com", "password": "secret1"})

    admin = ensure_admin(db_session, "asha@example.com", "ignored-pass")

    assert admin.is_admin
    assert verify_password("secret1", admin.hashed_password)


def test_does_nothing_without_credentials(db_session):
    assert ensure_admin(db_session, "", "") is None
    assert db_session.query(User).count() == 0
