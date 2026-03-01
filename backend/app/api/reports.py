from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_admin_user
from app.db.database import get_db
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User

router = APIRouter(prefix="/api/reports", tags=["Reports (Admin)"])


@router.get("/summary")
def get_summary(
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    """
    Overall booking statistics.
    Returns:
    - total_bookings: count of all confirmed bookings
    - total_revenue: sum of all booking amounts
    - event_wise: per-event breakdown of bookings and revenue
    - recent_bookings: last 10 bookings with user & event info
    """
    total_bookings = db.query(func.count(Booking.id)).scalar() or 0
    total_revenue = db.query(func.sum(Booking.total_price)).scalar() or 0.0
    total_users = db.query(func.count(User.id)).scalar() or 0

    # Per-event stats
    event_stats = (
        db.query(
            Event.id,
            Event.title,
            Event.category,
            Event.total_seats,
            Event.available_seats,
            func.count(Booking.id).label("booking_count"),
            func.coalesce(func.sum(Booking.total_price), 0).label("revenue"),
        )
        .outerjoin(Booking, Booking.event_id == Event.id)
        .group_by(Event.id)
        .all()
    )

    # Recent bookings with user and event details
    recent = (
        db.query(Booking)
        .order_by(Booking.created_at.desc())
        .limit(10)
        .all()
    )

    return {
        "total_bookings": total_bookings,
        "total_revenue": round(float(total_revenue), 2),
        "total_users": total_users,
        "event_wise": [
            {
                "event_id": r.id,
                "event": r.title,
                "category": r.category,
                "total_seats": r.total_seats,
                "seats_sold": r.total_seats - r.available_seats,
                "bookings": r.booking_count,
                "revenue": round(float(r.revenue), 2),
            }
            for r in event_stats
        ],
        "recent_bookings": [
            {
                "booking_ref": b.booking_ref,
                "user": b.user.name,
                "user_email": b.user.email,
                "event": b.event.title,
                "seats": b.seats,
                "total": b.total_price,
                "status": b.status,
                "booked_at": str(b.created_at),
            }
            for b in recent
        ],
    }


@router.get("/user/{user_id}/history")
def user_booking_history(
    user_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(get_admin_user),
):
    """Get full booking history for a specific user. Admin only."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        return {"error": "User not found"}

    bookings = (
        db.query(Booking)
        .filter(Booking.user_id == user_id)
        .order_by(Booking.created_at.desc())
        .all()
    )

    return {
        "user": {"id": user.id, "name": user.name, "email": user.email},
        "total_bookings": len(bookings),
        "total_spent": round(sum(b.total_price for b in bookings), 2),
        "bookings": [
            {
                "booking_ref": b.booking_ref,
                "event": b.event.title,
                "seats": b.seats,
                "total": b.total_price,
                "status": b.status,
                "date": str(b.created_at),
            }
            for b in bookings
        ],
    }
