## Ticket Booking Application
A simplified ticket booking system with backend, frontend, and background task handling, built using Python, FastAPI, PostgreSQL, Redis, Celery, and React.

### Technology Stack
- **Backend:** Python, FastAPI, Uvicorn / Gunicorn
- **Database:** PostgreSQL, SQLAlchemy, Alembic
- **Cache / Queue:** Redis, Celery
- **Frontend:** React (or Next.js), Tailwind CSS
- **Authentication:** JWT-based authentication
- **Infrastructure:** Docker (preferred)

### Features
**User Management:**
- User registration and login using JWT authentication
- Secure password storage and token-based access

**Event Management:**
- Create and list events (movies, buses, shows, etc.)
- View event details and availability

**Ticket Booking:**
- Book tickets / reserve seats
- Prevent double booking using Redis (seat locking / temporary reservation)
- Store booking data in PostgreSQL
- Background task handling with Celery (booking confirmation simulation)
- Notifications via email to both user and admin
- Push notifications for booking confirmations

**Reports & Summaries**
- Total bookings
- Event-wise bookings
- User booking history

---

## 🏗️ Project Structure

```
ticket-booking-app/
├── backend/
│   ├── app/
│   │   ├── api/           # Route handlers (auth, events, bookings, reports, notifications)
│   │   ├── core/          # JWT security, app config
│   │   ├── db/            # SQLAlchemy engine + session
│   │   ├── models/        # ORM models (User, Event, Booking)
│   │   ├── schemas/       # Pydantic request/response schemas
│   │   ├── services/      # Business logic (booking with Redis lock)
│   │   └── tasks/         # Celery app + email tasks
│   ├── alembic/
│   │   └── versions/      # DB migration files
│   ├── seed_admin.py      # Seed script — admin user + sample events
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── app/
│   │   ├── login/         # Login page
│   │   ├── register/      # Registration page
│   │   ├── events/        # Event listing + booking UI
│   │   ├── my-bookings/   # Booking history + WebSocket push notifications
│   │   └── admin/         # Admin dashboard (reports, event management)
│   ├── components/        # Shared Navbar
│   ├── lib/               # Axios API client + auth helpers
│   └── Dockerfile
└── docker-compose.yml
```

---

### Email & Notifications
- Upon successful booking, emails are sent to: The user and The admin
- Push notifications for booking confirmations

### Reports
- Total bookings
- Event-wise bookings
- User booking history
