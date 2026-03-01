from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_admin_user, get_current_user
from app.db.database import get_db
from app.models.booking import Booking
from app.models.user import User
from app.schemas.booking import BookingCreate, BookingOut
from app.services.booking_service import create_booking
from app.tasks.email_tasks import send_booking_confirmation

router = APIRouter(prefix="/api/bookings", tags=["Bookings"])


@router.post("/", response_model=BookingOut, status_code=201)
def book_ticket(
    booking_data: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Book tickets for an event.
    - Uses Redis + PostgreSQL to prevent double booking
    - Triggers a Celery background task to send confirmation emails
    """
    try:
        booking = create_booking(
            db=db,
            user_id=current_user.id,
            event_id=booking_data.event_id,
            seats=booking_data.seats,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # ── Fire and forget: send emails in the background ──────────────
    event = booking.event
    send_booking_confirmation.delay(
        user_email=current_user.email,
        user_name=current_user.name,
        booking_ref=booking.booking_ref,
        event_title=event.title,
        event_date=str(event.event_date),
        venue=event.venue,
        seats=booking.seats,
        total_price=booking.total_price,
    )

    return BookingOut.from_orm_with_event(booking)


@router.get("/my", response_model=List[BookingOut])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get all bookings made by the currently logged-in user."""
    bookings = (
        db.query(Booking)
        .filter(Booking.user_id == current_user.id)
        .order_by(Booking.created_at.desc())
        .all()
    )
    return [BookingOut.from_orm_with_event(b) for b in bookings]


@router.get("/my/all", response_model=List[BookingOut])
def all_my_bookings_admin(
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    """Get all bookings in the system. Admin only."""
    bookings = db.query(Booking).order_by(Booking.created_at.desc()).all()
    return [BookingOut.from_orm_with_event(b) for b in bookings]


@router.get("/{booking_id}", response_model=BookingOut)
def get_booking(
    booking_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get a specific booking (must belong to the current user)."""
    booking = (
        db.query(Booking)
        .filter(Booking.id == booking_id, Booking.user_id == current_user.id)
        .first()
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found.")
    return BookingOut.from_orm_with_event(booking)

