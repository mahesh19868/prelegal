def test_serves_frontend_index(client):
    response = client.get("/")
    assert response.status_code == 200
    assert "home" in response.text


def test_serves_login_page(client):
    response = client.get("/login/")
    assert response.status_code == 200
    assert "login" in response.text


def test_login_without_trailing_slash_redirects(client):
    response = client.get("/login", follow_redirects=False)
    assert response.status_code in (307, 308)
    assert response.headers["location"].endswith("/login/")


def test_api_routes_take_precedence_over_static(client):
    assert client.get("/api/health").json() == {"status": "ok"}
