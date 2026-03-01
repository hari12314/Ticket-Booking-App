from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401 — ensures all models are registered with SQLAlchemy
from app.api import auth, bookings, events, reports
from app.api.notifications import router as notifications_router
from app.db.database import Base, engine

# Create all database tables on startup (safe to call repeatedly)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="🎫 Ticket Booking API",
    description="A full-stack ticket booking system with JWT auth, Redis seat locking, and Celery email notifications.",
    version="1.0.0",
    docs_url="/docs",       # Swagger UI at http://localhost:8000/docs
    redoc_url="/redoc",     # ReDoc at http://localhost:8000/redoc
)

# Allow the Next.js frontend (running on port 3000) to call the API
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register all route groups
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)
app.include_router(reports.router)
app.include_router(notifications_router)


@app.get("/", tags=["Health"])
def root():
    """Health check endpoint."""
    return {"status": "ok", "message": "Ticket Booking API is running 🚀"}
