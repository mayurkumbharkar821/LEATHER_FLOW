import csv
from io import StringIO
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


def test_buyer_cannot_access_analytics_dashboard() -> None:
    buyer_token = _login("buying@mercerandco.com")
    resp = client.get(
        "/api/analytics/dashboard?days=90",
        headers={"Authorization": f"Bearer {buyer_token}"},
    )
    assert resp.status_code == 403


def test_seller_analytics_dashboard_and_csv() -> None:
    seller_token = _login("exports@kanpurheritage.in")
    headers = {"Authorization": f"Bearer {seller_token}"}

    # 1. Dashboard returns valid KPIs and non-empty arrays
    dash_resp = client.get("/api/analytics/dashboard?days=90", headers=headers)
    assert dash_resp.status_code == 200, dash_resp.text
    data = dash_resp.json()

    overview = data["overview"]
    assert overview["total_revenue_usd"] > 0
    assert overview["total_orders"] > 0
    assert overview["total_units_sold"] > 0
    assert 0 <= overview["b2b_revenue_share_pct"] <= 100
    assert len(data["revenue_trend"]) > 0
    assert len(data["countries"]) > 0
    assert len(data["top_products"]) > 0

    # 2. Revenue trend cumulative revenue is monotonically non-decreasing
    trend_resp = client.get("/api/analytics/revenue-trend?days=90", headers=headers)
    assert trend_resp.status_code == 200, trend_resp.text
    trend = trend_resp.json()
    assert len(trend) > 0
    prev_cum = -1.0
    for point in trend:
        assert point["cumulative_revenue_usd"] >= prev_cum
        prev_cum = point["cumulative_revenue_usd"]

    # 3. CSV export streams valid CSV with required headers
    csv_resp = client.get("/api/analytics/export-csv?days=90", headers=headers)
    assert csv_resp.status_code == 200, csv_resp.text
    assert "text/csv" in csv_resp.headers.get("content-type", "")
    assert "leatherflow_export_report.csv" in csv_resp.headers.get(
        "content-disposition", ""
    )

    reader = csv.reader(StringIO(csv_resp.text))
    rows = list(reader)
    assert len(rows) >= 2
    header = rows[0]
    assert "order_id" in header
    assert "destination_country" in header
    assert "total_landed_cost_usd" in header
