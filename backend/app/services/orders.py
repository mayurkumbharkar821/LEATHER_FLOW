from collections import defaultdict
from datetime import datetime, timezone
from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload, lazyload

from app.models.order import Order, OrderItem, Shipment
from app.models.product import PricingTier, Product
from app.models.user import User
from app.schemas.order import (
    OrderCreateRequest,
    OrderItemResponse,
    OrderPreviewItemResponse,
    OrderPreviewResponse,
    OrderResponse,
    ShipmentResponse,
    ShipmentUpdateRequest,
)
from app.services.pricing import get_fx_rate


def _r2(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _r3(value: Decimal) -> Decimal:
    return value.quantize(Decimal("0.001"), rounding=ROUND_HALF_UP)


# Baseline freight ($/kg) and indicative CIF duty rates by destination lane.
# Brick 6 can swap estimate_baseline_landed_cost() with the trained ML estimator in one place.
_LANE_CONFIG: dict[str, tuple[Decimal, Decimal]] = {
    "US": (Decimal("9.80"), Decimal("0.085")),
    "DE": (Decimal("8.60"), Decimal("0.037")),
    "FR": (Decimal("8.60"), Decimal("0.037")),
    "IT": (Decimal("8.50"), Decimal("0.037")),
    "GB": (Decimal("8.90"), Decimal("0.040")),
    "AE": (Decimal("5.40"), Decimal("0.050")),
    "AU": (Decimal("10.20"), Decimal("0.050")),
    "CA": (Decimal("9.60"), Decimal("0.080")),
    "JP": (Decimal("9.20"), Decimal("0.080")),
    "IN": (Decimal("2.50"), Decimal("0.000")),
}
_DEFAULT_LANE = (Decimal("9.50"), Decimal("0.060"))


def estimate_baseline_landed_cost(
    subtotal_usd: Decimal,
    total_weight_kg: Decimal,
    destination_country: str,
    hs_codes: list[str],
) -> tuple[Decimal, Decimal]:
    """Modular rule-based freight & duty estimator (swappable for ML in Brick 6)."""
    country = destination_country.strip().upper()
    freight_per_kg, base_duty_rate = _LANE_CONFIG.get(country, _DEFAULT_LANE)

    # Light volume economy for heavier air-cargo consolidations
    if total_weight_kg >= Decimal("40"):
        volume_factor = Decimal("0.78")
    elif total_weight_kg >= Decimal("12"):
        volume_factor = Decimal("0.89")
    else:
        volume_factor = Decimal("1.00")

    # Small HS-chapter adjustment for leather apparel (4203.10 carries higher avg tariffs)
    has_outerwear = any(code.strip().startswith("4203.10") for code in hs_codes)
    effective_duty_rate = (
        base_duty_rate + Decimal("0.015")
        if has_outerwear and country not in ("IN",)
        else base_duty_rate
    )

    estimated_freight_usd = _r2(total_weight_kg * freight_per_kg * volume_factor)
    cif_value = subtotal_usd + estimated_freight_usd
    estimated_duty_usd = _r2(cif_value * effective_duty_rate)
    return estimated_freight_usd, estimated_duty_usd


def _merge_requested_items(payload: OrderCreateRequest) -> dict[UUID, int]:
    merged: dict[UUID, int] = defaultdict(int)
    for item in payload.items:
        merged[item.product_id] += item.quantity
    return dict(merged)


def _resolve_tier_for_product(
    db: Session,
    product: Product,
    quantity: int,
) -> tuple[str, Decimal]:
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
    if tier is not None:
        return tier.tier_label, _r2(Decimal(str(tier.unit_price_usd)))
    return "Base Price", _r2(Decimal(str(product.base_price_usd)))


def _determine_order_type(
    total_qty: int,
    line_pairs: list[tuple[Product, int]],
) -> str:
    if total_qty >= 10:
        return "B2B"
    for product, qty in line_pairs:
        if product.moq >= 10 and qty >= product.moq:
            return "B2B"
    return "B2C"


def serialize_order(order: Order) -> OrderResponse:
    buyer = order.buyer
    item_responses = [
        OrderItemResponse(
            id=oi.id,
            order_id=oi.order_id,
            product_id=oi.product_id,
            product_sku=oi.product.sku if oi.product else None,
            product_name=oi.product.name if oi.product else None,
            product_hs_code=oi.product.hs_code if oi.product else None,
            product_image_url=oi.product.image_url if oi.product else None,
            seller_id=oi.product.seller_id if oi.product else None,
            quantity=oi.quantity,
            unit_price_usd=_r2(Decimal(str(oi.unit_price_usd))),
            line_total_usd=_r2(Decimal(str(oi.line_total_usd))),
        )
        for oi in order.items
    ]
    shipment_responses = [ShipmentResponse.model_validate(s) for s in order.shipments]

    return OrderResponse(
        id=order.id,
        buyer_id=order.buyer_id,
        buyer_name=buyer.full_name if buyer else None,
        buyer_email=buyer.email if buyer else None,
        buyer_company_name=buyer.company_name if buyer else None,
        order_type=order.order_type,
        destination_country=order.destination_country.strip(),
        currency_code=order.currency_code.strip(),
        applied_fx_rate=Decimal(str(order.applied_fx_rate)),
        subtotal_usd=_r2(Decimal(str(order.subtotal_usd))),
        estimated_freight_usd=_r2(Decimal(str(order.estimated_freight_usd))),
        estimated_duty_usd=_r2(Decimal(str(order.estimated_duty_usd))),
        total_landed_cost_usd=_r2(Decimal(str(order.total_landed_cost_usd))),
        total_buyer_currency=_r2(Decimal(str(order.total_buyer_currency))),
        status=order.status,
        created_at=order.created_at,
        items=item_responses,
        shipments=shipment_responses,
    )


def preview_order(db: Session, payload: OrderCreateRequest) -> OrderPreviewResponse:
    currency_code, fx_rate = get_fx_rate(db, payload.currency_code)
    merged = _merge_requested_items(payload)
    product_ids = sorted(merged.keys(), key=str)

    products = (
        db.query(Product)
        .filter(Product.id.in_(product_ids), Product.is_active.is_(True))
        .all()
    )
    product_map = {p.id: p for p in products}

    missing = [str(pid) for pid in product_ids if pid not in product_map]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"One or more products are unavailable: {', '.join(missing)}.",
        )

    preview_items: list[OrderPreviewItemResponse] = []
    line_pairs: list[tuple[Product, int]] = []
    hs_codes: list[str] = []
    subtotal_usd = Decimal("0.00")
    total_weight_kg = Decimal("0.000")
    total_qty = 0

    for pid in product_ids:
        product = product_map[pid]
        qty = merged[pid]
        tier_label, unit_usd = _resolve_tier_for_product(db, product, qty)
        line_usd = _r2(unit_usd * qty)
        unit_weight = Decimal(str(product.weight_kg))
        line_weight = _r3(unit_weight * qty)

        subtotal_usd += line_usd
        total_weight_kg += line_weight
        total_qty += qty
        hs_codes.append(product.hs_code)
        line_pairs.append((product, qty))

        preview_items.append(
            OrderPreviewItemResponse(
                product_id=product.id,
                sku=product.sku,
                name=product.name,
                hs_code=product.hs_code,
                image_url=product.image_url,
                quantity=qty,
                unit_weight_kg=unit_weight,
                line_weight_kg=line_weight,
                stock_qty=product.stock_qty,
                in_stock=product.stock_qty >= qty,
                applied_tier_label=tier_label,
                unit_price_usd=unit_usd,
                line_total_usd=line_usd,
                unit_price_buyer_currency=_r2(unit_usd * fx_rate),
                line_total_buyer_currency=_r2(line_usd * fx_rate),
            )
        )

    subtotal_usd = _r2(subtotal_usd)
    total_weight_kg = _r3(total_weight_kg)
    freight_usd, duty_usd = estimate_baseline_landed_cost(
        subtotal_usd=subtotal_usd,
        total_weight_kg=total_weight_kg,
        destination_country=payload.destination_country,
        hs_codes=hs_codes,
    )
    total_landed_usd = _r2(subtotal_usd + freight_usd + duty_usd)
    order_type = _determine_order_type(total_qty, line_pairs)

    return OrderPreviewResponse(
        order_type=order_type,  # type: ignore[arg-type]
        destination_country=payload.destination_country,
        currency_code=currency_code,
        applied_fx_rate=fx_rate,
        total_quantity=total_qty,
        total_weight_kg=total_weight_kg,
        subtotal_usd=subtotal_usd,
        estimated_freight_usd=freight_usd,
        estimated_duty_usd=duty_usd,
        total_landed_cost_usd=total_landed_usd,
        subtotal_buyer_currency=_r2(subtotal_usd * fx_rate),
        estimated_freight_buyer_currency=_r2(freight_usd * fx_rate),
        estimated_duty_buyer_currency=_r2(duty_usd * fx_rate),
        total_buyer_currency=_r2(total_landed_usd * fx_rate),
        items=preview_items,
    )


