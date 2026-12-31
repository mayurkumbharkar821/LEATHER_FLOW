from uuid import UUID

from fastapi import APIRouter, Depends, Request
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import require_roles
from app.models.user import User
from app.schemas.forecast import (
    ProductForecastDetailResponse,
    RestockDashboardResponse,
)
from app.services.forecasting import (
    get_product_forecast_detail,
    get_restock_dashboard,
)

router = APIRouter(prefix="/api/forecast", tags=["Demand Forecasting & Restock"])


@router.get("/restock", response_model=RestockDashboardResponse)
@limiter.limit("30/minute")
def restock_dashboard(
    request: Request,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> RestockDashboardResponse:
    return get_restock_dashboard(db, current_user)


@router.get("/product/{product_id}", response_model=ProductForecastDetailResponse)
@limiter.limit("30/minute")
def product_forecast_detail(
    request: Request,
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> ProductForecastDetailResponse:
    return get_product_forecast_detail(db, product_id, current_user)
