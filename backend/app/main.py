"""FastAPI app factory."""

from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

import app.models  # noqa: F401 - register all mapped tables
from app.config import settings
from app.database import Base, SessionLocal, engine
from app.errors import DomainError
from app.routers import meetings, participants, signaling, users
from app.seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_database(db)
    yield


def create_app() -> FastAPI:
    """Configure routes, CORS and startup storage."""
    app = FastAPI(title="Zoom Clone API", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.exception_handler(DomainError)
    async def domain_error_handler(request: object, exc: DomainError) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    @app.get("/health", response_model=dict[str, str])
    def health() -> dict[str, str]:
        return {"status": "ok"}

    app.include_router(signaling.router)
    app.include_router(users.router)
    app.include_router(participants.router)
    app.include_router(meetings.router)
    return app


app = create_app()
