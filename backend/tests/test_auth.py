"""Registration and login behaviour."""


def register(client, email="asha@example.com", password="secret123", name="Asha"):
    return client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password},
    )


class TestRegister:
    def test_registers_a_new_user_without_exposing_the_password(self, client):
        response = register(client)

        assert response.status_code == 201
        body = response.json()
        assert body["email"] == "asha@example.com"
        assert body["name"] == "Asha"
        assert body["is_admin"] is False
        assert "password" not in body
        assert "hashed_password" not in body

    def test_rejects_a_duplicate_email(self, client):
        register(client)

        response = register(client)

        assert response.status_code == 409
        assert response.json()["detail"] == "Email is already registered"

    def test_treats_emails_case_insensitively(self, client):
        register(client, email="Asha@Example.com")

        response = register(client, email="asha@example.com")

        assert response.status_code == 409

    def test_rejects_a_short_password(self, client):
        response = register(client, password="123")

        assert response.status_code == 422

    def test_rejects_an_invalid_email(self, client):
        response = register(client, email="not-an-email")

        assert response.status_code == 422
