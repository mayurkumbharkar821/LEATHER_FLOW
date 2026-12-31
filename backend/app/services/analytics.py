import csv
from io import StringIO
from typing import Any

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.models.user import User
from app.schemas.analytics import (
    AnalyticsDashboardResponse,
    AnalyticsOverviewResponse,
    CarrierPerformanceItem,
    CountryBreakdownItem,
    CustomsFunnelItem,
    RevenueTrendPoint,
    TopProductItem,
)


def _params(user: User, days: int | None) -> dict[str, Any]:
    return {
        "is_admin": user.role == "admin",
        "seller_id": str(user.id),
        "days": days,
    }


def _f(value: Any, decimals: int = 2) -> float:
    if value is None:
        return 0.0
    return round(float(value), decimals)


def get_overview(
    db: Session,
    user: User,
    days: int | None = 90,
) -> AnalyticsOverviewResponse:
    sql = text(
        """
        WITH scoped_lines AS (
            SELECT
                o.id AS order_id,
                o.order_type,
                o.destination_country,
                o.estimated_freight_usd,
                o.estimated_duty_usd,
                oi.quantity,
                oi.line_total_usd
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            JOIN products p ON p.id = oi.product_id
            WHERE o.status <> 'cancelled'
              AND (CAST(:is_admin AS boolean) = TRUE OR p.seller_id = CAST(:seller_id AS uuid))
              AND (
                  CAST(:days AS integer) IS NULL
                  OR o.created_at >= NOW() - make_interval(days => CAST(:days AS integer))
              )
        ),
        scoped_orders AS (
            SELECT
                order_id,
                MAX(order_type) AS order_type,
                MAX(destination_country) AS destination_country,
                SUM(line_total_usd) AS revenue_usd,
                SUM(quantity) AS units_sold,
                MAX(estimated_freight_usd) AS freight_usd,
                MAX(estimated_duty_usd) AS duty_usd
            FROM scoped_lines
            GROUP BY order_id
        ),
        scoped_shipments AS (
            SELECT s.customs_status
            FROM shipments s
            JOIN scoped_orders so ON so.order_id = s.order_id
        )
        SELECT
            COALESCE(SUM(revenue_usd), 0) AS total_revenue_usd,
            COALESCE(SUM(revenue_usd) FILTER (WHERE order_type = 'B2B'), 0) AS b2b_revenue_usd,
            COALESCE(SUM(revenue_usd) FILTER (WHERE order_type = 'B2C'), 0) AS b2c_revenue_usd,
            COUNT(*) AS total_orders,
            COUNT(*) FILTER (WHERE order_type = 'B2B') AS b2b_orders,
            COUNT(*) FILTER (WHERE order_type = 'B2C') AS b2c_orders,
            COALESCE(AVG(revenue_usd), 0) AS avg_order_value_usd,
            COALESCE(SUM(units_sold), 0) AS total_units_sold,
            COALESCE(SUM(freight_usd), 0) AS total_freight_usd,
            COALESCE(SUM(duty_usd), 0) AS total_duty_usd,
            COUNT(DISTINCT destination_country) AS active_markets_count,
            COALESCE((
                SELECT
                    CASE WHEN COUNT(*) = 0 THEN 0
                         ELSE (COUNT(*) FILTER (WHERE customs_status = 'cleared')::numeric / COUNT(*)::numeric) * 100
                    END
                FROM scoped_shipments
            ), 0) AS customs_clearance_rate_pct
        FROM scoped_orders;
        """
    )

    row = db.execute(sql, _params(user, days)).mappings().one()
    total_rev = _f(row["total_revenue_usd"])
    b2b_rev = _f(row["b2b_revenue_usd"])
    b2c_rev = _f(row["b2c_revenue_usd"])
    b2b_share = round((b2b_rev / total_rev) * 100, 2) if total_rev > 0 else 0.0

    return AnalyticsOverviewResponse(
        total_revenue_usd=total_rev,
        b2b_revenue_usd=b2b_rev,
        b2c_revenue_usd=b2c_rev,
        b2b_revenue_share_pct=b2b_share,
        total_orders=int(row["total_orders"] or 0),
        b2b_orders=int(row["b2b_orders"] or 0),
        b2c_orders=int(row["b2c_orders"] or 0),
        avg_order_value_usd=_f(row["avg_order_value_usd"]),
        total_units_sold=int(row["total_units_sold"] or 0),
        total_freight_usd=_f(row["total_freight_usd"]),
        total_duty_usd=_f(row["total_duty_usd"]),
        active_markets_count=int(row["active_markets_count"] or 0),
        customs_clearance_rate_pct=_f(row["customs_clearance_rate_pct"]),
        period_days=days,
    )


