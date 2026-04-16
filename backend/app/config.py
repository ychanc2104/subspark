from pydantic_settings import BaseSettings, SettingsConfigDict
from typing import Optional


class Settings(BaseSettings):
    database_url: str = "postgresql://aiqan:aiqan_local@localhost:5432/aiqan"
    redis_url: str = "redis://localhost:6379/0"
    admin_secret: str = "dev_secret_change_me"
    tiktok_ms_token: Optional[str] = None

    model_config = SettingsConfigDict(
        # Try .env.local first, then .env — last file wins for duplicates
        env_file=(".env", ".env.local"),
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
