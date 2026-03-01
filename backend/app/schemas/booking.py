from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class BookingCreate(BaseModel):
    """Data required to create a booking."""
    event_id: int
    seats: int = 1


class BookingOut(BaseModel):
    """Booking data returned to the client — includes flattened event details for display."""
    id: int
    event_id: int
    user_id: int
    seats: int
    total_price: float
    status: str
    booking_ref: str
    created_at: datetime

    # Flattened event details (populated by the serializer via validator)
    event_title: Optional[str] = None
    event_venue: Optional[str] = None
    event_date: Optional[datetime] = None
    event_category: Optional[str] = None

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_with_event(cls, booking):
        """Build a BookingOut with event details inlined."""
        data = {
            "id": booking.id,
            "event_id": booking.event_id,
            "user_id": booking.user_id,
            "seats": booking.seats,
            "total_price": booking.total_price,
            "status": booking.status,
            "booking_ref": booking.booking_ref,
            "created_at": booking.created_at,
        }
        if booking.event:
            data["event_title"] = booking.event.title
            data["event_venue"] = booking.event.venue
            data["event_date"] = booking.event.event_date
            data["event_category"] = booking.event.category
        return cls(**data)
