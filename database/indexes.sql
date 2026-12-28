-- LeatherFlow Production Query Indexes (Idempotent)

CREATE INDEX IF NOT EXISTS idx_products_category_active
    ON products (category, is_active);

CREATE INDEX IF NOT EXISTS idx_products_seller_id
    ON products (seller_id);

CREATE INDEX IF NOT EXISTS idx_pricing_tiers_product_qty
    ON pricing_tiers (product_id, min_qty, max_qty);

CREATE INDEX IF NOT EXISTS idx_orders_buyer_created
    ON orders (buyer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_country_created
    ON orders (destination_country, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_type_status
    ON orders (order_type, status);

CREATE INDEX IF NOT EXISTS idx_order_items_product_id
    ON order_items (product_id);

CREATE INDEX IF NOT EXISTS idx_shipments_order_id
    ON shipments (order_id);
