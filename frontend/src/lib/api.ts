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
