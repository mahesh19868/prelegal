def test_signin_accepts_any_credentials_and_upserts_user(client, fake_db):
    response = client.post("/api/auth/signin", json={"email": "ada@example.com", "password": "anything"})

    assert response.status_code == 200
    assert response.json() == {"id": "00000000-0000-0000-0000-000000000001", "email": "ada@example.com"}
    assert fake_db.upserts == [("users", {"email": "ada@example.com"}, "email")]


def test_signin_does_not_store_password(client, fake_db):
    client.post("/api/auth/signin", json={"email": "ada@example.com", "password": "secret"})

    _, row, _ = fake_db.upserts[0]
    assert "password" not in row


def test_signin_rejects_invalid_email(client, fake_db):
    response = client.post("/api/auth/signin", json={"email": "not-an-email", "password": "x"})

    assert response.status_code == 422
    assert fake_db.upserts == []


def test_signin_lowercases_email(client, fake_db):
    response = client.post("/api/auth/signin", json={"email": "Ada@Example.COM", "password": "x"})

    assert response.json()["email"] == "ada@example.com"
    assert fake_db.upserts[0][1] == {"email": "ada@example.com"}
