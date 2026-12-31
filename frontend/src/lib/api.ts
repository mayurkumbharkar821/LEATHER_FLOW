export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const mergedHeaders = new Headers(headers);

  const isFormData =
    typeof FormData !== "undefined" && rest.body instanceof FormData;

  if (!isFormData && !mergedHeaders.has("Content-Type") && rest.body) {
    mergedHeaders.set("Content-Type", "application/json");
  }
  if (token) {
    mergedHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: mergedHeaders,
    });
  } catch {
    throw new ApiError(
      "Unable to reach the LeatherFlow API. Make sure the backend server is running.",
      0
    );
  }

  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json()
    : null;

  if (!response.ok) {
    const detail =
      data && typeof data === "object" && "detail" in data
        ? Array.isArray(data.detail)
          ? data.detail
              .map((item: { msg?: string }) => item.msg || "Validation error")
              .join(" ")
          : String(data.detail)
        : `Request failed with status ${response.status}.`;
    throw new ApiError(detail, response.status);
  }

  return data as T;
}

export interface AuthUser {
  id: string;
  full_name: string;
  email: string;
  role: "buyer" | "seller" | "admin";
  company_name: string | null;
  country_code: string;
  preferred_currency: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  role: "buyer" | "seller";
  company_name?: string | null;
  country_code: string;
  preferred_currency: string;
}

export interface ExchangeRateItem {
  currency_code: string;
  rate_to_usd: string;
  updated_at: string;
}

export type ProductCategory =
  | "bag"
  | "wallet"
  | "jacket"
  | "belt"
  | "accessory";

export interface PricingTier {
  id: string;
  product_id: string;
  tier_label: string;
  min_qty: number;
  max_qty: number | null;
  unit_price_usd: string;
  unit_price_converted?: string | null;
}

export interface PricingTierInput {
  tier_label: string;
  min_qty: number;
  max_qty: number | null;
  unit_price_usd: number;
}

export interface Product {
  id: string;
  seller_id: string;
  seller_company_name: string | null;
  seller_name: string | null;
  seller_country: string | null;
  sku: string;
  name: string;
  description: string | null;
  category: ProductCategory;
  hs_code: string;
  weight_kg: string;
  moq: number;
  base_price_usd: string;
  lowest_tier_price_usd: string | null;
  currency_code: string;
  fx_rate: string;
  base_price_converted: string | null;
  lowest_tier_price_converted: string | null;
  stock_qty: number;
  image_url: string | null;
  vision_predicted_category: string | null;
  vision_quality_passed: boolean | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  pricing_tiers: PricingTier[];
}

export interface ProductWritePayload {
  sku: string;
  name: string;
  description?: string | null;
  category: ProductCategory;
  hs_code: string;
  weight_kg: number;
  moq: number;
  base_price_usd: number;
  stock_qty: number;
  image_url?: string | null;
  pricing_tiers: PricingTierInput[];
}

export interface PriceQuote {
  product_id: string;
  quantity: number;
  moq: number;
  meets_moq: boolean;
  order_type: "B2C" | "B2B";
  applied_tier_label: string;
  unit_price_usd: string;
  subtotal_usd: string;
  currency_code: string;
  fx_rate: string;
  unit_price_converted: string;
  subtotal_converted: string;
  savings_percent_vs_base: string;
}

export type OrderStatus =
  | "pending"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export type CustomsStatus =
  | "awaiting_clearance"
  | "in_customs"
  | "cleared"
  | "held";

export interface OrderPreviewItem {
  product_id: string;
  sku: string;
  name: string;
  hs_code: string;
  image_url: string | null;
  quantity: number;
  unit_weight_kg: string;
  line_weight_kg: string;
  stock_qty: number;
  in_stock: boolean;
  applied_tier_label: string;
  unit_price_usd: string;
  line_total_usd: string;
  unit_price_buyer_currency: string;
  line_total_buyer_currency: string;
}

export interface OrderPreview {
  order_type: "B2C" | "B2B";
  destination_country: string;
  currency_code: string;
  applied_fx_rate: string;
  total_quantity: number;
  total_weight_kg: string;
  subtotal_usd: string;
  estimated_freight_usd: string;
  estimated_duty_usd: string;
  total_landed_cost_usd: string;
  subtotal_buyer_currency: string;
  estimated_freight_buyer_currency: string;
  estimated_duty_buyer_currency: string;
  total_buyer_currency: string;
  estimation_source: string;
  items: OrderPreviewItem[];
}

