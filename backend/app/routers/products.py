from decimal import Decimal, ROUND_HALF_UP
from uuid import UUID

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy import asc, desc, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import bearer_scheme, decode_access_token, require_roles
from app.models.exchange_rate import ExchangeRate
from app.models.product import PricingTier, Product
from app.models.user import User
from app.schemas.product import (
    ExchangeRateResponse,
    PriceQuoteResponse,
    PricingTierResponse,
    ProductCreate,
    ProductResponse,
    ProductUpdate,
)
from app.services.pricing import calculate_price_quote, get_fx_rate
from app.services.storage import upload_product_image

router = APIRouter(tags=["Catalog & Pricing"])


def _r2(val: Decimal) -> Decimal:
    return val.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _serialize_product(
    product: Product,
    currency_code: str,
    fx_rate: Decimal,
) -> ProductResponse:
    tier_responses: list[PricingTierResponse] = []
    lowest_usd: Decimal | None = None

    for t in sorted(product.pricing_tiers, key=lambda x: x.min_qty):
        unit_usd = _r2(Decimal(str(t.unit_price_usd)))
        if lowest_usd is None or unit_usd < lowest_usd:
            lowest_usd = unit_usd
        tier_responses.append(
            PricingTierResponse(
                id=t.id,
                product_id=t.product_id,
                tier_label=t.tier_label,
                min_qty=t.min_qty,
                max_qty=t.max_qty,
                unit_price_usd=unit_usd,
                unit_price_converted=_r2(unit_usd * fx_rate),
            )
        )

    base_usd = _r2(Decimal(str(product.base_price_usd)))
    if lowest_usd is None:
        lowest_usd = base_usd

    seller = product.seller
    return ProductResponse(
        id=product.id,
        seller_id=product.seller_id,
        seller_company_name=seller.company_name if seller else None,
        seller_name=seller.full_name if seller else None,
        seller_country=seller.country_code.strip() if seller and seller.country_code else None,
        sku=product.sku,
        name=product.name,
        description=product.description,
        category=product.category,
        hs_code=product.hs_code,
        weight_kg=Decimal(str(product.weight_kg)),
        moq=product.moq,
        base_price_usd=base_usd,
        lowest_tier_price_usd=lowest_usd,
        currency_code=currency_code,
        fx_rate=fx_rate,
        base_price_converted=_r2(base_usd * fx_rate),
        lowest_tier_price_converted=_r2(lowest_usd * fx_rate),
        stock_qty=product.stock_qty,
        image_url=product.image_url,
        vision_predicted_category=product.vision_predicted_category,
        vision_quality_passed=product.vision_quality_passed,
        is_active=product.is_active,
        created_at=product.created_at,
        updated_at=product.updated_at,
        pricing_tiers=tier_responses,
    )


def _optional_seller_id(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> UUID | None:
    if credentials is None or not credentials.credentials:
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        sub = payload.get("sub")
        return UUID(str(sub)) if sub else None
    except Exception:
        return None


@router.get("/api/exchange-rates", response_model=list[ExchangeRateResponse])
def list_exchange_rates(db: Session = Depends(get_db)) -> list[ExchangeRateResponse]:
    rates = db.query(ExchangeRate).order_by(ExchangeRate.currency_code.asc()).all()
    return [ExchangeRateResponse.model_validate(r) for r in rates]


@router.get("/api/products", response_model=list[ProductResponse])
def list_products(
    category: str | None = Query(default=None),
    search: str | None = Query(default=None),
    currency: str = Query(default="USD"),
    min_price: Decimal | None = Query(default=None, ge=0),
    max_price: Decimal | None = Query(default=None, ge=0),
    seller_only: bool = Query(default=False),
    sort: str = Query(default="newest"),
    db: Session = Depends(get_db),
    current_user_id: UUID | None = Depends(_optional_seller_id),
) -> list[ProductResponse]:
    currency_code, fx_rate = get_fx_rate(db, currency)

    query = (
        db.query(Product)
        .options(joinedload(Product.pricing_tiers), joinedload(Product.seller))
        .filter(Product.is_active.is_(True))
    )

    if category and category.lower() != "all":
        query = query.filter(Product.category == category.strip().lower())

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(term),
                Product.sku.ilike(term),
                Product.hs_code.ilike(term),
                Product.description.ilike(term),
            )
        )

    if min_price is not None:
        query = query.filter(Product.base_price_usd >= min_price)

    if max_price is not None:
        query = query.filter(Product.base_price_usd <= max_price)

    if seller_only:
        if current_user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required to filter seller products.",
            )
        query = query.filter(Product.seller_id == current_user_id)

    if sort == "price_asc":
        query = query.order_by(asc(Product.base_price_usd))
    elif sort == "price_desc":
        query = query.order_by(desc(Product.base_price_usd))
    else:
        query = query.order_by(desc(Product.created_at))

    products = query.all()
    return [_serialize_product(p, currency_code, fx_rate) for p in products]


