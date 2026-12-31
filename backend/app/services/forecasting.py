from collections import defaultdict
from datetime import date, timedelta
import math
from uuid import UUID

from fastapi import HTTPException, status
import numpy as np
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.user import User
from app.schemas.forecast import (
    ProductForecastDetailResponse,
    RestockDashboardResponse,
    SkuRestockItem,
    TrendDirection,
    UrgencyLevel,
    WeeklyDemandPoint,
)

WEEKS_HISTORY = 12
DISPLAY_HISTORY_WEEKS = 6
FORECAST_WEEKS = 4
TARGET_COVER_DAYS = 45

_URGENCY_RANK: dict[str, int] = {"critical": 0, "warning": 1, "healthy": 2}


def _current_week_start(today: date | None = None) -> date:
    ref = today or date.today()
    return ref - timedelta(days=ref.weekday())


def _compute_sku_forecast(
    weekly_counts: np.ndarray,
) -> tuple[float, int, TrendDirection, list[float]]:
    """Compute explainable EWMA + dampened linear trend forecast."""
    n = len(weekly_counts)
    weights = np.exp(np.linspace(-1.4, 0.0, n))
    weights = weights / weights.sum()
    ewma_weekly = float(np.dot(weekly_counts, weights))

    # Dampened linear slope across the last 6 active weeks so sparse SKUs never explode
    recent = weekly_counts[-6:] if n >= 6 else weekly_counts
    x = np.arange(len(recent), dtype=float)
    if float(np.sum(recent)) > 0 and len(recent) >= 2:
        raw_slope = float(np.polyfit(x, recent, 1)[0])
    else:
        raw_slope = 0.0

    max_abs_slope = max(ewma_weekly * 0.15, 0.5)
    dampened_slope = float(np.clip(raw_slope * 0.35, -max_abs_slope, max_abs_slope))

    # Project next 4 weeks with gentle decay on trend term
    future_weeks: list[float] = []
    for k in range(1, FORECAST_WEEKS + 1):
        decay = 0.8 ** (k - 1)
        proj = max(0.0, ewma_weekly + dampened_slope * k * decay)
        future_weeks.append(round(proj, 1))

    # Daily velocity anchored to 30-day window (4.2857 weeks)
    projected_weekly_avg = float(np.mean(future_weeks)) if future_weeks else ewma_weekly
    daily_velocity = round(max(0.0, projected_weekly_avg / 7.0), 2)
    forecast_30d_units = int(max(0, round(daily_velocity * 30.0)))

    # Trend classification relative to baseline weekly run-rate
    if ewma_weekly < 0.5 and raw_slope <= 0.2:
        trend: TrendDirection = "steady"
    elif dampened_slope > max(ewma_weekly * 0.04, 0.25):
        trend = "rising"
    elif dampened_slope < -max(ewma_weekly * 0.04, 0.25):
        trend = "cooling"
    else:
        trend = "steady"

    return daily_velocity, forecast_30d_units, trend, future_weeks


def _round_up_to_batch(units: int, batch_size: int = 5) -> int:
    if units <= 0:
        return 0
    return int(math.ceil(units / batch_size) * batch_size)


def _classify_urgency(
    current_stock: int,
    days_left: float | None,
) -> UrgencyLevel:
    if (days_left is not None and days_left < 14) or current_stock < 15:
        return "critical"
    if (days_left is not None and days_left < 30) or current_stock < 35:
        return "warning"
    return "healthy"


def _fetch_weekly_sales_map(
    db: Session,
    product_ids: list[str],
    week_starts: list[date],
) -> tuple[dict[str, dict[date, int]], dict[str, int]]:
    if not product_ids:
        return {}, {}

    first_week = week_starts[0]
    sql = text(
        """
        SELECT
            oi.product_id::text AS product_id,
            DATE_TRUNC('week', o.created_at)::date AS week_start,
            COALESCE(SUM(oi.quantity), 0) AS units_sold
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status <> 'cancelled'
          AND oi.product_id = ANY(CAST(:product_ids AS uuid[]))
          AND o.created_at >= CAST(:since_date AS date)
        GROUP BY oi.product_id, DATE_TRUNC('week', o.created_at)::date;
        """
    )

    sold_30d_sql = text(
        """
        SELECT
            oi.product_id::text AS product_id,
            COALESCE(SUM(oi.quantity), 0) AS sold_30d
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status <> 'cancelled'
          AND oi.product_id = ANY(CAST(:product_ids AS uuid[]))
          AND o.created_at >= NOW() - INTERVAL '30 days'
        GROUP BY oi.product_id;
        """
    )

    weekly_rows = db.execute(
        sql, {"product_ids": product_ids, "since_date": first_week}
    ).mappings().all()
    sold30_rows = db.execute(
        sold_30d_sql, {"product_ids": product_ids}
    ).mappings().all()

    weekly_map: dict[str, dict[date, int]] = defaultdict(dict)
    for r in weekly_rows:
        weekly_map[r["product_id"]][r["week_start"]] = int(r["units_sold"] or 0)

    sold_30d_map: dict[str, int] = {
        r["product_id"]: int(r["sold_30d"] or 0) for r in sold30_rows
    }
    return weekly_map, sold_30d_map


