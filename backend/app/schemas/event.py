from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class EventCreate(BaseModel):
    """Data required to create an event (admin only)."""
    title: str
    description: Optional[str] = None
    category: str
    venue: str
    event_date: datetime
    total_seats: int
    price: float


class EventOut(BaseModel):
    """Event data returned to the client."""
    id: int
    title: str
    description: Optional[str]
    category: str
    venue: str
    event_date: datetime
    total_seats: int
    available_seats: int
    price: float
    created_at: datetime

    class Config:
        from_attributes = True
