import os
from fastapi import Request
from fastapi.responses import JSONResponse
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.core.config import settings


def _is_testing() -> bool:
    return bool(settings.TESTING or os.getenv("TESTING", "").lower() == "true")


limiter = Limiter(
    key_func=get_remote_address,
    enabled=not _is_testing(),
)


async def rate_limit_exceeded_handler(
    request: Request,
    exc: RateLimitExceeded,
) -> JSONResponse:
    request_id = getattr(request.state, "request_id", None)
    return JSONResponse(
        status_code=429,
        content={
            "detail": f"Rate limit exceeded: {exc.detail}. Please try again shortly.",
            "request_id": request_id,
        },
        headers={"Retry-After": "60"},
    )