def get_revenue_trend(
    db: Session,
    user: User,
    days: int | None = 90,
) -> list[RevenueTrendPoint]:
    sql = text(
        """
        WITH scoped_orders AS (
            SELECT
                o.id AS order_id,
                DATE_TRUNC('week', o.created_at)::date AS week_start,
                MAX(o.order_type) AS order_type,
                SUM(oi.line_total_usd) AS revenue_usd
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            JOIN products p ON p.id = oi.product_id
            WHERE o.status <> 'cancelled'
              AND (CAST(:is_admin AS boolean) = TRUE OR p.seller_id = CAST(:seller_id AS uuid))
              AND (
                  CAST(:days AS integer) IS NULL
                  OR o.created_at >= NOW() - make_interval(days => CAST(:days AS integer))
              )
            GROUP BY o.id, DATE_TRUNC('week', o.created_at)::date
        ),
        weekly AS (
            SELECT
                week_start,
                COALESCE(SUM(revenue_usd) FILTER (WHERE order_type = 'B2B'), 0) AS b2b_revenue_usd,
                COALESCE(SUM(revenue_usd) FILTER (WHERE order_type = 'B2C'), 0) AS b2c_revenue_usd,
                COALESCE(SUM(revenue_usd), 0) AS total_revenue_usd,
                COUNT(*) AS order_count
            FROM scoped_orders
            GROUP BY week_start
        )
        SELECT
            week_start,
            b2b_revenue_usd,
            b2c_revenue_usd,
            total_revenue_usd,
            SUM(total_revenue_usd) OVER (ORDER BY week_start ASC) AS cumulative_revenue_usd,
            order_count
        FROM weekly
        ORDER BY week_start ASC;
        """
    )

    rows = db.execute(sql, _params(user, days)).mappings().all()
    return [
        RevenueTrendPoint(
            period_date=r["week_start"].isoformat(),
            b2b_revenue_usd=_f(r["b2b_revenue_usd"]),
            b2c_revenue_usd=_f(r["b2c_revenue_usd"]),
            total_revenue_usd=_f(r["total_revenue_usd"]),
            cumulative_revenue_usd=_f(r["cumulative_revenue_usd"]),
            order_count=int(r["order_count"] or 0),
        )
        for r in rows
    ]


def get_country_breakdown(
    db: Session,
    user: User,
    days: int | None = 90,
) -> list[CountryBreakdownItem]:
    sql = text(
        """
        WITH scoped_orders AS (
            SELECT
                o.id AS order_id,
                TRIM(o.destination_country) AS country_code,
                SUM(oi.line_total_usd) AS revenue_usd,
                SUM(oi.quantity) AS units_sold,
                MAX(o.estimated_freight_usd) AS freight_usd,
                MAX(o.estimated_duty_usd) AS duty_usd
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            JOIN products p ON p.id = oi.product_id
            WHERE o.status <> 'cancelled'
              AND (CAST(:is_admin AS boolean) = TRUE OR p.seller_id = CAST(:seller_id AS uuid))
              AND (
                  CAST(:days AS integer) IS NULL
                  OR o.created_at >= NOW() - make_interval(days => CAST(:days AS integer))
              )
            GROUP BY o.id, TRIM(o.destination_country)
        )
        SELECT
            country_code,
            COALESCE(SUM(revenue_usd), 0) AS total_revenue_usd,
            COUNT(*) AS order_count,
            COALESCE(SUM(units_sold), 0) AS total_units,
            COALESCE(AVG(freight_usd), 0) AS avg_freight_usd,
            COALESCE(AVG(duty_usd), 0) AS avg_duty_usd,
            COALESCE(
                (SUM(freight_usd + duty_usd) / NULLIF(SUM(revenue_usd), 0)) * 100,
                0
            ) AS effective_landed_markup_pct
        FROM scoped_orders
        GROUP BY country_code
        ORDER BY total_revenue_usd DESC;
        """
    )

    rows = db.execute(sql, _params(user, days)).mappings().all()
    return [
        CountryBreakdownItem(
            country_code=str(r["country_code"]).strip(),
            total_revenue_usd=_f(r["total_revenue_usd"]),
            order_count=int(r["order_count"] or 0),
            total_units=int(r["total_units"] or 0),
            avg_freight_usd=_f(r["avg_freight_usd"]),
            avg_duty_usd=_f(r["avg_duty_usd"]),
            effective_landed_markup_pct=_f(r["effective_landed_markup_pct"]),
        )
        for r in rows
    ]


