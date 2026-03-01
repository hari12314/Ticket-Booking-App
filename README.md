<<<<<<< HEAD
# 🎫 TicketApp — Ticket Booking Application

A full-stack ticket booking system built for the **Pinesphere Round 1 Assignment**.

---

## 📦 Tech Stack

| Layer          | Technology                                        |
|----------------|---------------------------------------------------|
| Backend        | Python 3.11, FastAPI, Uvicorn                     |
| Database       | PostgreSQL 15, SQLAlchemy 2, Alembic              |
| Cache / Queue  | Redis 7, Celery 5, Flower (monitoring)            |
| Frontend       | Next.js 14, Tailwind CSS                          |
| Auth           | JWT (python-jose + passlib/bcrypt)                |
| Notifications  | WebSocket (real-time push) + Celery email (async) |
| Infrastructure | Docker + Docker Compose                           |

---

## ✅ Features

- **User registration & login** — JWT-based authentication (24h token)
- **Browse & filter events** — movies, buses, concerts, shows, sports; search + category filter
- **Seat booking** — pick seat quantity, instant confirmation
- **Double-booking prevention** — Redis distributed lock + PostgreSQL `SELECT FOR UPDATE`
- **Background email notifications** — Celery sends confirmation to user AND admin
- **Real-time push notifications** — WebSocket delivers booking confirmation instantly in-browser
- **Admin dashboard** — create/delete events, view full booking reports
- **Reports** — total bookings, revenue, event-wise breakdown, user booking history
- **Docker Compose** — one command to start everything

---

## 🚀 Quick Start

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) + [Docker Compose](https://docs.docker.com/compose/)

### 1. Clone the repository
```bash
git clone https://github.com/yourusername/ticket-booking-app.git
cd ticket-booking-app
```

### 2. Configure environment
```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`. For a local demo the defaults work out of the box.
For emails to actually send, fill in Gmail SMTP credentials (see Email Setup below).

### 3. Start all services
```bash
docker compose up --build
```

This starts: PostgreSQL · Redis · FastAPI backend · Celery worker · Flower · Next.js frontend

### 4. Seed the database (admin user + sample events)
```bash
docker exec ticketapp_backend python seed_admin.py
```

### 5. Open the app

| Service            | URL                          |
|--------------------|------------------------------|
| Frontend           | http://localhost:3000        |
| API Docs (Swagger) | http://localhost:8000/docs   |
| Celery Flower      | http://localhost:5555        |

### 6. Log in as admin
```
Email:    admin@ticketapp.com
Password: admin123
```

---

## 📧 Email Setup (Gmail SMTP)

To enable email confirmations (sent by Celery in the background):

1. Go to your Google Account → **Security** → **2-Step Verification** → **App Passwords**
2. Generate an app password for "Mail"
3. Fill in `backend/.env`:

```env
MAIL_USERNAME=your-gmail@gmail.com
MAIL_PASSWORD=xxxx xxxx xxxx xxxx
MAIL_FROM=your-gmail@gmail.com
ADMIN_EMAIL=admin@yourcompany.com
```

> If email is not configured, bookings still work — confirmations are printed to the Celery worker logs.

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

## 🔐 API Endpoints

### Authentication
| Method | Endpoint              | Description        | Auth     |
|--------|-----------------------|--------------------|----------|
| POST   | `/api/auth/register`  | Register new user  | Public   |
| POST   | `/api/auth/login`     | Login, receive JWT | Public   |
| GET    | `/api/auth/me`        | Get current user   | Required |

### Events
| Method | Endpoint             | Description     | Auth   |
|--------|----------------------|-----------------|--------|
| GET    | `/api/events/`       | List all events | Public |
| GET    | `/api/events/{id}`   | Get event       | Public |
| POST   | `/api/events/`       | Create event    | Admin  |
| PUT    | `/api/events/{id}`   | Update event    | Admin  |
| DELETE | `/api/events/{id}`   | Delete event    | Admin  |

### Bookings
| Method | Endpoint             | Description    | Auth     |
|--------|----------------------|----------------|----------|
| POST   | `/api/bookings/`     | Book tickets   | Required |
| GET    | `/api/bookings/my`   | My bookings    | Required |
| GET    | `/api/bookings/{id}` | Single booking | Required |

### Reports (Admin)
| Method | Endpoint                          | Description          | Auth  |
|--------|-----------------------------------|----------------------|-------|
| GET    | `/api/reports/summary`            | Stats dashboard      | Admin |
| GET    | `/api/reports/user/{id}/history`  | User booking history | Admin |

### Notifications
| Protocol  | Endpoint                          | Description               |
|-----------|-----------------------------------|---------------------------|
| WebSocket | `/api/notifications/ws/{user_id}` | Real-time push events     |

---

## 🔒 Double Booking Prevention

Two-layer protection ensures no seat is ever double-booked:

1. **Redis distributed lock** — `SET booking_lock:{event_id}:{user_id} NX EX 300`
   - Atomic "set if not exists" prevents concurrent requests from the same user

2. **PostgreSQL `SELECT FOR UPDATE`** — Row-level lock on the event record
   - Ensures `available_seats` is decremented atomically across all server instances

---

## 🔔 Notification Flow

```
User clicks "Book Now"
        │
        ▼
 FastAPI creates booking (Redis lock + DB transaction)
        │
        ├──► WebSocket push → user's browser (instant, in-app banner)
        │
        └──► Celery task enqueued → SMTP email to user + admin (background)
```

---

## 🗄️ Database Migrations

```bash
# Apply all migrations
docker exec ticketapp_backend alembic upgrade head

# Generate a new migration after model changes
docker exec ticketapp_backend alembic revision --autogenerate -m "description"

# Rollback last migration
docker exec ticketapp_backend alembic downgrade -1
```

---

## 🌸 Celery Monitoring (Flower)

Visit **http://localhost:5555** to monitor background tasks in real time — see email tasks being processed after each booking.

---

## 🧪 Running Without Docker

```bash
# Backend
cd backend
pip install -r requirements.txt
# Set DATABASE_URL and REDIS_URL in .env or environment
uvicorn app.main:app --reload

# Celery worker (separate terminal)
celery -A app.tasks.celery_app worker --loglevel=info -Q email,celery

# Frontend
cd frontend
npm install
npm run dev
```
=======
# Ticket-Booking-App
A full-stack ticket booking system with FastAPI backend, React frontend, PostgreSQL database, and JWT-based authentication.
>>>>>>> 1615043aad68e240bde8297c15acc966af0fa60c
