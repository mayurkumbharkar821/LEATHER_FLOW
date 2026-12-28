-- LeatherFlow PostgreSQL 16 Schema (Neon PostgreSQL)
-- Idempotent normalized schema for cross-border B2B/B2C leather goods export platform

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users (Buyers, Sellers, Admins)
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('buyer', 'seller', 'admin')),
    company_name VARCHAR(150),
    country_code CHAR(2) NOT NULL,
    preferred_currency CHAR(3) NOT NULL DEFAULT 'USD',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Exchange Rates (reference rates relative to USD)
CREATE TABLE IF NOT EXISTS exchange_rates (
    currency_code CHAR(3) PRIMARY KEY,
    rate_to_usd NUMERIC(12,6) NOT NULL CHECK (rate_to_usd > 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Products (Leather goods catalog with HS codes & inspection metadata)
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    sku VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(180) NOT NULL,
    description TEXT,
    category VARCHAR(40) NOT NULL CHECK (category IN ('bag', 'wallet', 'jacket', 'belt', 'accessory')),
    hs_code VARCHAR(12) NOT NULL,
    weight_kg NUMERIC(8,3) NOT NULL CHECK (weight_kg > 0),
    moq INT NOT NULL DEFAULT 1 CHECK (moq >= 1),
    base_price_usd NUMERIC(12,2) NOT NULL CHECK (base_price_usd > 0),
    stock_qty INT NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    image_url TEXT,
    vision_predicted_category VARCHAR(40),
    vision_quality_passed BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Pricing Tiers (Volume/MOQ breaks for B2C and B2B orders)
CREATE TABLE IF NOT EXISTS pricing_tiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    tier_label VARCHAR(40) NOT NULL,
    min_qty INT NOT NULL CHECK (min_qty >= 1),
    max_qty INT CHECK (max_qty IS NULL OR max_qty >= min_qty),
    unit_price_usd NUMERIC(12,2) NOT NULL CHECK (unit_price_usd > 0),
    UNIQUE (product_id, min_qty)
);

-- 5. Orders (Cross-border B2C/B2B orders with locked FX & landed cost breakdown)
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    order_type VARCHAR(10) NOT NULL CHECK (order_type IN ('B2C', 'B2B')),
    destination_country CHAR(2) NOT NULL,
    currency_code CHAR(3) NOT NULL REFERENCES exchange_rates(currency_code),
    applied_fx_rate NUMERIC(12,6) NOT NULL CHECK (applied_fx_rate > 0),
    subtotal_usd NUMERIC(12,2) NOT NULL CHECK (subtotal_usd >= 0),
    estimated_freight_usd NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (estimated_freight_usd >= 0),
    estimated_duty_usd NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (estimated_duty_usd >= 0),
    total_landed_cost_usd NUMERIC(12,2) NOT NULL CHECK (total_landed_cost_usd >= 0),
    total_buyer_currency NUMERIC(14,2) NOT NULL CHECK (total_buyer_currency >= 0),
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'processing', 'shipped', 'delivered', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Order Items (Line items per order)
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    quantity INT NOT NULL CHECK (quantity >= 1),
    unit_price_usd NUMERIC(12,2) NOT NULL CHECK (unit_price_usd > 0),
    line_total_usd NUMERIC(12,2) NOT NULL CHECK (line_total_usd > 0),
    UNIQUE (order_id, product_id)
);

-- 7. Shipments (Carrier tracking & customs clearance state)
CREATE TABLE IF NOT EXISTS shipments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    carrier VARCHAR(60) NOT NULL,
    tracking_number VARCHAR(100) UNIQUE,
    total_weight_kg NUMERIC(10,3) NOT NULL CHECK (total_weight_kg > 0),
    customs_status VARCHAR(30) NOT NULL DEFAULT 'awaiting_clearance' CHECK (customs_status IN ('awaiting_clearance', 'in_customs', 'cleared', 'held')),
    shipped_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helpful indexes for relational lookups
CREATE INDEX IF NOT EXISTS idx_products_seller_id ON products(seller_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_pricing_tiers_product_id ON pricing_tiers(product_id);
CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON shipments(order_id);
