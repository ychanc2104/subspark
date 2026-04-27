from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import init_pool, close_pool
from app.redis_client import init_redis, close_redis
from app.routers import (
    admin,
    auth,
    conversations,
    creator_portal,
    creators,
    feed,
    health,
    interactions,
    notifications,
    payments,
    posts,
    profile,
    subscriptions,
    webhooks,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage startup and shutdown of shared resources."""
    await init_pool()
    await init_redis()
    yield
    await close_pool()
    await close_redis()


app = FastAPI(
    title="AiQan API",
    version="0.2.0",
    description=(
        "Backend API for the AiQan subscription-based creator platform "
        "serving Southeast Asian communities in Taiwan."
    ),
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
if settings.allowed_origins.strip() == "*":
    _origins = ["*"]
    _allow_credentials = False  # Browsers ignore credentials when origin is wildcard.
else:
    _origins = [o.strip() for o in settings.allowed_origins.split(",") if o.strip()]
    _allow_credentials = True

app.add_middleware(
    CORSMiddleware,
    allow_origins=_origins,
    allow_credentials=_allow_credentials,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(health.router)
app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(creators.router)
app.include_router(creator_portal.router)
app.include_router(feed.router)
app.include_router(posts.router)
app.include_router(interactions.router)
app.include_router(subscriptions.router)
app.include_router(payments.router)
app.include_router(webhooks.router)
app.include_router(profile.router)
app.include_router(conversations.router)
app.include_router(notifications.router)
