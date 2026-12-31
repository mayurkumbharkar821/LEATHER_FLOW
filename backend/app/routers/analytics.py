from io import BytesIO

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import require_roles
from app.models.user import User
from app.schemas.analytics import (
    AnalyticsDashboardResponse,
    AnalyticsOverviewResponse,
    CountryBreakdownItem,
    RevenueTrendPoint,
    TopProductItem,
)
from app.services.analytics import (
    generate_orders_csv,
    get_country_breakdown,
    get_dashboard,
    get_overview,
    get_revenue_trend,
    get_top_products,
)

router = APIRouter(prefix="/api/analytics", tags=["Export Analytics & BI"])


def _normalize_days(days: int | None) -> int | None:
    if days is None or days <= 0:
        return None
    return days


@router.get("/dashboard", response_model=AnalyticsDashboardResponse)
def analytics_dashboard(
    days: int | None = Query(default=90, ge=1, le=3650),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> AnalyticsDashboardResponse:
    return get_dashboard(db, current_user, _normalize_days(days))


@router.get("/overview", response_model=AnalyticsOverviewResponse)
def analytics_overview(
    days: int | None = Query(default=90, ge=1, le=3650),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> AnalyticsOverviewResponse:
    return get_overview(db, current_user, _normalize_days(days))


@router.get("/revenue-trend", response_model=list[RevenueTrendPoint])
def analytics_revenue_trend(
    days: int | None = Query(default=90, ge=1, le=3650),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> list[RevenueTrendPoint]:
    return get_revenue_trend(db, current_user, _normalize_days(days))


@router.get("/countries", response_model=list[CountryBreakdownItem])
def analytics_countries(
    days: int | None = Query(default=90, ge=1, le=3650),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> list[CountryBreakdownItem]:
    return get_country_breakdown(db, current_user, _normalize_days(days))


@router.get("/top-products", response_model=list[TopProductItem])
def analytics_top_products(
    days: int | None = Query(default=90, ge=1, le=3650),
    limit: int = Query(default=8, ge=1, le=50),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> list[TopProductItem]:
    return get_top_products(db, current_user, _normalize_days(days), limit=limit)


@router.get("/export-csv")
def export_orders_csv(
    days: int | None = Query(default=90, ge=1, le=3650),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> StreamingResponse:
    csv_text = generate_orders_csv(db, current_user, _normalize_days(days))
    return StreamingResponse(
        BytesIO(csv_text.encode("utf-8")),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": 'attachment; filename="leatherflow_export_report.csv"'
        },
    )
