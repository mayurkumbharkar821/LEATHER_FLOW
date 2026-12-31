from pathlib import Path
import sys
import uuid

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


def test_health_endpoint_connects_to_neon() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"
    assert body["version"] == "1.0.0"
    assert isinstance(body["ml_model_loaded"], bool)


def test_register_login_me_and_rbac_flow() -> None:
    test_email = f"pytest-buyer-{uuid.uuid4().hex[:10]}@leatherflow.trade"
    test_password = "TestPassword!23"

    try:
        # Register new buyer
        reg_resp = client.post(
            "/api/auth/register",
            json={
                "full_name": "Pytest Buyer",
                "email": test_email,
                "password": test_password,
                "role": "buyer",
                "company_name": "Test Importers LLC",
                "country_code": "us",
                "preferred_currency": "usd",
            },
        )
        assert reg_resp.status_code == 201, reg_resp.text
        reg_data = reg_resp.json()
        assert reg_data["token_type"] == "bearer"
        assert reg_data["user"]["email"] == test_email
        assert reg_data["user"]["role"] == "buyer"
        assert reg_data["user"]["country_code"] == "US"
        assert reg_data["user"]["preferred_currency"] == "USD"
        assert "password_hash" not in reg_data["user"]

        # Duplicate registration returns 409
        dup_resp = client.post(
            "/api/auth/register",
            json={
                "full_name": "Pytest Buyer",
                "email": test_email,
                "password": test_password,
                "role": "buyer",
                "country_code": "US",
                "preferred_currency": "USD",
            },
        )
        assert dup_resp.status_code == 409

        # Login with registered buyer
        login_resp = client.post(
            "/api/auth/login",
            json={"email": test_email, "password": test_password},
        )
        assert login_resp.status_code == 200, login_resp.text
        buyer_token = login_resp.json()["access_token"]

        # Protected /me endpoint returns buyer profile
        me_resp = client.get(
            "/api/auth/me",
            headers={"Authorization": f"Bearer {buyer_token}"},
        )
        assert me_resp.status_code == 200
        assert me_resp.json()["email"] == test_email
        assert "password_hash" not in me_resp.json()

        # Buyer calling seller-check returns 403 Forbidden
        buyer_seller_resp = client.get(
            "/api/auth/seller-check",
            headers={"Authorization": f"Bearer {buyer_token}"},
        )
        assert buyer_seller_resp.status_code == 403
    finally:
        # Clean up temporary test buyer from Neon
        with SessionLocal() as db:
            db.query(User).filter(User.email == test_email).delete()
            db.commit()


def test_seeded_seller_can_access_seller_check() -> None:
    login_resp = client.post(
        "/api/auth/login",
        json={"email": "exports@kanpurheritage.in", "password": "Leather@123"},
    )
    assert login_resp.status_code == 200, login_resp.text
    seller_token = login_resp.json()["access_token"]
    assert login_resp.json()["user"]["role"] == "seller"

    seller_check_resp = client.get(
        "/api/auth/seller-check",
        headers={"Authorization": f"Bearer {seller_token}"},
    )
    assert seller_check_resp.status_code == 200
    assert seller_check_resp.json()["status"] == "authorized"
