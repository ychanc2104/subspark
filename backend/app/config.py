from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    database_url: str = "postgresql://aiqan:aiqan_local@localhost:5432/aiqan"
    redis_url: str = "redis://localhost:6379/0"
    admin_secret: str = "dev_secret_change_me"

    # Phase 1 dev user — populated by migrations/003_seed.sql.
    # Replaced by Supabase JWT resolution in Phase 2.
    dev_user_id: str = "00000000-0000-0000-0000-000000000001"

    # CORS: comma-separated origin list, or "*" for local dev.
    allowed_origins: str = "*"

    # ─── ECPay (綠界) payment gateway ─────────────────────────────────────────
    # Defaults are ECPay's public sandbox credentials — safe to commit.
    # Override with production values in production environment.
    ecpay_merchant_id: str = "2000132"
    ecpay_hash_key: str = "5294y06JbISpM5x9"
    ecpay_hash_iv: str = "v77hoKGq4kWxNNIS"
    ecpay_action_url: str = "https://payment-stage.ecpay.com.tw/Cashier/AioCheckOut/V5"
    # Public base URL of THIS backend so ECPay can call back (webhook). Must be
    # internet-reachable (ngrok / koyeb / render) — localhost won't work.
    ecpay_return_base: str = "http://localhost:8000"
    # Where to send the user after payment finishes. Typically a frontend URL.
    ecpay_client_back_base: str = "http://localhost:3000"

    # ─── Auth ────────────────────────────────────────────────────────────────
    # Supabase project JWT secret (Dashboard → Project Settings → API → JWT Secret).
    # Leave empty in local dev — auth falls back to the seeded dev user.
    supabase_jwt_secret: Optional[str] = None
    supabase_project_url: Optional[str] = None

    # Internal app JWT secret for backend-native phone login/signup flow.
    app_jwt_secret: str = "dev_app_jwt_secret_change_me"

    # SMS provider — 'console' (log-only, dev), 'firebase', 'mitake', 'every8d'
    sms_provider: str = "console"
    sms_api_key: Optional[str] = None
    sms_api_secret: Optional[str] = None
    sms_sender_id: Optional[str] = None

    # OTP configuration
    otp_code_length: int = 6
    otp_ttl_seconds: int = 300  # 5 min
    otp_max_attempts: int = 5
    enable_test_otp_override: bool = False

    # OAuth providers — fill these only when your apps are approved.
    google_oauth_client_id: Optional[str] = None
    instagram_oauth_client_id: Optional[str] = None
    instagram_oauth_client_secret: Optional[str] = None
    tiktok_oauth_client_key: Optional[str] = None
    tiktok_oauth_client_secret: Optional[str] = None

    model_config = SettingsConfigDict(
        # Try .env.local first, then .env — last file wins for duplicates
        env_file=(".env", ".env.local"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
