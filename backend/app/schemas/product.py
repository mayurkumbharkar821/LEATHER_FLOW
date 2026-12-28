from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

ProductCategory = Literal["bag", "wallet", "jacket", "belt", "accessory"]


class ExchangeRateResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    currency_code: str
    rate_to_usd: Decimal
    updated_at: datetime


class PricingTierCreate(BaseModel):
    tier_label: str = Field(min_length=1, max_length=40)
    min_qty: int = Field(ge=1)
    max_qty: int | None = Field(default=None, ge=1)
    unit_price_usd: Decimal = Field(gt=0, max_digits=12, decimal_places=2)

    @field_validator("tier_label")
    @classmethod
    def clean_label(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("tier_label cannot be blank.")
        return cleaned

    @model_validator(mode="after")
    def validate_bounds(self) -> "PricingTierCreate":
        if self.max_qty is not None and self.max_qty < self.min_qty:
            raise ValueError("max_qty must be greater than or equal to min_qty.")
        return self


class PricingTierResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    product_id: UUID
    tier_label: str
    min_qty: int
    max_qty: int | None
    unit_price_usd: Decimal
    unit_price_converted: Decimal | None = None


def _validate_non_overlapping_tiers(tiers: list[PricingTierCreate]) -> None:
    if not tiers:
        return
    ordered = sorted(tiers, key=lambda t: t.min_qty)
    for i in range(1, len(ordered)):
        prev = ordered[i - 1]
        curr = ordered[i]
        if prev.max_qty is None:
            raise ValueError(
                f"Tier '{prev.tier_label}' has no upper bound and overlaps with '{curr.tier_label}'."
            )
        if curr.min_qty <= prev.max_qty:
            raise ValueError(
                f"Pricing tiers '{prev.tier_label}' and '{curr.tier_label}' overlap."
            )


class ProductCreate(BaseModel):
    sku: str = Field(min_length=2, max_length=50)
    name: str = Field(min_length=2, max_length=180)
    description: str | None = None
    category: ProductCategory
    hs_code: str = Field(min_length=4, max_length=12)
    weight_kg: Decimal = Field(gt=0, max_digits=8, decimal_places=3)
    moq: int = Field(default=1, ge=1)
    base_price_usd: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    stock_qty: int = Field(default=0, ge=0)
    image_url: str | None = None
    pricing_tiers: list[PricingTierCreate] = Field(default_factory=list)

    @field_validator("sku")
    @classmethod
    def normalize_sku(cls, value: str) -> str:
        return value.strip().upper()

    @field_validator("name", "hs_code")
    @classmethod
    def strip_text(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank.")
        return cleaned

    @model_validator(mode="after")
    def validate_tiers(self) -> "ProductCreate":
        _validate_non_overlapping_tiers(self.pricing_tiers)
        return self


class ProductUpdate(BaseModel):
    sku: str | None = Field(default=None, min_length=2, max_length=50)
    name: str | None = Field(default=None, min_length=2, max_length=180)
    description: str | None = None
    category: ProductCategory | None = None
    hs_code: str | None = Field(default=None, min_length=4, max_length=12)
    weight_kg: Decimal | None = Field(default=None, gt=0, max_digits=8, decimal_places=3)
    moq: int | None = Field(default=None, ge=1)
    base_price_usd: Decimal | None = Field(
        default=None, gt=0, max_digits=12, decimal_places=2
    )
    stock_qty: int | None = Field(default=None, ge=0)
    image_url: str | None = None
    is_active: bool | None = None
    pricing_tiers: list[PricingTierCreate] | None = None

    @field_validator("sku")
    @classmethod
    def normalize_sku(cls, value: str | None) -> str | None:
        return value.strip().upper() if value is not None else None

    @model_validator(mode="after")
    def validate_tiers(self) -> "ProductUpdate":
        if self.pricing_tiers is not None:
            _validate_non_overlapping_tiers(self.pricing_tiers)
        return self


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    seller_id: UUID
    seller_company_name: str | None = None
    seller_name: str | None = None
    seller_country: str | None = None
    sku: str
    name: str
    description: str | None
    category: str
    hs_code: str
    weight_kg: Decimal
    moq: int
    base_price_usd: Decimal
    lowest_tier_price_usd: Decimal | None = None
    currency_code: str = "USD"
    fx_rate: Decimal = Decimal("1.000000")
    base_price_converted: Decimal | None = None
    lowest_tier_price_converted: Decimal | None = None
    stock_qty: int
    image_url: str | None
    vision_predicted_category: str | None
    vision_quality_passed: bool | None
    is_active: bool
    created_at: datetime
    updated_at: datetime
    pricing_tiers: list[PricingTierResponse] = Field(default_factory=list)


class PriceQuoteResponse(BaseModel):
    product_id: UUID
    quantity: int
    moq: int
    meets_moq: bool
    order_type: Literal["B2C", "B2B"]
    applied_tier_label: str
    unit_price_usd: Decimal
    subtotal_usd: Decimal
    currency_code: str
    fx_rate: Decimal
    unit_price_converted: Decimal
    subtotal_converted: Decimal
    savings_percent_vs_base: Decimal
