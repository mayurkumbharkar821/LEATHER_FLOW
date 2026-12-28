"""Set a real bcrypt password hash for Leather@123 on seeded demo accounts."""

import os
from pathlib import Path
import sys

import bcrypt
from dotenv import load_dotenv
import psycopg2

DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "Leather@123")
DEMO_EMAILS = [
    "exports@kanpurheritage.in",
    "trade@calcuttasaddlery.in",
    "buying@mercerandco.com",
    "einkauf@nordhaus-leder.de",
    "sourcing@mayfaircarry.co.uk",
    "procurement@alnoorluxury.ae",
]


def main() -> int:
    repo_root = Path(__file__).resolve().parent.parent
    load_dotenv(dotenv_path=repo_root / ".env")
    database_url = os.getenv("DATABASE_URL")
    if not database_url:
        print("ERROR: DATABASE_URL is not set in root .env", file=sys.stderr)
        return 1

    hashed = bcrypt.hashpw(
        DEMO_PASSWORD.encode("utf-8"),
        bcrypt.gensalt(rounds=12),
    ).decode("utf-8")

    conn = None
    try:
        conn = psycopg2.connect(database_url)
        with conn.cursor() as cur:
            cur.execute(
                """
                UPDATE users
                SET password_hash = %s
                WHERE email = ANY(%s)
                RETURNING email, role;
                """,
                (hashed, DEMO_EMAILS),
            )
            updated = cur.fetchall()
        conn.commit()

        print(f"Updated {len(updated)} demo accounts with real bcrypt hash:")
        for email, role in updated:
            print(f"  - {email} ({role})")
        return 0
    except Exception as exc:
        if conn is not None:
            conn.rollback()
        print(f"ERROR: Failed to update demo passwords: {exc}", file=sys.stderr)
        return 1
    finally:
        if conn is not None:
            conn.close()


if __name__ == "__main__":
    raise SystemExit(main())
