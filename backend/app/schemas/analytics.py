from pydantic import BaseModel, Field


class AnalyticsOverviewResponse(BaseModel):
    total_revenue_usd: float
    b2b_revenue_usd: float
    b2c_revenue_usd: float
    b2b_revenue_share_pct: float
    total_orders: int
    b2b_orders: int
    b2c_orders: int
    avg_order_value_usd: float
    total_units_sold: int
    total_freight_usd: float
    total_duty_usd: float
    active_markets_count: int
    customs_clearance_rate_pct: float
    period_days: int | None = None


class RevenueTrendPoint(BaseModel):
    period_date: str
    b2b_revenue_usd: float
    b2c_revenue_usd: float
    total_revenue_usd: float
    cumulative_revenue_usd: float
    order_count: int


class CountryBreakdownItem(BaseModel):
    country_code: str
    total_revenue_usd: float
    order_count: int
    total_units: int
    avg_freight_usd: float
    avg_duty_usd: float
    effective_landed_markup_pct: float


class TopProductItem(BaseModel):
    product_id: str
    sku: str
    name: str
    category: str
    hs_code: str
    units_sold: int
    revenue_usd: float
    stock_qty: int
    low_stock_alert: bool


class CustomsFunnelItem(BaseModel):
    customs_status: str
    shipment_count: int
    share_pct: float


class CarrierPerformanceItem(BaseModel):
    carrier: str
    shipment_count: int
    total_weight_kg: float
    cleared_count: int


class AnalyticsDashboardResponse(BaseModel):
    overview: AnalyticsOverviewResponse
    revenue_trend: list[RevenueTrendPoint] = Field(default_factory=list)
    countries: list[CountryBreakdownItem] = Field(default_factory=list)
    top_products: list[TopProductItem] = Field(default_factory=list)
    customs_funnel: list[CustomsFunnelItem] = Field(default_factory=list)
    carrier_performance: list[CarrierPerformanceItem] = Field(default_factory=list)