def _build_series(
    week_starts: list[date],
    weekly_counts: np.ndarray,
    future_weeks: list[float],
) -> list[WeeklyDemandPoint]:
    series: list[WeeklyDemandPoint] = []
    hist_starts = week_starts[-DISPLAY_HISTORY_WEEKS:]
    hist_vals = weekly_counts[-DISPLAY_HISTORY_WEEKS:]

    for idx, (wk, val) in enumerate(zip(hist_starts, hist_vals)):
        is_last_actual = idx == len(hist_starts) - 1
        label = f"W-{len(hist_starts) - 1 - idx}" if not is_last_actual else "W0"
        series.append(
            WeeklyDemandPoint(
                week_label=label,
                week_start=wk.isoformat(),
                actual_units=round(float(val), 1),
                # Connect forecast line seamlessly from the final historical point
                forecast_units=round(float(val), 1) if is_last_actual else None,
            )
        )

    last_wk = week_starts[-1]
    for k, proj in enumerate(future_weeks, start=1):
        fwk = last_wk + timedelta(weeks=k)
        series.append(
            WeeklyDemandPoint(
                week_label=f"W+{k}",
                week_start=fwk.isoformat(),
                actual_units=None,
                forecast_units=proj,
            )
        )
    return series


def get_restock_dashboard(db: Session, user: User) -> RestockDashboardResponse:
    query = db.query(Product).filter(Product.is_active.is_(True))
    if user.role != "admin":
        query = query.filter(Product.seller_id == user.id)
    products = query.all()

    if not products:
        return RestockDashboardResponse(
            critical_count=0,
            warning_count=0,
            healthy_count=0,
            total_recommended_units=0,
            projected_30d_revenue_usd=0.0,
            items=[],
        )

    current_wk = _current_week_start()
    week_starts = [
        current_wk - timedelta(weeks=WEEKS_HISTORY - 1 - i)
        for i in range(WEEKS_HISTORY)
    ]
    product_ids = [str(p.id) for p in products]
    weekly_map, sold_30d_map = _fetch_weekly_sales_map(db, product_ids, week_starts)

    items: list[SkuRestockItem] = []
    critical_count = 0
    warning_count = 0
    healthy_count = 0
    total_rec_units = 0
    total_proj_rev = 0.0

    for p in products:
        pid = str(p.id)
        counts = np.array(
            [float(weekly_map.get(pid, {}).get(wk, 0)) for wk in week_starts],
            dtype=float,
        )
        daily_velocity, forecast_30d, trend, _future = _compute_sku_forecast(counts)
        days_left = (
            round(p.stock_qty / daily_velocity, 1) if daily_velocity > 0 else None
        )

        raw_needed = max(0, math.ceil(daily_velocity * TARGET_COVER_DAYS) - p.stock_qty)
        recommended_qty = _round_up_to_batch(raw_needed, batch_size=5)
        urgency = _classify_urgency(p.stock_qty, days_left)

        if urgency == "critical":
            critical_count += 1
        elif urgency == "warning":
            warning_count += 1
        else:
            healthy_count += 1

        proj_rev = round(float(forecast_30d) * float(p.base_price_usd), 2)
        total_rec_units += recommended_qty
        total_proj_rev += proj_rev

        items.append(
            SkuRestockItem(
                product_id=pid,
                sku=p.sku,
                name=p.name,
                category=p.category,
                hs_code=p.hs_code,
                current_stock=p.stock_qty,
                sold_last_30d=sold_30d_map.get(pid, 0),
                daily_velocity=daily_velocity,
                forecast_30d_units=forecast_30d,
                days_of_stock_left=days_left,
                recommended_restock_qty=recommended_qty,
                urgency_level=urgency,
                projected_30d_revenue_usd=proj_rev,
                trend_direction=trend,
            )
        )

    items.sort(
        key=lambda x: (
            _URGENCY_RANK[x.urgency_level],
            x.days_of_stock_left if x.days_of_stock_left is not None else 999999.0,
            -x.forecast_30d_units,
        )
    )

    return RestockDashboardResponse(
        critical_count=critical_count,
        warning_count=warning_count,
        healthy_count=healthy_count,
        total_recommended_units=total_rec_units,
        projected_30d_revenue_usd=round(total_proj_rev, 2),
        items=items,
    )


def get_product_forecast_detail(
    db: Session,
    product_id: UUID,
    user: User,
) -> ProductForecastDetailResponse:
    product = (
        db.query(Product)
        .filter(Product.id == product_id, Product.is_active.is_(True))
        .first()
    )
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    if user.role != "admin" and product.seller_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view demand forecasts for your own products.",
        )

    current_wk = _current_week_start()
    week_starts = [
        current_wk - timedelta(weeks=WEEKS_HISTORY - 1 - i)
        for i in range(WEEKS_HISTORY)
    ]
    pid = str(product.id)
    weekly_map, _ = _fetch_weekly_sales_map(db, [pid], week_starts)
    counts = np.array(
        [float(weekly_map.get(pid, {}).get(wk, 0)) for wk in week_starts],
        dtype=float,
    )
    _vel, _f30, _trend, future_weeks = _compute_sku_forecast(counts)
    series = _build_series(week_starts, counts, future_weeks)

    return ProductForecastDetailResponse(
        product_id=pid,
        sku=product.sku,
        name=product.name,
        series=series,
    )
