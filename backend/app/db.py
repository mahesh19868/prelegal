"""Supabase client used for all database access."""

from functools import lru_cache

from supabase import Client, create_client

from app.config import get_settings


@lru_cache
def get_supabase() -> Client:
    """Create the Supabase client on first use, authenticated with the server-side secret key."""
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_service_role_key)