@router.post("/api/products/upload-image")
async def upload_image(
    file: UploadFile = File(...),
    _seller: User = Depends(require_roles("seller", "admin")),
) -> dict[str, str]:
    file_bytes = await file.read()
    secure_url = upload_product_image(file_bytes, file.filename or "")
    return {"image_url": secure_url}


@router.get("/api/products/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: UUID,
    currency: str = Query(default="USD"),
    db: Session = Depends(get_db),
) -> ProductResponse:
    currency_code, fx_rate = get_fx_rate(db, currency)

    product = (
        db.query(Product)
        .options(joinedload(Product.pricing_tiers), joinedload(Product.seller))
        .filter(Product.id == product_id, Product.is_active.is_(True))
        .first()
    )
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    return _serialize_product(product, currency_code, fx_rate)


@router.get(
    "/api/products/{product_id}/price-quote",
    response_model=PriceQuoteResponse,
)
def get_product_price_quote(
    product_id: UUID,
    qty: int = Query(default=1, ge=1),
    currency: str = Query(default="USD"),
    db: Session = Depends(get_db),
) -> PriceQuoteResponse:
    return calculate_price_quote(db, product_id, qty, currency)


@router.post(
    "/api/products",
    response_model=ProductResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> ProductResponse:
    existing = db.query(Product).filter(Product.sku == payload.sku).first()
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A product with SKU '{payload.sku}' already exists.",
        )

    product = Product(
        seller_id=current_user.id,
        sku=payload.sku,
        name=payload.name,
        description=payload.description,
        category=payload.category,
        hs_code=payload.hs_code,
        weight_kg=payload.weight_kg,
        moq=payload.moq,
        base_price_usd=payload.base_price_usd,
        stock_qty=payload.stock_qty,
        image_url=payload.image_url,
        vision_predicted_category=payload.category,
        vision_quality_passed=True,
        is_active=True,
    )

    try:
        db.add(product)
        db.flush()

        for tier in sorted(payload.pricing_tiers, key=lambda t: t.min_qty):
            db.add(
                PricingTier(
                    product_id=product.id,
                    tier_label=tier.tier_label,
                    min_qty=tier.min_qty,
                    max_qty=tier.max_qty,
                    unit_price_usd=tier.unit_price_usd,
                )
            )
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Product SKU or pricing tier constraint conflict.",
        ) from exc

    db.refresh(product)
    loaded = (
        db.query(Product)
        .options(joinedload(Product.pricing_tiers), joinedload(Product.seller))
        .filter(Product.id == product.id)
        .first()
    )
    return _serialize_product(loaded, "USD", Decimal("1.000000"))


@router.put("/api/products/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: UUID,
    payload: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> ProductResponse:
    product = (
        db.query(Product)
        .options(joinedload(Product.pricing_tiers), joinedload(Product.seller))
        .filter(Product.id == product_id)
        .first()
    )
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    if current_user.role != "admin" and product.seller_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only update your own products.",
        )

    update_fields = payload.model_dump(exclude_unset=True, exclude={"pricing_tiers"})
    if "sku" in update_fields and update_fields["sku"] != product.sku:
        dup = (
            db.query(Product)
            .filter(Product.sku == update_fields["sku"], Product.id != product.id)
            .first()
        )
        if dup is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"SKU '{update_fields['sku']}' is already in use.",
            )

    for key, value in update_fields.items():
        setattr(product, key, value)

    if payload.pricing_tiers is not None:
        product.pricing_tiers.clear()
        db.flush()
        for tier in sorted(payload.pricing_tiers, key=lambda t: t.min_qty):
            product.pricing_tiers.append(
                PricingTier(
                    product_id=product.id,
                    tier_label=tier.tier_label,
                    min_qty=tier.min_qty,
                    max_qty=tier.max_qty,
                    unit_price_usd=tier.unit_price_usd,
                )
            )

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Update violated a uniqueness or tier constraint.",
        ) from exc

    db.refresh(product)
    loaded = (
        db.query(Product)
        .options(joinedload(Product.pricing_tiers), joinedload(Product.seller))
        .filter(Product.id == product.id)
        .first()
    )
    return _serialize_product(loaded, "USD", Decimal("1.000000"))


@router.delete("/api/products/{product_id}")
def archive_product(
    product_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> dict[str, str | bool]:
    product = db.query(Product).filter(Product.id == product_id).first()
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found.",
        )

    if current_user.role != "admin" and product.seller_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only archive your own products.",
        )

    product.is_active = False
    db.commit()
    return {"status": "archived", "product_id": str(product.id), "is_active": False}
