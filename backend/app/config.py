from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str
    jwt_secret: str
    jwt_expire_minutes: int = 120
    admin_username: str
    admin_password_hash: str
    frontend_origins: str = "http://localhost:5173"
    max_upload_mb: int = 5

    # Neon Object Storage (S3-compatible)
    aws_endpoint_url_s3: str
    aws_region: str
    aws_access_key_id: str
    aws_secret_access_key: str
    storage_bucket: str

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.frontend_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