def create_atomic_order(
    db: Session,
    buyer: User,
    payload: OrderCreateRequest,
) -> OrderResponse:
    """Place an ACID-safe order with deterministic row-level product locks."""
    merged = _merge_requested_items(payload)
    product_ids = sorted(merged.keys(), key=str)

    try:
        currency_code, fx_rate = get_fx_rate(db, payload.currency_code)

        # Deterministic lock ordering prevents deadlocks across concurrent checkouts
        locked_products = (
            db.query(Product)
            .options(lazyload(Product.seller))
            .filter(Product.id.in_(product_ids))
            .order_by(Product.id.asc())
            .with_for_update(of=Product)
            .all()
        )
        product_map = {p.id: p for p in locked_products}

        subtotal_usd = Decimal("0.00")
        total_weight_kg = Decimal("0.000")
        total_qty = 0
        hs_codes: list[str] = []
        line_records: list[tuple[Product, int, Decimal, Decimal]] = []

        for pid in product_ids:
            product = product_map.get(pid)
            qty = merged[pid]
            if product is None or not product.is_active:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail=f"Product '{pid}' does not exist or is inactive.",
                )
            if product.stock_qty < qty:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=(
                        f"Insufficient stock for '{product.name}' ({product.sku}): "
                        f"requested {qty}, available {product.stock_qty}."
                    ),
                )

            _tier_label, unit_usd = _resolve_tier_for_product(db, product, qty)
            line_usd = _r2(unit_usd * qty)
            subtotal_usd += line_usd
            total_weight_kg += Decimal(str(product.weight_kg)) * qty
            total_qty += qty
            hs_codes.append(product.hs_code)
            line_records.append((product, qty, unit_usd, line_usd))

        subtotal_usd = _r2(subtotal_usd)
        total_weight_kg = _r3(total_weight_kg)
        freight_usd, duty_usd = estimate_baseline_landed_cost(
            subtotal_usd=subtotal_usd,
            total_weight_kg=total_weight_kg,
            destination_country=payload.destination_country,
            hs_codes=hs_codes,
        )
        total_landed_usd = _r2(subtotal_usd + freight_usd + duty_usd)
        total_buyer_currency = _r2(total_landed_usd * fx_rate)
        order_type = _determine_order_type(
            total_qty, [(p, q) for p, q, _, _ in line_records]
        )

        order = Order(
            buyer_id=buyer.id,
            order_type=order_type,
            destination_country=payload.destination_country,
            currency_code=currency_code,
            applied_fx_rate=fx_rate,
            subtotal_usd=subtotal_usd,
            estimated_freight_usd=freight_usd,
            estimated_duty_usd=duty_usd,
            total_landed_cost_usd=total_landed_usd,
            total_buyer_currency=total_buyer_currency,
            status="pending",
        )
        db.add(order)
        db.flush()

        for product, qty, unit_usd, line_usd in line_records:
            product.stock_qty -= qty
            db.add(
                OrderItem(
                    order_id=order.id,
                    product_id=product.id,
                    quantity=qty,
                    unit_price_usd=unit_usd,
                    line_total_usd=line_usd,
                )
            )

        db.add(
            Shipment(
                order_id=order.id,
                carrier=payload.carrier,
                tracking_number=None,
                total_weight_kg=total_weight_kg,
                customs_status="awaiting_clearance",
            )
        )

        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise

    loaded = (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.product),
            joinedload(Order.shipments),
            joinedload(Order.buyer),
        )
        .filter(Order.id == order.id)
        .first()
    )
    return serialize_order(loaded)


