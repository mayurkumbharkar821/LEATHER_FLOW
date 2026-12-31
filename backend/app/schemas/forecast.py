from typing import Literal
from pydantic import BaseModel, Field

UrgencyLevel = Literal["critical", "warning", "healthy"]
TrendDirection = Literal["rising", "steady", "cooling"]


class WeeklyDemandPoint(BaseModel):
    week_label: str
    week_start: str
    actual_units: float | None = None
    forecast_units: float | None = None


class SkuRestockItem(BaseModel):
    product_id: str
    sku: str
    name: str
    category: str
    hs_code: str
    current_stock: int
    sold_last_30d: int
    daily_velocity: float
    forecast_30d_units: int
    days_of_stock_left: float | None = None
    recommended_restock_qty: int
    urgency_level: UrgencyLevel
    projected_30d_revenue_usd: float
    trend_direction: TrendDirection


class RestockDashboardResponse(BaseModel):
    critical_count: int
    warning_count: int
    healthy_count: int
    total_recommended_units: int
    projected_30d_revenue_usd: float
    items: list[SkuRestockItem] = Field(default_factory=list)


class ProductForecastDetailResponse(BaseModel):
    product_id: str
    sku: str
    name: str
    series: list[WeeklyDemandPoint] = Field(default_factory=list)
