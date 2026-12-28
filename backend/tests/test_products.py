from decimal import Decimal
from pathlib import Path
import sys
import uuid

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import SessionLocal
from app.main import app
from app.models.product import Product

client = TestClient(app)


def _login(email: str, password: str = "Leather@123") -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def test_list_seeded_products_with_tiers() -> None:
    resp = client.get("/api/products")
    assert resp.status_code == 200, resp.text
    products = resp.json()
    assert len(products) >= 10
    weekender = next((p for p in products if p["sku"] == "LF-BG-101"), None)
    assert weekender is not None
    assert len(weekender["pricing_tiers"]) == 4


def test_price_quote_bulk_discount_and_eur_conversion() -> None:
    products = client.get("/api/products").json()
    weekender = next(p for p in products if p["sku"] == "LF-BG-101")
    pid = weekender["id"]

    q1 = client.get(f"/api/products/{pid}/price-quote?qty=1&currency=USD")
    q50 = client.get(f"/api/products/{pid}/price-quote?qty=50&currency=USD")
    q50_eur = client.get(f"/api/products/{pid}/price-quote?qty=50&currency=EUR")

    assert q1.status_code == 200
    assert q50.status_code == 200
    assert q50_eur.status_code == 200

    p1 = Decimal(q1.json()["unit_price_usd"])
    p50 = Decimal(q50.json()["unit_price_usd"])
    assert p50 < p1
    assert q50.json()["order_type"] == "B2B"

    eur_data = q50_eur.json()
    assert eur_data["currency_code"] == "EUR"
    expected_eur = (Decimal(eur_data["unit_price_usd"]) * Decimal(eur_data["fx_rate"])).quantize(
        Decimal("0.01")
    )
    assert Decimal(eur_data["unit_price_converted"]) == expected_eur


def test_buyer_cannot_create_product() -> None:
    buyer_token = _login("buying@mercerandco.com")
    resp = client.post(
        "/api/products",
        headers={"Authorization": f"Bearer {buyer_token}"},
        json={
            "sku": f"BUYER-{uuid.uuid4().hex[:6]}",
            "name": "Unauthorized Bag",
            "category": "bag",
            "hs_code": "4202.21",
            "weight_kg": 1.1,
            "moq": 5,
            "base_price_usd": 120.0,
            "stock_qty": 10,
            "pricing_tiers": [],
        },
    )
    assert resp.status_code == 403


def test_seller_create_update_and_soft_delete_product() -> None:
    seller_token = _login("exports@kanpurheritage.in")
    headers = {"Authorization": f"Bearer {seller_token}"}
    sku = f"TEST-{uuid.uuid4().hex[:8].upper()}"
    created_id: str | None = None

    try:
        # Create
        create_resp = client.post(
            "/api/products",
            headers=headers,
            json={
                "sku": sku,
                "name": "Pytest Saddle Tote",
                "description": "Created by automated test suite.",
                "category": "bag",
                "hs_code": "4202.21",
                "weight_kg": "1.350",
                "moq": 5,
                "base_price_usd": "180.00",
                "stock_qty": 40,
                "pricing_tiers": [
                    {
                        "tier_label": "Retail",
                        "min_qty": 1,
                        "max_qty": 9,
                        "unit_price_usd": "180.00",
                    },
                    {
                        "tier_label": "Wholesale",
                        "min_qty": 10,
                        "max_qty": None,
                        "unit_price_usd": "135.00",
                    },
                ],
            },
        )
        assert create_resp.status_code == 201, create_resp.text
        created = create_resp.json()
        created_id = created["id"]
        assert created["sku"] == sku
        assert len(created["pricing_tiers"]) == 2

        # Duplicate SKU returns 409
        dup_resp = client.post(
            "/api/products",
            headers=headers,
            json={
                "sku": sku,
                "name": "Duplicate SKU Tote",
                "category": "bag",
                "hs_code": "4202.21",
                "weight_kg": "1.350",
                "moq": 5,
                "base_price_usd": "180.00",
                "stock_qty": 10,
                "pricing_tiers": [],
            },
        )
        assert dup_resp.status_code == 409

        # Update
        update_resp = client.put(
            f"/api/products/{created_id}",
            headers=headers,
            json={
                "name": "Pytest Saddle Tote Updated",
                "base_price_usd": "175.00",
                "pricing_tiers": [
                    {
                        "tier_label": "Retail",
                        "min_qty": 1,
                        "max_qty": 19,
                        "unit_price_usd": "175.00",
                    },
                    {
                        "tier_label": "Export Bulk",
                        "min_qty": 20,
                        "max_qty": None,
                        "unit_price_usd": "125.00",
                    },
                ],
            },
        )
        assert update_resp.status_code == 200, update_resp.text
        assert update_resp.json()["name"] == "Pytest Saddle Tote Updated"
        assert len(update_resp.json()["pricing_tiers"]) == 2

        # Soft delete
        del_resp = client.delete(f"/api/products/{created_id}", headers=headers)
        assert del_resp.status_code == 200
        assert del_resp.json()["is_active"] is False

        # Verify hidden from active GET /api/products/{id}
        hidden_resp = client.get(f"/api/products/{created_id}")
        assert hidden_resp.status_code == 404
    finally:
        if created_id:
            with SessionLocal() as db:
                db.query(Product).filter(Product.id == uuid.UUID(created_id)).delete()
                db.commit()