def update_order_status_atomic(
    db: Session,
    order_id: UUID,
    new_status: str,
    actor: User,
) -> OrderResponse:
    try:
        order = (
            db.query(Order)
            .options(
                joinedload(Order.items).joinedload(OrderItem.product),
                joinedload(Order.shipments),
                joinedload(Order.buyer),
            )
            .filter(Order.id == order_id)
            .first()
        )
        if order is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Order not found.",
            )

        if actor.role != "admin":
            seller_owns_item = any(
                oi.product and oi.product.seller_id == actor.id for oi in order.items
            )
            if not seller_owns_item:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You can only update orders containing your products.",
                )

        previous_status = order.status
        order.status = new_status

        # Restore product stock atomically when transitioning into cancelled
        if new_status == "cancelled" and previous_status != "cancelled":
            item_map = {oi.product_id: oi.quantity for oi in order.items}
            locked_products = (
                db.query(Product)
                .options(lazyload(Product.seller))
                .filter(Product.id.in_(sorted(item_map.keys(), key=str)))
                .order_by(Product.id.asc())
                .with_for_update(of=Product)
                .all()
            )
            for prod in locked_products:
                prod.stock_qty += item_map[prod.id]

        # Record delivered_at on shipments when order reaches delivered
        if new_status == "delivered":
            now = datetime.now(timezone.utc)
            for sh in order.shipments:
                if sh.shipped_at is None:
                    sh.shipped_at = now
                if sh.delivered_at is None:
                    sh.delivered_at = now

        db.commit()
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise

    loaded = (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.product),
            joinedload(Order.shipments),
            joinedload(Order.buyer),
        )
        .filter(Order.id == order_id)
        .first()
    )
    return serialize_order(loaded)


