# LeatherFlow

Cross-Border B2B/B2C Leather Goods Export Platform connecting heritage tanneries directly with international boutiques, retailers, and wholesale importers.

## Foundation Scope

- Clean monorepo layout (`database/`, `backend/`, `frontend/`).
- Normalized PostgreSQL 16 schema on **Neon PostgreSQL** with 7 relational tables, foreign keys, unique constraints, and check constraints.
- Flagship responsive **Next.js + TypeScript + Tailwind CSS + Framer Motion** landing page featuring an interactive export quote preview, capability bento grid, and category showcase.

*(FastAPI endpoints and ML pipelines will be added in subsequent milestones.)*

## Repository Structure

```text
Leather_Flow/
├── database/
│   ├── schema.sql
│   └── init_db.py
├── backend/
│   ├── app/
│   │   ├── core/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── routers/
│   │   └── services/
│   ├── ml/
│   │   ├── landed_cost/
│   │   ├── vision/
│   │   ├── forecasting/
│   │   └── artifacts/
│   ├── tests/
│   └── requirements.txt
├── frontend/
├── .env.example
├── .gitignore
└── README.md
```

## Database Setup (Neon PostgreSQL)

1. Create a `.env` file in the repo root based on `.env.example` and paste your Neon connection string:
   ```env
   DATABASE_URL="postgresql://user:password@host/neondb?sslmode=require"
   ```
2. Create the Python virtual environment and install dependencies:
   ```powershell
   python -m venv backend\.venv
   backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   ```
3. Apply and verify the schema live on Neon:
   ```powershell
   backend\.venv\Scripts\python.exe database\init_db.py
   ```
   The script creates all 7 tables idempotently, prints the table list from `information_schema.tables`, and runs a rolled-back `CHECK` constraint test against `pricing_tiers`.

## Frontend Development & Production Build

```powershell
cd frontend
npm install
npm run dev      # Local dev server at http://localhost:3000
npm run build    # Production build + TypeScript verification
```

## Schema Overview

| Table | Purpose |
| :--- | :--- |
| `users` | Buyers, sellers, and platform administrators |
| `exchange_rates` | Reference FX rates anchored to USD |
| `products` | Leather goods catalog with HS codes, weights, MOQ, and inspection metadata |
| `pricing_tiers` | Quantity-based B2C/B2B unit pricing breaks |
| `orders` | Cross-border orders storing locked FX rates and landed cost components |
| `order_items` | Individual product line items per order |
| `shipments` | Carrier tracking numbers and customs clearance lifecycle |
