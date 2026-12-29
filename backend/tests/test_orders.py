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
from app.models.order import Order
from app.models.product import Product

client = TestClient(app)


def _login(email: str, password: str = "Leather@123") -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def test_order_preview_and_atomic_lifecycle() -> None:
    buyer_token = _login("buying@mercerandco.com")
    seller_token = _login("exports@kanpurheritage.in")
    buyer_headers = {"Authorization": f"Bearer {buyer_token}"}
    seller_headers = {"Authorization": f"Bearer {seller_token}"}

    products = client.get("/api/products").json()
    weekender = next(p for p in products if p["sku"] == "LF-BG-101")
    pid = weekender["id"]
    initial_stock = int(weekender["stock_qty"])
    created_order_id: str | None = None

    try:
        # 1. Preview multi-unit B2B order in EUR
        prev_resp = client.post(
            "/api/orders/preview",
            json={
                "items": [{"product_id": pid, "quantity": 12}],
                "destination_country": "DE",
                "currency_code": "EUR",
                "carrier": "DHL Express",
            },
        )
        assert prev_resp.status_code == 200, prev_resp.text
        prev = prev_resp.json()
        assert prev["order_type"] == "B2B"
        assert prev["currency_code"] == "EUR"
        assert Decimal(prev["total_landed_cost_usd"]) == (
            Decimal(prev["subtotal_usd"])
            + Decimal(prev["estimated_freight_usd"])
            + Decimal(prev["estimated_duty_usd"])
        )

        # 2. Insufficient stock triggers 409 rollback
        too_many_resp = client.post(
            "/api/orders",
            headers=buyer_headers,
            json={
                "items": [{"product_id": pid, "quantity": initial_stock + 50}],
                "destination_country": "US",
                "currency_code": "USD",
                "carrier": "DHL Express",
            },
        )
        assert too_many_resp.status_code == 409

        # 3. Place atomic order
        create_resp = client.post(
            "/api/orders",
            headers=buyer_headers,
            json={
                "items": [{"product_id": pid, "quantity": 10}],
                "destination_country": "DE",
                "currency_code": "EUR",
                "carrier": "FedEx International",
            },
        )
        assert create_resp.status_code == 201, create_resp.text
        created = create_resp.json()
        created_order_id = created["id"]
        assert created["order_type"] == "B2B"
        assert len(created["items"]) == 1
        assert len(created["shipments"]) == 1

        # Verify stock deducted atomically
        after_order = client.get(f"/api/products/{pid}").json()
        assert int(after_order["stock_qty"]) == initial_stock - 10

        # 4. Buyer cannot access seller incoming orders or patch status
        assert client.get("/api/orders/seller/incoming", headers=buyer_headers).status_code == 403
        assert (
            client.patch(
                f"/api/orders/{created_order_id}/status",
                headers=buyer_headers,
                json={"status": "processing"},
            ).status_code
            == 403
        )

        # 5. Buyer sees order in /api/orders/my
        my_resp = client.get("/api/orders/my", headers=buyer_headers)
        assert my_resp.status_code == 200
        assert any(o["id"] == created_order_id for o in my_resp.json())

        # 6. Seller sees order in /api/orders/seller/incoming & updates shipment
        inc_resp = client.get("/api/orders/seller/incoming", headers=seller_headers)
        assert inc_resp.status_code == 200
        assert any(o["id"] == created_order_id for o in inc_resp.json())

        tracking = f"FDX-TEST-{uuid.uuid4().hex[:6].upper()}"
        ship_resp = client.patch(
            f"/api/orders/{created_order_id}/shipment",
            headers=seller_headers,
            json={
                "carrier": "FedEx International",
                "tracking_number": tracking,
                "customs_status": "in_customs",
            },
        )
        assert ship_resp.status_code == 200, ship_resp.text
        assert ship_resp.json()["shipments"][0]["customs_status"] == "in_customs"
        assert ship_resp.json()["shipments"][0]["tracking_number"] == tracking
        assert ship_resp.json()["shipments"][0]["shipped_at"] is not None

        # 7. Seller cancels order -> stock restored atomically!
        cancel_resp = client.patch(
            f"/api/orders/{created_order_id}/status",
            headers=seller_headers,
            json={"status": "cancelled"},
        )
        assert cancel_resp.status_code == 200
        assert cancel_resp.json()["status"] == "cancelled"

        after_cancel = client.get(f"/api/products/{pid}").json()
        assert int(after_cancel["stock_qty"]) == initial_stock
    finally:
        if created_order_id:
            with SessionLocal() as db:
                db.query(Order).filter(Order.id == uuid.UUID(created_order_id)).delete()
                # Safety check: restore exact initial stock if test aborted mid-way
                prod = db.query(Product).filter(Product.id == uuid.UUID(pid)).first()
                if prod and prod.stock_qty != initial_stock:
                    prod.stock_qty = initial_stock
                db.commit()
