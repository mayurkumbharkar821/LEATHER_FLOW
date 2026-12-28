"""Apply indexes and idempotent seed data to Neon PostgreSQL, then verify."""

import os
from pathlib import Path
import sys

from dotenv import load_dotenv
import psycopg2

EXPECTED_TABLES = [
    "exchange_rates",
    "order_items",
    "orders",
    "pricing_tiers",
    "products",
    "shipments",
    "users",
]


def get_row_counts(cur) -> dict[str, int]:
    counts: dict[str, int] = {}
    for table in EXPECTED_TABLES:
        cur.execute(f"SELECT COUNT(*) FROM {table};")
        counts[table] = int(cur.fetchone()[0])
    return counts


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    env_path = repo_root / ".env"
    indexes_path = repo_root / "database" / "indexes.sql"
    seed_path = repo_root / "database" / "seed.sql"

    load_dotenv(dotenv_path=env_path)
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        print(f"ERROR: DATABASE_URL is not set in {env_path}", file=sys.stderr)
        return 1

    indexes_sql = indexes_path.read_text(encoding="utf-8")
    seed_sql = seed_path.read_text(encoding="utf-8")

    conn = None
    try:
        print("Connecting to Neon PostgreSQL...")
        conn = psycopg2.connect(database_url)
        conn.autocommit = False

        with conn.cursor() as cur:
            print("Applying database/indexes.sql...")
            cur.execute(indexes_sql)
            print("Applying database/seed.sql (first pass)...")
            cur.execute(seed_sql)
        conn.commit()

        # (a) Row counts of all 7 tables
        with conn.cursor() as cur:
            counts_first = get_row_counts(cur)

        print("\n=== (a) Table Row Counts ===")
        all_positive = True
        for table in EXPECTED_TABLES:
            count = counts_first[table]
            status = "PASS" if count > 0 else "FAIL"
            if count <= 0:
                all_positive = False
            print(f"  [{status}] {table:<16} {count:>4} rows")
        if not all_positive:
            print("ERROR: One or more tables have 0 rows!", file=sys.stderr)
            return 1

        # (b) Live bulk-pricing lookup test at qty = 1, 25, 75
        test_sku = "LF-BG-101"
        print(f"\n=== (b) Bulk-Pricing Tier Lookup ({test_sku}) ===")
        with conn.cursor() as cur:
            for qty in (1, 25, 75):
                cur.execute(
                    """
                    SELECT p.sku, pt.tier_label, pt.min_qty, pt.max_qty, pt.unit_price_usd
                    FROM products p
                    JOIN pricing_tiers pt ON pt.product_id = p.id
                    WHERE p.sku = %s
                      AND %s >= pt.min_qty
                      AND (pt.max_qty IS NULL OR %s <= pt.max_qty)
                    LIMIT 1;
                    """,
                    (test_sku, qty, qty),
                )
                row = cur.fetchone()
                if row is None:
                    print(f"  [FAIL] No tier resolved for qty={qty}", file=sys.stderr)
                    return 1
                sku, tier_label, min_q, max_q, unit_price = row
                range_str = f"{min_q}-{max_q}" if max_q is not None else f"{min_q}+"
                print(
                    f"  [PASS] qty={qty:>2} -> {tier_label:<18} ({range_str:<7}) | ${unit_price}/unit"
                )

        # (c) Live JOIN query: total USD revenue grouped by destination_country and order_type
        print("\n=== (c) Export Revenue by Destination & Order Type ===")
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    o.destination_country,
                    o.order_type,
                    COUNT(DISTINCT o.id) AS order_count,
                    SUM(oi.quantity) AS total_units,
                    ROUND(SUM(oi.line_total_usd), 2) AS product_revenue_usd,
                    ROUND((
                        SELECT SUM(o2.total_landed_cost_usd)
                        FROM orders o2
                        WHERE o2.destination_country = o.destination_country
                          AND o2.order_type = o.order_type
                    ), 2) AS total_landed_usd
                FROM orders o
                JOIN order_items oi ON oi.order_id = o.id
                GROUP BY o.destination_country, o.order_type
                ORDER BY o.destination_country, o.order_type;
                """
            )
            rows = cur.fetchall()
            print(
                f"  {'Country':<8} {'Type':<5} {'Orders':>6} {'Units':>7} {'Product USD':>13} {'Landed USD':>13}"
            )
            print("  " + "-" * 58)
            for country, order_type, order_cnt, units, prod_rev, landed in rows:
                print(
                    f"  {country:<8} {order_type:<5} {order_cnt:>6} {units:>7} ${prod_rev:>12,.2f} ${landed:>12,.2f}"
                )

        # (d) Idempotency check: re-run seed.sql and compare row counts
        print("\n=== (d) Idempotency Check (Re-running seed.sql) ===")
        with conn.cursor() as cur:
            cur.execute(seed_sql)
        conn.commit()

        with conn.cursor() as cur:
            counts_second = get_row_counts(cur)

        if counts_first != counts_second:
            print(
                f"  [FAIL] Row counts changed after re-run!\n  Before: {counts_first}\n  After:  {counts_second}",
                file=sys.stderr,
            )
            return 1
        print("  [PASS] Re-running seed.sql produced zero duplicate rows.")

        # Confirm all 8 indexes exist
        expected_indexes = {
            "idx_products_category_active",
            "idx_products_seller_id",
            "idx_pricing_tiers_product_qty",
            "idx_orders_buyer_created",
            "idx_orders_country_created",
            "idx_orders_type_status",
            "idx_order_items_product_id",
            "idx_shipments_order_id",
        }
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT indexname
                FROM pg_indexes
                WHERE schemaname = 'public'
                  AND indexname = ANY(%s);
                """,
                (list(expected_indexes),),
            )
            found_indexes = {r[0] for r in cur.fetchall()}

        missing_idx = sorted(expected_indexes - found_indexes)
        if missing_idx:
            print(f"  [FAIL] Missing indexes: {missing_idx}", file=sys.stderr)
            return 1
        print(f"\nPASS: All {len(expected_indexes)} production indexes verified.")
        print("ALL BRICK 2 CHECKS PASSED.")
        return 0

    except Exception as exc:
        if conn is not None:
            conn.rollback()
        print(f"ERROR: seed_db.py failed: {exc}", file=sys.stderr)
        return 1
    finally:
        if conn is not None:
            conn.close()


if __name__ == "__main__":
    raise SystemExit(main())
