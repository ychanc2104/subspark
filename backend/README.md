# AiQan Backend

FastAPI backend for the AiQan creator platform. Designed to match the frontend's `lib/api.ts` contract so the UI can point at `http://localhost:8000` and work end-to-end.

**Stack:** FastAPI · asyncpg · PostgreSQL 15 · Redis 7 · Docker Compose.
Target deployment (free tier): Koyeb (API) + Supabase (Postgres, Japan region) + Upstash (Redis).

> **Scraping is intentionally out of scope.** The MVP ships *without* a scraper; creators publish posts through the authenticated `/api/v1/posts` API. If scraped aggregation is revisited later, add a fresh `scraped_posts` table — don't revive the removed `contents` schema.

---

## One-command local setup

```bash
cd backend/
docker compose up --build
```

Three containers:

| Service  | Port | Purpose                              |
|----------|------|--------------------------------------|
| postgres | 5432 | PostgreSQL 15 (migrations auto-run)  |
| redis    | 6379 | Redis 7                              |
| api      | 8000 | FastAPI with hot reload              |

Migrations in `migrations/*.sql` run in filename order on the first start (mounted into `/docker-entrypoint-initdb.d`). `003_seed.sql` seeds 9 creators, subscription plans, sample posts, 3 conversations, 5 notifications, and the dev user — enough for the frontend to render real content immediately.

API entry points:

- **API base:** http://localhost:8000
- **Health:** http://localhost:8000/health
- **Interactive docs:** http://localhost:8000/docs

Wipe and start fresh:

```bash
docker compose down -v
```

---

## Connecting the frontend

```bash
# frontend/.env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
# Optional — enables Google OAuth via Supabase Auth
NEXT_PUBLIC_SUPABASE_URL=<your supabase project url>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your supabase anon key>
```

The frontend auto-attaches the Supabase access token (if any) to every API call as `Authorization: Bearer <token>`. When no token is present the backend falls back to the seeded dev user — so you can iterate on UI without signing in.

---

## Endpoint map

### Reads
| Frontend call                  | Method | Path                                         |
|:-------------------------------|:-------|:---------------------------------------------|
| `getFeed(filter)`              | GET    | `/api/v1/feed/?filter={all\|liked\|saved\|subscribed}` |
| `getCreatorProfile(id)`        | GET    | `/api/v1/creators/{id}`                      |
| `getCreatorPosts(id)`          | GET    | `/api/v1/creators/{id}/posts`                |
| `getConversations()`           | GET    | `/api/v1/conversations/`                     |
| `getConversation(id)`          | GET    | `/api/v1/conversations/{id}`                 |
| `getNotifications()`           | GET    | `/api/v1/notifications/`                     |
| `getUserProfile()`             | GET    | `/api/v1/profile/me`                         |
| `listSubscriptions()`          | GET    | `/api/v1/subscriptions/`                     |
| `getAuthMe()`                  | GET    | `/api/v1/auth/me`                            |
| `getMyCreatorApplication()`    | GET    | `/api/v1/auth/creator/application/me`        |
| `getPaymentStatus(id)`         | GET    | `/api/v1/payments/{id}`                      |

### Writes
| Frontend call                        | Method | Path                                         |
|:-------------------------------------|:-------|:---------------------------------------------|
| `sendMessage(id, body, tip?)`        | POST   | `/api/v1/conversations/{id}/messages`        |
| `markAllNotificationsRead()`         | POST   | `/api/v1/notifications/read-all`             |
| `updateUserProfile(patch)`           | PATCH  | `/api/v1/profile/me`                         |
| `createPost(data)`                   | POST   | `/api/v1/posts/`                             |
| `likePost(postId)` / `unlikePost`    | POST/DELETE | `/api/v1/posts/{id}/like`               |
| `savePost(postId)` / `unsavePost`    | POST/DELETE | `/api/v1/posts/{id}/save`               |
| `subscribeToCreator(id, plan?)`      | POST   | `/api/v1/subscriptions/`                     |
| `unsubscribeFromCreator(id)`         | DELETE | `/api/v1/subscriptions/{creator_id}`         |
| `createPayment(creatorId, planId)`   | POST   | `/api/v1/payments/`                          |
| `sendPhoneOtp(phone)`                | POST   | `/api/v1/auth/phone/send-otp`                |
| `verifyPhoneOtp(id, code)`           | POST   | `/api/v1/auth/phone/verify-otp`              |
| `sendPublicPhoneOtp(phone)`          | POST   | `/api/v1/auth/phone/public/send-otp`         |
| `verifyPublicPhoneOtp(id, code)`     | POST   | `/api/v1/auth/phone/public/verify-otp`       |
| `applyAsCreator(data)`               | POST   | `/api/v1/auth/creator/apply`                 |

