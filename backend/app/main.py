from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import init_pool, close_pool
from app.redis_client import init_redis, close_redis
from app.routers import health, admin, contents


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage startup and shutdown of shared resources."""
    # Startup
    await init_pool()
    await init_redis()
    yield
    # Shutdown
    await close_pool()
    await close_redis()


app = FastAPI(
    title="AiQan API",
    version="0.1.0",
    description=(
        "Backend API for the AiQan subscription-based video aggregation platform "
        "serving Southeast Asian communities in Taiwan."
    ),
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — allow all origins for local development.
# Restrict origins in production via an environment variable or config change.
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(health.router)
app.include_router(admin.router)
app.include_router(contents.router)
