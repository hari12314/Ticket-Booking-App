"""
seed_admin.py — Run this once to create the admin user and sample events.

Usage (inside the backend container or with local Python env):
    python seed_admin.py

Or via Docker:
    docker exec ticketapp_backend python seed_admin.py
"""

import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app.db.database import SessionLocal, engine, Base
from app.models.user import User
from app.models.event import Event
from app.core.security import get_password_hash
from datetime import datetime, timedelta

# Create all tables (idempotent)
Base.metadata.create_all(bind=engine)

db = SessionLocal()

# ── Admin user ────────────────────────────────────────────────────────
ADMIN_EMAIL = "admin@ticketapp.com"
ADMIN_PASSWORD = "admin123"

existing_admin = db.query(User).filter(User.email == ADMIN_EMAIL).first()
if not existing_admin:
    admin = User(
        name="Admin",
        email=ADMIN_EMAIL,
        hashed_password=get_password_hash(ADMIN_PASSWORD),
        is_admin=True,
    )
    db.add(admin)
    db.commit()
    print(f"✅ Admin user created: {ADMIN_EMAIL} / {ADMIN_PASSWORD}")
else:
    print(f"ℹ️  Admin user already exists: {ADMIN_EMAIL}")

# ── Sample events ─────────────────────────────────────────────────────
sample_events = [
    {
        "title": "Avengers: Secret Wars",
        "description": "The biggest Marvel event of the decade. Don't miss it!",
        "category": "movie",
        "venue": "PVR Cinemas, Chennai",
        "event_date": datetime.utcnow() + timedelta(days=7),
        "total_seats": 120,
        "price": 250.0,
    },
    {
        "title": "Chennai Express (Bus)",
        "description": "AC Sleeper bus from Chennai to Bangalore. Comfortable journey guaranteed.",
        "category": "bus",
        "venue": "Chennai CMBT Bus Stand",
        "event_date": datetime.utcnow() + timedelta(days=2),
        "total_seats": 40,
        "price": 450.0,
    },
    {
        "title": "Coldplay World Tour 2025",
        "description": "Music of the Spheres World Tour comes to India!",
        "category": "concert",
        "venue": "DY Patil Stadium, Mumbai",
        "event_date": datetime.utcnow() + timedelta(days=30),
        "total_seats": 5000,
        "price": 3500.0,
    },
    {
        "title": "IPL: CSK vs MI",
        "description": "The most awaited rivalry in cricket returns. El Clasico of IPL!",
        "category": "sports",
        "venue": "MA Chidambaram Stadium, Chennai",
        "event_date": datetime.utcnow() + timedelta(days=14),
        "total_seats": 500,
        "price": 800.0,
    },
    {
        "title": "Ramayana - The Musical",
        "description": "A breathtaking stage production retelling the epic of Rama.",
        "category": "show",
        "venue": "Music Academy, Chennai",
        "event_date": datetime.utcnow() + timedelta(days=5),
        "total_seats": 300,
        "price": 600.0,
    },
]

added = 0
for ev in sample_events:
    exists = db.query(Event).filter(Event.title == ev["title"]).first()
    if not exists:
        event = Event(**ev, available_seats=ev["total_seats"])
        db.add(event)
        added += 1

db.commit()
print(f"✅ {added} sample event(s) added.")
print("\n🎉 Seeding complete! You can now log in as:")
print(f"   Email:    {ADMIN_EMAIL}")
print(f"   Password: {ADMIN_PASSWORD}")

db.close()