### Admin (require `X-Admin-Secret` header)
| Purpose                        | Method | Path                                         |
|:-------------------------------|:-------|:---------------------------------------------|
| Creator CRUD (list/create/patch/soft-delete) | * | `/api/v1/admin/creators[/{handle}]`        |
| List creator applications      | GET    | `/api/v1/admin/creator-applications`         |
| Approve creator application    | POST   | `/api/v1/admin/creator-applications/{id}/approve` |
| Reject creator application     | POST   | `/api/v1/admin/creator-applications/{id}/reject`  |

### Webhooks
| Provider | Path                              |
|:---------|:----------------------------------|
| ECPay    | `POST /api/v1/webhooks/ecpay`     |

`id` in creator paths is the handle (slug: `/creator/mindtita` → `mindtita`). UUID also works.

---

## Quick verification

```bash
# Health → {"status":"ok","db":"ok","redis":"ok"}
curl -s http://localhost:8000/health | jq

# Feed (dev user)
curl -s http://localhost:8000/api/v1/feed/ | jq 'length'

# Auth — which user am I right now?
curl -s http://localhost:8000/api/v1/auth/me | jq

# Like a post → resulting state
POST_ID=$(docker exec aiqan_postgres psql -U aiqan -d aiqan -tAc 'SELECT id FROM creator_posts LIMIT 1')
curl -s -X POST http://localhost:8000/api/v1/posts/$POST_ID/like | jq

# Create a payment session for a paid plan
curl -s -X POST http://localhost:8000/api/v1/payments/ \
  -H 'Content-Type: application/json' \
  -d '{"creator_id":"mindtita","plan_id":"mt-basic"}' | jq
```

---

## Authentication

`app/dependencies.py::get_current_user` resolves the request user in this order:

1. **Supabase JWT** — `Authorization: Bearer <supabase access token>`. Token is verified with HS256 against `SUPABASE_JWT_SECRET`. Unknown users are auto-provisioned in `user_profiles` on first sight.
2. **App JWT** — `Authorization: Bearer <app access token>` from `/api/v1/auth/phone/public/verify-otp`.
3. **Dev user fallback** — when no Authorization header is present (or `SUPABASE_JWT_SECRET` is empty), returns the dev user seeded by `003_seed.sql` (configurable via `DEV_USER_ID`).

### Phone verification & creator application

Before a user can publish posts as a creator they must verify a phone number:

```
POST /api/v1/auth/phone/send-otp     body: {phone, purpose}
POST /api/v1/auth/phone/verify-otp   body: {challenge_id, code}
POST /api/v1/auth/phone/public/send-otp   body: {phone}
POST /api/v1/auth/phone/public/verify-otp body: {challenge_id, code, nickname?}
POST /api/v1/auth/creator/apply      body: {handle, display_name, bio?, country_code?, category?, website?, instagram?, social_handle?}
GET  /api/v1/auth/creator/application/me
```

`/auth/phone/public/verify-otp` returns an app bearer token (`aud=aiqan-app`) for
frontend login/signup when Supabase env vars are not configured.

`/auth/creator/apply` now creates a **pending creator application**; it does not
immediately promote the user to creator. Admin approval endpoints create the
creator row and link `user_profiles.creator_id`.

`SMS_PROVIDER` controls delivery:

| value      | behaviour                                              |
|:-----------|:-------------------------------------------------------|
| `console`  | Logs the code to the API container's stdout (dev only) |
| `mitake`   | 簡訊通 (mitake.com.tw) — NT$0.2–0.5/SMS                |
| `firebase` | Placeholder — Firebase Phone Auth runs on the frontend; the server only needs to verify the returned ID token |

Watch OTPs during dev:

```bash
docker compose logs -f api | grep sms:console
```

---

## Payments (ECPay 綠界)

