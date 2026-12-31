# LeatherFlow

**Cross-Border B2B & B2C Leather Goods Export Platform** — connecting heritage Indian tanneries directly with international boutiques, retailers, and wholesale importers.

---

## Architecture & Core Capabilities

- **Multi-Currency Storefront & Bulk Pricing Engine**: Live MOQ tier breaks (`Retail`, `Wholesale`, `Export Bulk`, `Container Bulk`), real-time currency conversion (`USD`, `EUR`, `GBP`, `AED`, `INR`, `AUD`, `CAD`, `JPY`), and live landed-cost previews.
- **Role-Based Auth & Security**: `bcrypt` password hashing, `PyJWT` (`HS256`) bearer authentication, `buyer`/`seller`/`admin` RBAC guards, `slowapi` rate limiting (`15/min` on auth, `30/min` on forecast & PDF generation), structured JSON access logging with `X-Request-ID`, and strict HTTP security headers.
- **Atomic Order Execution**: ACID-safe PostgreSQL transactions with deterministic row-level locking (`.with_for_update(of=Product)`), automatic stock deduction & restore on cancellation, FX rate snapshots, and customs shipment tracking.
- **Seller Studio & Media Pipeline**: Drag-and-drop **Cloudinary** product uploads (magic-byte verified JPEG/PNG/WEBP, 5 MB limit), dynamic pricing-tier builder, incoming order fulfillment desk, and soft-delete archiving.
- **Export Analytics & BI**: Parameterized PostgreSQL analytical queries (CTEs, `DATE_TRUNC`, conditional `FILTER` aggregates, running window functions), interactive **Recharts** visualizations, and authenticated CSV report streaming.
- **Demand Forecasting & Commercial Invoice PDFs**: Explainable `numpy` EWMA + dampened trend forecasting (6-week actual + 4-week projected, 45-day cover batch rounding to multiples of 5), restock urgency alerts, and pure-Python **ReportLab** customs-ready Commercial Invoice PDFs (`INV-{short_id}`, HS codes, incoterms, origin declaration).
- **Modular Landed-Cost Architecture**: Currently powered by the modular rule-based `estimate_baseline_landed_cost()` helper in `backend/app/services/orders.py`; `/health` reports `ml_model_loaded` dynamically from `backend/ml/artifacts/*.joblib` once a trained regression model artifact is added.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Framer Motion, Recharts, Lucide Icons |
| **Backend** | FastAPI, SQLAlchemy 2.1, Pydantic v2, PyJWT, bcrypt, slowapi, ReportLab, NumPy, Cloudinary SDK |
| **Database** | Neon Serverless PostgreSQL 16 (`psycopg2-binary`, connection pooling with `pool_pre_ping` & `pool_recycle`) |
| **CI & Deploy** | GitHub Actions CI (`.github/workflows/ci.yml`), Render (`render.yaml`), Vercel |

---

## Repository Layout

```text
Leather_Flow/
├── database/
│   ├── schema.sql                # Normalized 7-table PostgreSQL 16 schema
│   ├── indexes.sql               # 8 production query indexes
│   ├── seed.sql                  # Idempotent export seed dataset
│   ├── init_db.py                # Schema apply + CHECK constraint verification
│   ├── seed_db.py                # Indexes + seed + revenue/idempotency checks
│   └── update_demo_passwords.py  # bcrypt hashes for seeded demo accounts
├── backend/
│   ├── app/
│   │   ├── core/                 # config, database pool, security, middleware, rate_limit
│   │   ├── models/               # SQLAlchemy ORM models (user, product, order, exchange_rate)
│   │   ├── schemas/              # Pydantic v2 request/response contracts
│   │   ├── routers/              # auth, products, orders, analytics, forecast
│   │   ├── services/             # pricing, storage, orders, analytics, forecasting, invoice_pdf
│   │   └── main.py
│   ├── ml/artifacts/             # Drop-in location for trained *.joblib models
│   ├── tests/                    # pytest suites (auth, products, orders, analytics, forecast, hardening)
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── app/                  # /, /catalog, /catalog/[id], /checkout, /orders, /login, /register, /seller/*
│       ├── components/           # Navbar, HeroSection, CartDrawer, SellerStudioTabs, Bento, Showcase, Footer
│       ├── context/              # AuthContext, CurrencyContext, CartContext
│       └── lib/                  # api.ts, tradeData.ts
├── .github/workflows/ci.yml
├── render.yaml
└── .env.example
```

---

## Local Setup (Windows PowerShell)

1. **Configure `.env`** (copy from `.env.example` and add your Neon & Cloudinary credentials):
   ```powershell
   Copy-Item .env.example .env
   ```
2. **Backend Setup & Database Seed**:
   ```powershell
   python -m venv backend\.venv
   backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
   backend\.venv\Scripts\python.exe database\init_db.py
   backend\.venv\Scripts\python.exe database\seed_db.py
   backend\.venv\Scripts\python.exe database\update_demo_passwords.py
   ```
3. **Run API & Tests**:
   ```powershell
   cd backend
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
   .\.venv\Scripts\python.exe -m pytest tests -v
   ```
4. **Run Frontend**:
   ```powershell
   cd frontend
   npm install
   npm run dev     # http://localhost:3000
   npm run build   # Production verification
   ```

*(Demo credentials after running `update_demo_passwords.py`: Buyer `buying@mercerandco.com` / Seller `exports@kanpurheritage.in`, password `Leather@123`.)*

---

## Key API Endpoints

- **Health**: `GET /health`
- **Auth & RBAC**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/seller-check`
- **Catalog & Pricing**: `GET /api/exchange-rates`, `GET /api/products`, `GET /api/products/{id}`, `GET /api/products/{id}/price-quote`, `POST /api/products/upload-image`, `POST/PUT/DELETE /api/products`
- **Orders & Invoices**: `POST /api/orders/preview`, `POST /api/orders`, `GET /api/orders/my`, `GET /api/orders/seller/incoming`, `PATCH /api/orders/{id}/status`, `PATCH /api/orders/{id}/shipment`, `GET /api/orders/{id}/invoice.pdf`
- **Analytics & BI**: `GET /api/analytics/dashboard`, `GET /api/analytics/overview`, `GET /api/analytics/revenue-trend`, `GET /api/analytics/countries`, `GET /api/analytics/top-products`, `GET /api/analytics/export-csv`
- **Forecasting**: `GET /api/forecast/restock`, `GET /api/forecast/product/{id}`

---

## Cloud Deployment

- **Backend (Render)**: Connect this repo using [render.yaml](render.yaml) (`rootDir: backend`, health check `/health`). Set all `sync: false` secrets in the Render dashboard (`DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`, `CLOUDINARY_URL`).
- **Frontend (Vercel)**: Import `frontend/` as the root directory and set `NEXT_PUBLIC_API_URL` to your deployed Render backend URL.
