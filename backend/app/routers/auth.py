"""Fake sign-in: any email is accepted and recorded in Supabase. No real authentication yet."""

from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel, EmailStr
from supabase import Client

from app.db import get_supabase

router = APIRouter(prefix="/api/auth")


class SignInRequest(BaseModel):
    email: EmailStr
    password: str


class User(BaseModel):
    id: str
    email: str


@router.post("/signin")
def signin(body: SignInRequest, db: Annotated[Client, Depends(get_supabase)]) -> User:
    """Upsert the user by lowercased email and return it. The password is ignored and never stored."""
    rows = db.table("users").upsert({"email": body.email.lower()}, on_conflict="email").execute().data
    return User(**rows[0])
