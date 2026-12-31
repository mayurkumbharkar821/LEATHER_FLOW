from io import BytesIO
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy import desc, select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import get_current_user, require_roles
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.user import User
from app.schemas.order import (
    OrderCreateRequest,
    OrderPreviewResponse,
    OrderResponse,
    OrderStatusUpdateRequest,
    ShipmentUpdateRequest,
)
from app.services.invoice_pdf import build_commercial_invoice_pdf
from app.services.orders import (
    create_atomic_order,
    preview_order,
    serialize_order,
    update_order_status_atomic,
    update_shipment_record,
)

router = APIRouter(prefix="/api/orders", tags=["Orders & Shipments"])


@router.post("/preview", response_model=OrderPreviewResponse)
def preview_cart_order(
    payload: OrderCreateRequest,
    db: Session = Depends(get_db),
) -> OrderPreviewResponse:
    return preview_order(db, payload)


@router.post(
    "",
    response_model=OrderResponse,
    status_code=status.HTTP_201_CREATED,
)
def place_order(
    payload: OrderCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> OrderResponse:
    return create_atomic_order(db, current_user, payload)


@router.get("/my", response_model=list[OrderResponse])
def list_my_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[OrderResponse]:
    orders = (
        db.query(Order)
        .options(
            joinedload(Order.items).joinedload(OrderItem.product),
            joinedload(Order.shipments),
            joinedload(Order.buyer),
        )
        .filter(Order.buyer_id == current_user.id)
        .order_by(desc(Order.created_at))
        .all()
    )
    return [serialize_order(o) for o in orders]


@router.get("/seller/incoming", response_model=list[OrderResponse])
def list_seller_incoming_orders(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> list[OrderResponse]:
    query = db.query(Order).options(
        joinedload(Order.items).joinedload(OrderItem.product),
        joinedload(Order.shipments),
        joinedload(Order.buyer),
    )

    if current_user.role != "admin":
        seller_order_ids = (
            select(OrderItem.order_id)
            .join(Product, Product.id == OrderItem.product_id)
            .filter(Product.seller_id == current_user.id)
            .distinct()
        )
        query = query.filter(Order.id.in_(seller_order_ids))

    orders = query.order_by(desc(Order.created_at)).all()
    return [serialize_order(o) for o in orders]


@router.get("/{order_id}/invoice.pdf")
@limiter.limit("30/minute")
def download_order_invoice_pdf(
    request: Request,
    order_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> StreamingResponse:
    order = (
        db.query(Order)
        .options(
            joinedload(Order.items)
            .joinedload(OrderItem.product)
            .joinedload(Product.seller),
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

    is_buyer = order.buyer_id == current_user.id
    is_admin = current_user.role == "admin"
    is_seller_in_order = any(
        oi.product and oi.product.seller_id == current_user.id for oi in order.items
    )

    if not (is_buyer or is_admin or is_seller_in_order):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to download this invoice.",
        )

    pdf_bytes = build_commercial_invoice_pdf(order)
    short_id = str(order.id)[:8].upper()
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="LeatherFlow_Invoice_{short_id}.pdf"'
        },
    )


@router.get("/{order_id}", response_model=OrderResponse)
def get_order_detail(
    order_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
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

    is_buyer = order.buyer_id == current_user.id
    is_admin = current_user.role == "admin"
    is_seller_in_order = any(
        oi.product and oi.product.seller_id == current_user.id for oi in order.items
    )

    if not (is_buyer or is_admin or is_seller_in_order):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to view this order.",
        )

    return serialize_order(order)


@router.patch("/{order_id}/status", response_model=OrderResponse)
def patch_order_status(
    order_id: UUID,
    payload: OrderStatusUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> OrderResponse:
    return update_order_status_atomic(db, order_id, payload.status, current_user)


@router.patch("/{order_id}/shipment", response_model=OrderResponse)
def patch_order_shipment(
    order_id: UUID,
    payload: ShipmentUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("seller", "admin")),
) -> OrderResponse:
    return update_shipment_record(db, order_id, payload, current_user)