def get_top_products(
    db: Session,
    user: User,
    days: int | None = 90,
    limit: int = 8,
) -> list[TopProductItem]:
    sql = text(
        """
        SELECT
            p.id AS product_id,
            p.sku,
            p.name,
            p.category,
            p.hs_code,
            COALESCE(SUM(oi.quantity), 0) AS units_sold,
            COALESCE(SUM(oi.line_total_usd), 0) AS revenue_usd,
            p.stock_qty
        FROM products p
        JOIN order_items oi ON oi.product_id = p.id
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status <> 'cancelled'
          AND (CAST(:is_admin AS boolean) = TRUE OR p.seller_id = CAST(:seller_id AS uuid))
          AND (
              CAST(:days AS integer) IS NULL
              OR o.created_at >= NOW() - make_interval(days => CAST(:days AS integer))
          )
        GROUP BY p.id, p.sku, p.name, p.category, p.hs_code, p.stock_qty
        ORDER BY revenue_usd DESC, units_sold DESC
        LIMIT :limit;
        """
    )

    params = _params(user, days)
    params["limit"] = limit
    rows = db.execute(sql, params).mappings().all()

    return [
        TopProductItem(
            product_id=str(r["product_id"]),
            sku=r["sku"],
            name=r["name"],
            category=r["category"],
            hs_code=r["hs_code"],
            units_sold=int(r["units_sold"] or 0),
            revenue_usd=_f(r["revenue_usd"]),
            stock_qty=int(r["stock_qty"] or 0),
            low_stock_alert=int(r["stock_qty"] or 0) < 25,
        )
        for r in rows
    ]


def get_logistics_metrics(
    db: Session,
    user: User,
    days: int | None = 90,
) -> tuple[list[CustomsFunnelItem], list[CarrierPerformanceItem]]:
    funnel_sql = text(
        """
        WITH scoped_order_ids AS (
            SELECT DISTINCT o.id AS order_id
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            JOIN products p ON p.id = oi.product_id
            WHERE o.status <> 'cancelled'
              AND (CAST(:is_admin AS boolean) = TRUE OR p.seller_id = CAST(:seller_id AS uuid))
              AND (
                  CAST(:days AS integer) IS NULL
                  OR o.created_at >= NOW() - make_interval(days => CAST(:days AS integer))
              )
        ),
        counts AS (
            SELECT
                s.customs_status,
                COUNT(*) AS shipment_count
            FROM shipments s
            JOIN scoped_order_ids soi ON soi.order_id = s.order_id
            GROUP BY s.customs_status
        )
        SELECT
            customs_status,
            shipment_count,
            COALESCE(
                (shipment_count::numeric / NULLIF(SUM(shipment_count) OVER (), 0)) * 100,
                0
            ) AS share_pct
        FROM counts
        ORDER BY shipment_count DESC;
        """
    )

    carrier_sql = text(
        """
        WITH scoped_order_ids AS (
            SELECT DISTINCT o.id AS order_id
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            JOIN products p ON p.id = oi.product_id
            WHERE o.status <> 'cancelled'
              AND (CAST(:is_admin AS boolean) = TRUE OR p.seller_id = CAST(:seller_id AS uuid))
              AND (
                  CAST(:days AS integer) IS NULL
                  OR o.created_at >= NOW() - make_interval(days => CAST(:days AS integer))
              )
        )
        SELECT
            s.carrier,
            COUNT(*) AS shipment_count,
            COALESCE(SUM(s.total_weight_kg), 0) AS total_weight_kg,
            COUNT(*) FILTER (WHERE s.customs_status = 'cleared') AS cleared_count
        FROM shipments s
        JOIN scoped_order_ids soi ON soi.order_id = s.order_id
        GROUP BY s.carrier
        ORDER BY shipment_count DESC;
        """
    )

    p = _params(user, days)
    funnel_rows = db.execute(funnel_sql, p).mappings().all()
    carrier_rows = db.execute(carrier_sql, p).mappings().all()

    funnel = [
        CustomsFunnelItem(
            customs_status=r["customs_status"],
            shipment_count=int(r["shipment_count"] or 0),
            share_pct=_f(r["share_pct"]),
        )
        for r in funnel_rows
    ]
    carriers = [
        CarrierPerformanceItem(
            carrier=r["carrier"],
            shipment_count=int(r["shipment_count"] or 0),
            total_weight_kg=_f(r["total_weight_kg"], 3),
            cleared_count=int(r["cleared_count"] or 0),
        )
        for r in carrier_rows
    ]
    return funnel, carriers