export interface OrderItemRecord {
  id: string;
  order_id: string;
  product_id: string;
  product_sku: string | null;
  product_name: string | null;
  product_hs_code: string | null;
  product_image_url: string | null;
  seller_id: string | null;
  quantity: number;
  unit_price_usd: string;
  line_total_usd: string;
}

export interface ShipmentRecord {
  id: string;
  order_id: string;
  carrier: string;
  tracking_number: string | null;
  total_weight_kg: string;
  customs_status: CustomsStatus;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  buyer_id: string;
  buyer_name: string | null;
  buyer_email: string | null;
  buyer_company_name: string | null;
  order_type: "B2C" | "B2B";
  destination_country: string;
  currency_code: string;
  applied_fx_rate: string;
  subtotal_usd: string;
  estimated_freight_usd: string;
  estimated_duty_usd: string;
  total_landed_cost_usd: string;
  total_buyer_currency: string;
  status: OrderStatus;
  created_at: string;
  items: OrderItemRecord[];
  shipments: ShipmentRecord[];
}

export interface AnalyticsOverview {
  total_revenue_usd: number;
  b2b_revenue_usd: number;
  b2c_revenue_usd: number;
  b2b_revenue_share_pct: number;
  total_orders: number;
  b2b_orders: number;
  b2c_orders: number;
  avg_order_value_usd: number;
  total_units_sold: number;
  total_freight_usd: number;
  total_duty_usd: number;
  active_markets_count: number;
  customs_clearance_rate_pct: number;
  period_days: number | null;
}

export interface RevenueTrendPoint {
  period_date: string;
  b2b_revenue_usd: number;
  b2c_revenue_usd: number;
  total_revenue_usd: number;
  cumulative_revenue_usd: number;
  order_count: number;
}

export interface CountryBreakdownItem {
  country_code: string;
  total_revenue_usd: number;
  order_count: number;
  total_units: number;
  avg_freight_usd: number;
  avg_duty_usd: number;
  effective_landed_markup_pct: number;
}

export interface TopProductItem {
  product_id: string;
  sku: string;
  name: string;
  category: string;
  hs_code: string;
  units_sold: number;
  revenue_usd: number;
  stock_qty: number;
  low_stock_alert: boolean;
}

export interface CustomsFunnelItem {
  customs_status: string;
  shipment_count: number;
  share_pct: number;
}

export interface CarrierPerformanceItem {
  carrier: string;
  shipment_count: number;
  total_weight_kg: number;
  cleared_count: number;
}

export interface AnalyticsDashboard {
  overview: AnalyticsOverview;
  revenue_trend: RevenueTrendPoint[];
  countries: CountryBreakdownItem[];
  top_products: TopProductItem[];
  customs_funnel: CustomsFunnelItem[];
  carrier_performance: CarrierPerformanceItem[];
}

export type UrgencyLevel = "critical" | "warning" | "healthy";
export type TrendDirection = "rising" | "steady" | "cooling";

export interface WeeklyDemandPoint {
  week_label: string;
  week_start: string;
  actual_units: number | null;
  forecast_units: number | null;
}

export interface SkuRestockItem {
  product_id: string;
  sku: string;
  name: string;
  category: string;
  hs_code: string;
  current_stock: number;
  sold_last_30d: number;
  daily_velocity: number;
  forecast_30d_units: number;
  days_of_stock_left: number | null;
  recommended_restock_qty: number;
  urgency_level: UrgencyLevel;
  projected_30d_revenue_usd: number;
  trend_direction: TrendDirection;
}

export interface RestockDashboard {
  critical_count: number;
  warning_count: number;
  healthy_count: number;
  total_recommended_units: number;
  projected_30d_revenue_usd: number;
  items: SkuRestockItem[];
}

export interface ProductForecastDetail {
  product_id: string;
  sku: string;
  name: string;
  series: WeeklyDemandPoint[];
}

export async function downloadCommercialInvoicePdf(
  orderId: string,
  token: string
): Promise<void> {
  const resp = await fetch(`${API_BASE_URL}/api/orders/${orderId}/invoice.pdf`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) {
    throw new ApiError(
      `Failed to generate invoice PDF (status ${resp.status}).`,
      resp.status
    );
  }
  const blob = await resp.blob();
  const url = window.URL.createObjectURL(blob);
  const shortId = orderId.slice(0, 8).toUpperCase();
  const a = document.createElement("a");
  a.href = url;
  a.download = `LeatherFlow_Invoice_${shortId}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
