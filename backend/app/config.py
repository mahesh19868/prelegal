"""Application settings read from the environment or the project-root .env file."""

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Runtime configuration. Docker supplies values via --env-file; local runs read ../.env."""

    model_config = SettingsConfigDict(env_file="../.env", extra="ignore")

    supabase_url: str = ""
    supabase_service_role_key: str = ""
    openai_api_key: str = ""
    static_dir: str = "../frontend/out"
    documents_file: str = "../templates/documents.json"


@lru_cache
def get_settings() -> Settings:
    """Return the cached settings instance."""
    return Settings()