def get_dashboard(
    db: Session,
    user: User,
    days: int | None = 90,
) -> AnalyticsDashboardResponse:
    overview = get_overview(db, user, days)
    trend = get_revenue_trend(db, user, days)
    countries = get_country_breakdown(db, user, days)
    top_products = get_top_products(db, user, days)
    funnel, carriers = get_logistics_metrics(db, user, days)

    return AnalyticsDashboardResponse(
        overview=overview,
        revenue_trend=trend,
        countries=countries,
        top_products=top_products,
        customs_funnel=funnel,
        carrier_performance=carriers,
    )


def generate_orders_csv(
    db: Session,
    user: User,
    days: int | None = 90,
) -> str:
    sql = text(
        """
        WITH scoped_order_ids AS (
            SELECT DISTINCT o.id AS order_id
            FROM orders o
            JOIN order_items oi ON oi.order_id = o.id
            JOIN products p ON p.id = oi.product_id
            WHERE o.status <> 'cancelled'
              AND (CAST(:is_admin AS boolean) = TRUE OR p.seller_id = CAST(:seller_id AS uuid))
              AND (
                  CAST(:days AS integer) IS NULL
                  OR o.created_at >= NOW() - make_interval(days => CAST(:days AS integer))
              )
        )
        SELECT
            o.id AS order_id,
            o.created_at::date AS order_date,
            TRIM(o.destination_country) AS destination_country,
            o.order_type,
            o.status,
            TRIM(o.currency_code) AS currency_code,
            o.subtotal_usd,
            o.estimated_freight_usd,
            o.estimated_duty_usd,
            o.total_landed_cost_usd,
            COALESCE(s.carrier, '') AS carrier,
            COALESCE(s.customs_status, '') AS customs_status
        FROM orders o
        JOIN scoped_order_ids soi ON soi.order_id = o.id
        LEFT JOIN LATERAL (
            SELECT carrier, customs_status
            FROM shipments
            WHERE order_id = o.id
            ORDER BY created_at DESC
            LIMIT 1
        ) s ON TRUE
        ORDER BY o.created_at DESC;
        """
    )

    rows = db.execute(sql, _params(user, days)).mappings().all()

    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "order_id",
            "date",
            "destination_country",
            "order_type",
            "status",
            "currency_code",
            "subtotal_usd",
            "estimated_freight_usd",
            "estimated_duty_usd",
            "total_landed_cost_usd",
            "carrier",
            "customs_status",
        ]
    )
    for r in rows:
        writer.writerow(
            [
                str(r["order_id"]),
                r["order_date"].isoformat() if r["order_date"] else "",
                r["destination_country"],
                r["order_type"],
                r["status"],
                r["currency_code"],
                f"{_f(r['subtotal_usd']):.2f}",
                f"{_f(r['estimated_freight_usd']):.2f}",
                f"{_f(r['estimated_duty_usd']):.2f}",
                f"{_f(r['total_landed_cost_usd']):.2f}",
                r["carrier"],
                r["customs_status"],
            ]
        )

    return buf.getvalue()
