"""Initialize and verify the LeatherFlow schema on Neon PostgreSQL."""

import os
from pathlib import Path
import sys
import uuid

from dotenv import load_dotenv
import psycopg2
from psycopg2 import errors

EXPECTED_TABLES = {
    "users",
    "exchange_rates",
    "products",
    "pricing_tiers",
    "orders",
    "order_items",
    "shipments",
}


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    env_path = repo_root / ".env"
    schema_path = repo_root / "database" / "schema.sql"

    load_dotenv(dotenv_path=env_path)
    database_url = os.getenv("DATABASE_URL")

    if not database_url:
        print(f"ERROR: DATABASE_URL is not set in {env_path}", file=sys.stderr)
        return 1

    if not schema_path.exists():
        print(f"ERROR: Schema file not found at {schema_path}", file=sys.stderr)
        return 1

    schema_sql = schema_path.read_text(encoding="utf-8")

    conn = None
    try:
        print("Connecting to Neon PostgreSQL via DATABASE_URL...")
        conn = psycopg2.connect(database_url)
        conn.autocommit = False

        with conn.cursor() as cur:
            print("Applying database/schema.sql...")
            cur.execute(schema_sql)
        conn.commit()
        print("Schema applied successfully.")

        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT table_name
                FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_type = 'BASE TABLE'
                ORDER BY table_name;
                """
            )
            found_tables = [row[0] for row in cur.fetchall()]

        print("\nPublic tables found:")
        for name in found_tables:
            print(f"  - {name}")

        missing = sorted(EXPECTED_TABLES - set(found_tables))
        if missing:
            print(f"\nERROR: Missing expected tables: {missing}", file=sys.stderr)
            return 1
        print(f"\nPASS: All {len(EXPECTED_TABLES)} expected tables exist.")

        # Rolled-back CHECK constraint test on pricing_tiers (max_qty < min_qty)
        print("\nRunning rolled-back CHECK constraint test on pricing_tiers...")
        with conn.cursor() as cur:
            test_email = f"verify-{uuid.uuid4()}@leatherflow.local"
            test_sku = f"VERIFY-{uuid.uuid4().hex[:8].upper()}"

            cur.execute(
                """
                INSERT INTO users (full_name, email, password_hash, role, company_name, country_code)
                VALUES (%s, %s, %s, 'seller', 'Verify Tannery', 'IN')
                RETURNING id;
                """,
                ("Schema Verify Seller", test_email, "not-a-real-hash"),
            )
            seller_id = cur.fetchone()[0]

            cur.execute(
                """
                INSERT INTO products (seller_id, sku, name, category, hs_code, weight_kg, moq, base_price_usd, stock_qty)
                VALUES (%s, %s, 'Verification Satchel', 'bag', '4202.21', 1.250, 1, 185.00, 10)
                RETURNING id;
                """,
                (seller_id, test_sku),
            )
            product_id = cur.fetchone()[0]

            cur.execute("SAVEPOINT invalid_tier_test;")
            try:
                cur.execute(
                    """
                    INSERT INTO pricing_tiers (product_id, tier_label, min_qty, max_qty, unit_price_usd)
                    VALUES (%s, 'Invalid Tier', 20, 5, 140.00);
                    """,
                    (product_id,),
                )
                print(
                    "ERROR: pricing_tiers CHECK constraint did NOT reject max_qty < min_qty!",
                    file=sys.stderr,
                )
                conn.rollback()
                return 1
            except errors.CheckViolation:
                cur.execute("ROLLBACK TO SAVEPOINT invalid_tier_test;")
                print(
                    "PASS: pricing_tiers CHECK constraint properly rejected max_qty (5) < min_qty (20)."
                )
            finally:
                conn.rollback()

        print("\nNeon database initialization and verification complete.")
        return 0

    except Exception as exc:
        if conn is not None:
            conn.rollback()
        print(f"ERROR: Database operation failed: {exc}", file=sys.stderr)
        return 1
    finally:
        if conn is not None:
            conn.close()


if __name__ == "__main__":
    raise SystemExit(main())
