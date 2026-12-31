from pathlib import Path
import sys

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.main import app

client = TestClient(app)


def _login(email: str, password: str = "Leather@123") -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def test_buyer_cannot_access_forecast() -> None:
    buyer_token = _login("buying@mercerandco.com")
    resp = client.get(
        "/api/forecast/restock",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert resp.status_code == 403


def test_seller_restock_and_product_forecast() -> None:
    seller_token = _login("exports@kanpurheritage.in")
    headers = {"Authorization": f"Bearer {seller_token}"}

    restock_resp = client.get("/api/forecast/restock", headers=headers)
    assert restock_resp.status_code == 200, restock_resp.text
    data = restock_resp.json()
    assert len(data["items"]) > 0
    assert (
        data["critical_count"] + data["warning_count"] + data["healthy_count"]
        == len(data["items"])
    )

    first = data["items"][0]
    assert first["recommended_restock_qty"] % 5 == 0
    assert first["forecast_30d_units"] >= 0
    assert first["urgency_level"] in ("critical", "warning", "healthy")

    detail_resp = client.get(
        f"/api/forecast/product/{first['product_id']}",
        headers=headers,
    )
    assert detail_resp.status_code == 200, detail_resp.text
    series = detail_resp.json()["series"]
    assert len(series) == 10  # 6 historical + 4 forecasted weeks
    assert any(pt["actual_units"] is not None for pt in series)
    assert any(pt["forecast_units"] is not None for pt in series)


def test_commercial_invoice_pdf_download_and_rbac() -> None:
    buyer_token = _login("buying@mercerandco.com")
    other_buyer_token = _login("einkauf@nordhaus-leder.de")
    seller_token = _login("exports@kanpurheritage.in")

    my_orders = client.get(
        "/api/orders/my",
        headers={"Authorization": f"Bearer {buyer_token}"},
    ).json()
    assert len(my_orders) > 0
    order_id = my_orders[0]["id"]

    # Buyer owning the order gets valid PDF
    pdf_resp = client.get(
        f"/api/orders/{order_id}/invoice.pdf",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert pdf_resp.status_code == 200, pdf_resp.text
    assert "application/pdf" in pdf_resp.headers.get("content-type", "")
    assert pdf_resp.content.startswith(b"%PDF-")
    assert len(pdf_resp.content) > 1000

    # Unrelated buyer gets 403 Forbidden
    forbidden_resp = client.get(
        f"/api/orders/{order_id}/invoice.pdf",
        headers={"Authorization": f"Bearer {other_buyer_token}"},
    )
    assert forbidden_resp.status_code == 403

    # Seller owning items in the order can download PDF (if any matching order exists)
    seller_orders = client.get(
        "/api/orders/seller/incoming",
        headers={"Authorization": f"Bearer {seller_token}"},
    ).json()
    if seller_orders:
        s_pdf = client.get(
            f"/api/orders/{seller_orders[0]['id']}/invoice.pdf",
            headers={"Authorization": f"Bearer {seller_token}"},
        )
        assert s_pdf.status_code == 200
        assert s_pdf.content.startswith(b"%PDF-")
