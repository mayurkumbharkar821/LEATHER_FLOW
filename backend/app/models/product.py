from datetime import datetime
from decimal import Decimal
from uuid import UUID, uuid4

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Product(Base):
    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint(
            "category IN ('bag', 'wallet', 'jacket', 'belt', 'accessory')",
            name="products_category_check",
        ),
        CheckConstraint("weight_kg > 0", name="products_weight_kg_check"),
        CheckConstraint("moq >= 1", name="products_moq_check"),
        CheckConstraint("base_price_usd > 0", name="products_base_price_usd_check"),
        CheckConstraint("stock_qty >= 0", name="products_stock_qty_check"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid4
    )
    seller_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    sku: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    name: Mapped[str] = mapped_column(String(180), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    hs_code: Mapped[str] = mapped_column(String(12), nullable=False)
    weight_kg: Mapped[Decimal] = mapped_column(Numeric(8, 3), nullable=False)
    moq: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    base_price_usd: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    stock_qty: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    vision_predicted_category: Mapped[str | None] = mapped_column(
        String(40), nullable=True
    )
    vision_quality_passed: Mapped[bool | None] = mapped_column(
        Boolean, nullable=True, default=True
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    pricing_tiers: Mapped[list["PricingTier"]] = relationship(
        "PricingTier",
        back_populates="product",
        order_by="PricingTier.min_qty.asc()",
        cascade="all, delete-orphan",
    )
    seller = relationship("User", lazy="joined")


class PricingTier(Base):
    __tablename__ = "pricing_tiers"
    __table_args__ = (
        UniqueConstraint("product_id", "min_qty", name="uq_pricing_tiers_product_min"),
        CheckConstraint("min_qty >= 1", name="pricing_tiers_min_qty_check"),
        CheckConstraint(
            "max_qty IS NULL OR max_qty >= min_qty",
            name="pricing_tiers_max_qty_check",
        ),
        CheckConstraint("unit_price_usd > 0", name="pricing_tiers_unit_price_check"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, default=uuid4
    )
    product_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
    )
    tier_label: Mapped[str] = mapped_column(String(40), nullable=False)
    min_qty: Mapped[int] = mapped_column(Integer, nullable=False)
    max_qty: Mapped[int | None] = mapped_column(Integer, nullable=True)
    unit_price_usd: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)

    product: Mapped["Product"] = relationship("Product", back_populates="pricing_tiers")
