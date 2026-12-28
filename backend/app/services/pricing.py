from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.exchange_rate import ExchangeRate
from app.models.product import PricingTier, Product
from app.schemas.product import PriceQuoteResponse


def _round_money(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def get_fx_rate(db: Session, currency_code: str) -> tuple[str, Decimal]:
    normalized = (currency_code or "USD").strip().upper()
    if normalized == "USD":
        return "USD", Decimal("1.000000")

    rate_row = (
        db.query(ExchangeRate)
        .filter(ExchangeRate.currency_code == normalized)
        .first()
    )
    if rate_row is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported currency code '{normalized}'.",
        )
    return normalized, Decimal(str(rate_row.rate_to_usd))


def calculate_price_quote(
    db: Session,
    product_id: UUID,
    quantity: int,
    currency_code: str = "USD",
) -> PriceQuoteResponse:
    if quantity < 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Quantity must be at least 1.",
        )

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

    currency, fx_rate = get_fx_rate(db, currency_code)

    # Exact matching tier for quantity
    tier = (
        db.query(PricingTier)
        .filter(
            PricingTier.product_id == product.id,
            PricingTier.min_qty <= quantity,
            (PricingTier.max_qty.is_(None)) | (PricingTier.max_qty >= quantity),
        )
        .order_by(PricingTier.min_qty.desc())
        .first()
    )

    # Fallback: highest qualifying tier <= quantity
    if tier is None:
        tier = (
            db.query(PricingTier)
            .filter(
                PricingTier.product_id == product.id,
                PricingTier.min_qty <= quantity,
            )
            .order_by(PricingTier.min_qty.desc())
            .first()
        )

    base_usd = _round_money(Decimal(str(product.base_price_usd)))
    if tier is not None:
        unit_usd = _round_money(Decimal(str(tier.unit_price_usd)))
        applied_label = tier.tier_label
    else:
        unit_usd = base_usd
        applied_label = "Base Price"

    subtotal_usd = _round_money(unit_usd * quantity)
    unit_converted = _round_money(unit_usd * fx_rate)
    subtotal_converted = _round_money(subtotal_usd * fx_rate)

    if base_usd > 0:
        savings = _round_money(((base_usd - unit_usd) / base_usd) * Decimal("100"))
        if savings < 0:
            savings = Decimal("0.00")
    else:
        savings = Decimal("0.00")

    meets_moq = quantity >= product.moq
    order_type = "B2C" if (quantity < product.moq or quantity < 10) else "B2B"

    return PriceQuoteResponse(
        product_id=product.id,
        quantity=quantity,
        moq=product.moq,
        meets_moq=meets_moq,
        order_type=order_type,
        applied_tier_label=applied_label,
        unit_price_usd=unit_usd,
        subtotal_usd=subtotal_usd,
        currency_code=currency,
        fx_rate=fx_rate,
        unit_price_converted=unit_converted,
        subtotal_converted=subtotal_converted,
        savings_percent_vs_base=savings,
    )
