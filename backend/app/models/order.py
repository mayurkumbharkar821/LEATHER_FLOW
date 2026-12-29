from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    CHAR,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Order(Base):
    __tablename__ = "orders"
    __table_args__ = (
        CheckConstraint("order_type IN ('B2C', 'B2B')", name="orders_type_check"),
        CheckConstraint("applied_fx_rate > 0", name="orders_fx_rate_check"),
        CheckConstraint("subtotal_usd >= 0", name="orders_subtotal_check"),
        CheckConstraint("estimated_freight_usd >= 0", name="orders_freight_check"),
        CheckConstraint("estimated_duty_usd >= 0", name="orders_duty_check"),
        CheckConstraint("total_landed_cost_usd >= 0", name="orders_landed_check"),
        CheckConstraint(
            "total_buyer_currency >= 0", name="orders_buyer_currency_check"
        ),
        CheckConstraint(
            "status IN ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')",
            name="orders_status_check",
        ),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid4
    )
    buyer_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    order_type: Mapped[str] = mapped_column(String(10), nullable=False)
    destination_country: Mapped[str] = mapped_column(CHAR(2), nullable=False)
    currency_code: Mapped[str] = mapped_column(
        CHAR(3),
        ForeignKey("exchange_rates.currency_code"),
        nullable=False,
    )
    applied_fx_rate: Mapped[Decimal] = mapped_column(Numeric(12, 6), nullable=False)
    subtotal_usd: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    estimated_freight_usd: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    estimated_duty_usd: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=Decimal("0.00")
    )
    total_landed_cost_usd: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False
    )
    total_buyer_currency: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False
    )
    status: Mapped[str] = mapped_column(
        String(20), nullable=False, default="pending"
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    buyer = relationship("User", lazy="joined")
    items: Mapped[list["OrderItem"]] = relationship(
        "OrderItem",
        back_populates="order",
        cascade="all, delete-orphan",
    )
    shipments: Mapped[list["Shipment"]] = relationship(
        "Shipment",
        back_populates="order",
        cascade="all, delete-orphan",
    )


class OrderItem(Base):
    __tablename__ = "order_items"
    __table_args__ = (
        UniqueConstraint("order_id", "product_id", name="uq_order_items_order_product"),
        CheckConstraint("quantity >= 1", name="order_items_quantity_check"),
        CheckConstraint("unit_price_usd > 0", name="order_items_unit_price_check"),
        CheckConstraint("line_total_usd > 0", name="order_items_line_total_check"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid4
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
    )
    product_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="RESTRICT"),
        nullable=False,
    )
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_price_usd: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    line_total_usd: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    order: Mapped["Order"] = relationship("Order", back_populates="items")
    product = relationship("Product", lazy="joined")


class Shipment(Base):
    __tablename__ = "shipments"
    __table_args__ = (
        CheckConstraint("total_weight_kg > 0", name="shipments_weight_check"),
        CheckConstraint(
            "customs_status IN ('awaiting_clearance', 'in_customs', 'cleared', 'held')",
            name="shipments_customs_status_check",
        ),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid4
    )
    order_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
    )
    carrier: Mapped[str] = mapped_column(String(60), nullable=False)
    tracking_number: Mapped[str | None] = mapped_column(
        String(100), unique=True, nullable=True
    )
    total_weight_kg: Mapped[Decimal] = mapped_column(Numeric(10, 3), nullable=False)
    customs_status: Mapped[str] = mapped_column(
        String(30), nullable=False, default="awaiting_clearance"
    )
    shipped_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    delivered_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    order: Mapped["Order"] = relationship("Order", back_populates="shipments")
