from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

OrderStatus = Literal[
    "pending", "paid", "processing", "shipped", "delivered", "cancelled"
]
CustomsStatus = Literal["awaiting_clearance", "in_customs", "cleared", "held"]


class OrderItemInput(BaseModel):
    product_id: UUID
    quantity: int = Field(ge=1, le=50000)


class OrderCreateRequest(BaseModel):
    items: list[OrderItemInput] = Field(min_length=1)
    destination_country: str = Field(min_length=2, max_length=2)
    currency_code: str = Field(default="USD", min_length=3, max_length=3)
    carrier: str = Field(default="DHL Express", min_length=2, max_length=60)

    @field_validator("destination_country")
    @classmethod
    def normalize_country(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if len(cleaned) != 2 or not cleaned.isalpha():
            raise ValueError("destination_country must be a 2-letter ISO code.")
        return cleaned

    @field_validator("currency_code")
    @classmethod
    def normalize_currency(cls, value: str) -> str:
        cleaned = value.strip().upper()
        if len(cleaned) != 3 or not cleaned.isalpha():
            raise ValueError("currency_code must be a 3-letter currency code.")
        return cleaned

    @field_validator("carrier")
    @classmethod
    def clean_carrier(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("carrier cannot be blank.")
        return cleaned


class OrderStatusUpdateRequest(BaseModel):
    status: OrderStatus


class ShipmentUpdateRequest(BaseModel):
    carrier: str | None = Field(default=None, min_length=2, max_length=60)
    tracking_number: str | None = Field(default=None, max_length=100)
    customs_status: CustomsStatus | None = None

    @field_validator("carrier", "tracking_number")
    @classmethod
    def strip_optional(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class OrderPreviewItemResponse(BaseModel):
    product_id: UUID
    sku: str
    name: str
    hs_code: str
    image_url: str | None = None
    quantity: int
    unit_weight_kg: Decimal
    line_weight_kg: Decimal
    stock_qty: int
    in_stock: bool
    applied_tier_label: str
    unit_price_usd: Decimal
    line_total_usd: Decimal
    unit_price_buyer_currency: Decimal
    line_total_buyer_currency: Decimal


class OrderPreviewResponse(BaseModel):
    order_type: Literal["B2C", "B2B"]
    destination_country: str
    currency_code: str
    applied_fx_rate: Decimal
    total_quantity: int
    total_weight_kg: Decimal
    subtotal_usd: Decimal
    estimated_freight_usd: Decimal
    estimated_duty_usd: Decimal
    total_landed_cost_usd: Decimal
    subtotal_buyer_currency: Decimal
    estimated_freight_buyer_currency: Decimal
    estimated_duty_buyer_currency: Decimal
    total_buyer_currency: Decimal
    estimation_source: str = "rule_based_v1"
    items: list[OrderPreviewItemResponse]


class OrderItemResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_id: UUID
    product_id: UUID
    product_sku: str | None = None
    product_name: str | None = None
    product_hs_code: str | None = None
    product_image_url: str | None = None
    seller_id: UUID | None = None
    quantity: int
    unit_price_usd: Decimal
    line_total_usd: Decimal


class ShipmentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    order_id: UUID
    carrier: str
    tracking_number: str | None
    total_weight_kg: Decimal
    customs_status: str
    shipped_at: datetime | None
    delivered_at: datetime | None
    created_at: datetime


class OrderResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    buyer_id: UUID
    buyer_name: str | None = None
    buyer_email: str | None = None
    buyer_company_name: str | None = None
    order_type: str
    destination_country: str
    currency_code: str
    applied_fx_rate: Decimal
    subtotal_usd: Decimal
    estimated_freight_usd: Decimal
    estimated_duty_usd: Decimal
    total_landed_cost_usd: Decimal
    total_buyer_currency: Decimal
    status: str
    created_at: datetime
    items: list[OrderItemResponse] = Field(default_factory=list)
    shipments: list[ShipmentResponse] = Field(default_factory=list)
