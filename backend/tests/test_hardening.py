from pathlib import Path
import sys

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app

client = TestClient(app)


def test_health_reports_database_and_ml_status() -> None:
    resp = client.get("/health")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"
    assert isinstance(body["ml_model_loaded"], bool)
    assert body["version"] == "1.0.0"


def test_security_and_request_id_headers_present() -> None:
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.headers.get("X-Request-ID")
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "DENY"
    assert resp.headers.get("Referrer-Policy") == "strict-origin-when-cross-origin"
    assert "camera=()" in resp.headers.get("Permissions-Policy", "")


def test_invalid_route_returns_clean_404_json() -> None:
    resp = client.get("/api/does-not-exist-route")
    assert resp.status_code == 404
    assert resp.headers.get("X-Request-ID")
    assert "detail" in resp.json()
