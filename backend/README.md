# AiQan Backend — Phase 1

FastAPI backend for the AiQan platform. Phase 1 covers local development with PostgreSQL + Redis via Docker Compose, creator CRUD, and manual TikTok sync (with a mock-data fallback so no real TikTok account is needed).

---

## Prerequisites

- **Docker** and **Docker Compose** (for local PostgreSQL + Redis)
- **Python 3.11+**
- **Git**

---

## Setup

### 1. Start local database and Redis

```bash
cd backend/
docker compose up -d
```

This starts:
- PostgreSQL 15 on `localhost:5432` (database `aiqan`, user `aiqan`, password `aiqan_local`)
- Redis 7 on `localhost:6379`

The `migrations/001_initial.sql` file runs automatically on the first `docker compose up`, creating all tables and indexes.

To stop:
```bash
docker compose down
```

To wipe data and start fresh:
```bash
docker compose down -v
```

---

### 2. Set up Python environment

```bash
cd backend/
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
playwright install chromium
```

---

### 3. Configure environment

```bash
cp .env.example .env.local
```

`.env.local` is gitignored. Edit it if you need to change any defaults. For local dev the defaults work as-is.

---

### 4. Run the server

```bash
cd backend/
source .venv/bin/activate
uvicorn app.main:app --reload
```

The server starts on `http://localhost:8000`.

---

## Verifying the setup

### Health check

```bash
curl http://localhost:8000/health
```

Expected response when both DB and Redis are running:

```json
{"status": "ok", "db": "ok", "redis": "ok"}
```

### Interactive API docs

Open `http://localhost:8000/docs` in your browser for the full Swagger UI.

---

## Working with creators

All admin endpoints require the `X-Admin-Secret` header.

### Create a creator

```bash
curl -X POST http://localhost:8000/api/v1/admin/creators \
  -H "Content-Type: application/json" \
  -H "X-Admin-Secret: dev_secret_change_me" \
  -d '{"handle": "testuser", "display_name": "Test User", "country_code": "TH"}'
```

### List creators

```bash
curl http://localhost:8000/api/v1/admin/creators \
  -H "X-Admin-Secret: dev_secret_change_me"
```

### Update a creator

```bash
curl -X PATCH http://localhost:8000/api/v1/admin/creators/testuser \
  -H "Content-Type: application/json" \
  -H "X-Admin-Secret: dev_secret_change_me" \
  -d '{"display_name": "Updated Name"}'
```

### Soft-delete a creator

```bash
curl -X DELETE http://localhost:8000/api/v1/admin/creators/testuser \
  -H "X-Admin-Secret: dev_secret_change_me"
```

---

## TikTok sync

### Mock mode (no TikTok account needed)

When `TIKTOK_MS_TOKEN` is empty (the default), the sync endpoint returns 3 realistic mock videos. This lets you test the full pipeline end-to-end without any TikTok credentials.

```bash
# First create the creator
curl -X POST http://localhost:8000/api/v1/admin/creators \
  -H "Content-Type: application/json" \
  -H "X-Admin-Secret: dev_secret_change_me" \
  -d '{"handle": "testuser", "display_name": "Test User"}'

# Then trigger a sync
curl -X POST http://localhost:8000/api/v1/admin/sync/testuser \
  -H "X-Admin-Secret: dev_secret_change_me"
```

Expected response:

```json
{
  "handle": "testuser",
  "synced_count": 3,
  "skipped_count": 0,
  "errors": []
}
```

Run it a second time — all 3 videos will be skipped (Redis dedup at work):

```json
{
  "handle": "testuser",
  "synced_count": 0,
  "skipped_count": 3,
  "errors": []
}
```

### Getting a real TikTok ms_token

The `ms_token` is a cookie set by TikTok on authenticated sessions. To get one:

1. Open [https://www.tiktok.com](https://www.tiktok.com) in Chrome or Firefox and **log in**.
2. Open **DevTools** (`F12` or `Cmd+Option+I`).
3. Go to the **Application** tab (Chrome) or **Storage** tab (Firefox).
4. In the left panel expand **Cookies** → click `https://www.tiktok.com`.
5. Find the cookie named **`msToken`** (it's a long random string, ~128+ characters).
6. Copy its **Value**.
7. Paste it into `.env.local`:

```
TIKTOK_MS_TOKEN=<paste here>
```

8. Restart the server. The next sync will use the real TikTokApi instead of mock data.

Note: `ms_token` values expire. If sync starts returning empty results, repeat the steps above to get a fresh token.

---

## Browsing synced content

```bash
# List all content
curl "http://localhost:8000/api/v1/contents/"

# Filter by creator handle
curl "http://localhost:8000/api/v1/contents/?creator_handle=testuser"

# Pagination
curl "http://localhost:8000/api/v1/contents/?limit=10&offset=0"
```

---

## Project structure

```
backend/
├── app/
│   ├── main.py                  # FastAPI app, lifespan, CORS, router registration
│   ├── config.py                # pydantic-settings config (reads .env.local / .env)
│   ├── database.py              # asyncpg connection pool
│   ├── redis_client.py          # redis.asyncio client
│   ├── dependencies.py          # FastAPI dependencies: get_db, get_redis, require_admin
│   ├── models/
│   │   └── schemas.py           # Pydantic request/response models
│   ├── routers/
│   │   ├── health.py            # GET /health
│   │   ├── admin.py             # /api/v1/admin/* (creators, sync, pending-creators)
│   │   └── contents.py          # /api/v1/contents/* (public read)
│   └── services/
│       └── tiktok_scraper.py    # TikTok scraper + sync_creator logic
├── migrations/
│   └── 001_initial.sql          # Schema: creators, contents, pending_creators
├── docker-compose.yml           # PostgreSQL 15 + Redis 7
├── requirements.txt
├── .env.example                 # Template — copy to .env.local
├── .env.local                   # Local secrets — gitignored
└── .gitignore
```

---

## What's coming in Phase 2

- APScheduler for automated periodic syncing
- Google Translate API integration for `translations` JSONB field
- Language detection (`lang_detected`)
- Instagram scraping
- Supabase migration (from local Docker to hosted Postgres)
- LINE Notify alerts for new content
