# Import all models here so Alembic and SQLAlchemy can detect them
from app.models.user import User
from app.models.event import Event
from app.models.booking import Booking

__all__ = ["User", "Event", "Booking"]
