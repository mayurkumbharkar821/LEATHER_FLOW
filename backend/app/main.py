from pathlib import Path

from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.middleware import (
    RequestLoggingMiddleware,
    SecurityHeadersMiddleware,
    register_exception_handlers,
)
from app.core.rate_limit import limiter, rate_limit_exceeded_handler
from app.routers import analytics as analytics_router
from app.routers import auth as auth_router
from app.routers import forecast as forecast_router
from app.routers import orders as orders_router
from app.routers import products as products_router

APP_VERSION = "1.0.0"
ARTIFACTS_DIR = Path(__file__).resolve().parents[1] / "ml" / "artifacts"


def _is_ml_model_loaded() -> bool:
    if not ARTIFACTS_DIR.exists():
        return False
    return any(ARTIFACTS_DIR.glob("*.joblib"))


app = FastAPI(
    title="LeatherFlow API",
    description="Cross-Border B2B/B2C Leather Goods Export Platform API",
    version=APP_VERSION,
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, rate_limit_exceeded_handler)
register_exception_handlers(app)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RequestLoggingMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router.router)
app.include_router(products_router.router)
app.include_router(orders_router.router)
app.include_router(analytics_router.router)
app.include_router(forecast_router.router)


@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)) -> dict[str, str | bool]:
    try:
        db.execute(text("SELECT 1"))
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database connectivity check failed.",
        ) from exc

    return {
        "status": "ok",
        "database": "connected",
        "ml_model_loaded": _is_ml_model_loaded(),
        "version": APP_VERSION,
    }
