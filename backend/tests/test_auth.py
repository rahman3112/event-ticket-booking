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


class TestLogin:
    def test_returns_a_bearer_token_for_valid_credentials(self, client):
        register(client)

        response = client.post(
            "/api/auth/login", json={"email": "asha@example.com", "password": "secret123"}
        )

        assert response.status_code == 200
        body = response.json()
        assert body["token_type"] == "bearer"
        assert body["access_token"]
        assert body["user"]["email"] == "asha@example.com"

    def test_login_email_is_case_insensitive(self, client):
        register(client)

        response = client.post(
            "/api/auth/login", json={"email": "ASHA@example.com", "password": "secret123"}
        )

        assert response.status_code == 200

    def test_rejects_a_wrong_password(self, client):
        register(client)

        response = client.post(
            "/api/auth/login", json={"email": "asha@example.com", "password": "wrong-pass"}
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"

    def test_rejects_an_unknown_email_with_the_same_message(self, client):
        response = client.post(
            "/api/auth/login", json={"email": "nobody@example.com", "password": "secret123"}
        )

        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid email or password"


class TestCurrentUser:
    def test_returns_the_logged_in_user_for_a_valid_token(self, client):
        register(client)
        token = client.post(
            "/api/auth/login", json={"email": "asha@example.com", "password": "secret123"}
        ).json()["access_token"]

        response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})

        assert response.status_code == 200
        assert response.json()["email"] == "asha@example.com"

    def test_rejects_a_request_without_a_token(self, client):
        response = client.get("/api/auth/me")

        assert response.status_code == 401

    def test_rejects_a_tampered_token(self, client):
        response = client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.token"})

        assert response.status_code == 401