def update_shipment_record(
    db: Session,
    order_id: UUID,
    payload: ShipmentUpdateRequest,
    actor: User,
) -> OrderResponse:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.product),
            joinedload(Order.shipments),
            joinedload(Order.buyer),
        )
        .filter(Order.id == order_id)
        .first()
    )
    if order is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Order not found.",
        )

    if actor.role != "admin":
        seller_owns_item = any(
            oi.product and oi.product.seller_id == actor.id for oi in order.items
        )
        if not seller_owns_item:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update shipments for orders containing your products.",
            )

    shipment = order.shipments[0] if order.shipments else None
    if shipment is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Shipment record not found for this order.",
        )

    if payload.carrier is not None:
        shipment.carrier = payload.carrier
    if payload.tracking_number is not None:
        shipment.tracking_number = payload.tracking_number
    if payload.customs_status is not None:
        shipment.customs_status = payload.customs_status
        now = datetime.now(timezone.utc)
        if payload.customs_status in ("in_customs", "cleared") and shipment.shipped_at is None:
            shipment.shipped_at = now
        if order.status == "delivered" and shipment.delivered_at is None:
            shipment.delivered_at = now

    try:
        db.commit()
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Could not update shipment (tracking number may already exist): {exc}",
        ) from exc

    loaded = (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.product),
            joinedload(Order.shipments),
            joinedload(Order.buyer),
        )
        .filter(Order.id == order_id)
        .first()
    )
    return serialize_order(loaded)