The MVP integrates **ECPay AIO checkout** with its public sandbox credentials (pre-filled in `config.py`). Swap in your production merchant ID + hash key/iv via env vars when you're ready to ship.

Flow:

1. Frontend → `POST /api/v1/payments/` with `{creator_id, plan_id}` → backend creates a `payment_requests` row and returns the exact form fields to POST to `ECPAY_ACTION_URL`.
2. Frontend builds a hidden form and `.submit()`s it → user lands on ECPay to pay.
3. ECPay → `POST /api/v1/webhooks/ecpay` (server-to-server) with the result. Webhook verifies `CheckMacValue` (SHA256 over sorted params + HashKey/HashIV), flips `payment_requests.status` to `paid`, and activates the matching subscription.
4. ECPay bounces the user to `ECPAY_CLIENT_BACK_BASE/payment/return?id=<payment_id>` → frontend polls `/api/v1/payments/{id}` until the webhook has posted.

For local dev the webhook URL must be reachable from ECPay's servers — use ngrok:

```bash
ngrok http 8000
# copy the https URL into ECPAY_RETURN_BASE in .env.local
```

---

## Deployment notes (free tier)

- **Koyeb (API):** `docker build -t aiqan-api . && koyeb app init --docker aiqan-api`. Point env vars at Supabase + Upstash.
- **Supabase (Postgres):** Run migrations (001 → 008) against the SQL editor. Pick Japan (ap-northeast-1) for Taiwan latency.
- **Upstash (Redis):** Take the `rediss://` connection string, set as `REDIS_URL`.
- **Cold start mitigation:** UptimeRobot ping on `/health` every 5 minutes.

---

## Project structure

```
backend/
├── app/
│   ├── main.py                 # FastAPI app + lifespan + CORS + router registration
│   ├── config.py               # pydantic-settings (reads .env.local / .env)
│   ├── database.py             # asyncpg pool
│   ├── redis_client.py         # redis.asyncio client
│   ├── dependencies.py         # get_db, get_redis, require_admin, get_current_user
│   ├── models/schemas.py       # Pydantic request/response models
│   ├── routers/
│   │   ├── health.py           # GET /health
│   │   ├── auth.py             # /api/v1/auth/* — me, phone OTP, creator apply, OAuth stubs
│   │   ├── admin.py            # /api/v1/admin/creators — CRUD only (no sync)
│   │   ├── creators.py         # /api/v1/creators/* (public profile + posts)
│   │   ├── feed.py             # /api/v1/feed/
│   │   ├── posts.py            # /api/v1/posts/ (create native post)
│   │   ├── interactions.py     # /api/v1/posts/{id}/like & /save
│   │   ├── profile.py          # /api/v1/profile/me
│   │   ├── subscriptions.py    # /api/v1/subscriptions/*
│   │   ├── payments.py         # /api/v1/payments/* (ECPay)
│   │   ├── webhooks.py         # /api/v1/webhooks/ecpay
│   │   ├── conversations.py    # /api/v1/conversations/*
│   │   └── notifications.py    # /api/v1/notifications/*
│   └── services/
│       ├── ecpay.py            # ECPay CheckMacValue + checkout params
│       └── sms.py              # SMS provider interface (console / mitake / firebase)
├── migrations/
│   ├── 001_initial.sql         # creators
│   ├── 002_features.sql        # plans, creator_posts, users, conversations, messages, notifications
│   ├── 003_seed.sql            # demo data matching frontend mockups
│   ├── 004_interactions.sql    # user_likes, user_saves + counters
│   ├── 005_subscriptions.sql   # subscriptions
│   ├── 006_payments.sql        # payment_requests
│   ├── 007_auth.sql            # phone, supabase_user_id, OTP challenges
│   ├── 008_drop_scraper.sql    # drops pre-MVP contents + pending_creators
│   ├── 011_creator_applications.sql  # creator application review workflow
│   └── 012_test_otp_overrides.sql    # test-only fixed phone OTP overrides
├── Dockerfile                  # Slim python:3.11-slim image
├── docker-compose.yml          # postgres + redis + api
├── requirements.txt            # Runtime deps (fastapi, asyncpg, pyjwt, httpx, …)
├── .env.example                # Template — copy to .env.local
└── .gitignore
```

---

## Running without Docker

```bash
cd backend/
docker compose up -d postgres redis

python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env.local

uvicorn app.main:app --reload
```
