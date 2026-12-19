"""Health check endpoint."""

from fastapi import APIRouter

router = APIRouter(prefix="/api")


@router.get("/health")
def health() -> dict[str, str]:
    """Report that the API is up."""
    return {"status": "ok"}
