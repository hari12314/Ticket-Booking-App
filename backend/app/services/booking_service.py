import asyncio
import uuid

import redis
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.booking import Booking, BookingStatus
from app.models.event import Event

# Connect to Redis
redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)

# How long to hold a seat lock (5 minutes)
LOCK_TTL_SECONDS = 300


def create_booking(db: Session, user_id: int, event_id: int, seats: int) -> Booking:
    """
    Create a booking with two layers of double-booking protection:

    Layer 1 — Redis distributed lock:
        Before touching the database, we try to acquire a Redis lock
        for this specific (event, user) pair. If another request from
        the same user is already in progress, we reject immediately.
        This prevents race conditions across multiple server instances.

    Layer 2 — PostgreSQL SELECT FOR UPDATE:
        We lock the event row in the DB so no two transactions can
        modify available_seats at the same time.
    """

    # ── Layer 1: Redis lock ───────────────────────────────────────────
    lock_key = f"booking_lock:{event_id}:{user_id}"

    # SET key value NX EX — atomic "set if not exists with expiry"
    lock_acquired = redis_client.set(lock_key, "locked", nx=True, ex=LOCK_TTL_SECONDS)

    if not lock_acquired:
        raise ValueError(
            "A booking for this event is already in progress for your account. "
            "Please wait a moment and try again."
        )

    try:
        # ── Layer 2: PostgreSQL row lock ──────────────────────────────
        event = (
            db.query(Event)
            .filter(Event.id == event_id)
            .with_for_update()  # Locks this row until transaction ends
            .first()
        )

        if not event:
            raise ValueError("Event not found.")

        if event.available_seats < seats:
            raise ValueError(
                f"Not enough seats. Only {event.available_seats} seat(s) available."
            )

        # ── Create the booking ────────────────────────────────────────
        booking_ref = f"TKT-{uuid.uuid4().hex[:8].upper()}"
        total_price = event.price * seats

        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            seats=seats,
            total_price=total_price,
            status=BookingStatus.CONFIRMED,
            booking_ref=booking_ref,
        )

        # Decrease available seats atomically within same transaction
        event.available_seats -= seats

        db.add(booking)
        db.commit()
        db.refresh(booking)

        # ── Push real-time notification via WebSocket ─────────────
        try:
            from app.api.notifications import notify_user
            asyncio.get_event_loop().run_until_complete(
                notify_user(user_id, {
                    "type": "booking_confirmed",
                    "message": f"🎉 Booking confirmed! Ref: {booking_ref}",
                    "booking_ref": booking_ref,
                    "event": event.title,
                    "seats": seats,
                    "total": float(total_price),
                })
            )
        except Exception:
            pass  # WebSocket notification is best-effort; never block the booking

        return booking

    except Exception:
        db.rollback()
        raise

    finally:
        # Always release the Redis lock, even if something went wrong
        redis_client.delete(lock_key)
