from celery import Celery

from app.core.config import settings

# Create the Celery application
# broker = Redis (where tasks are sent)
# backend = Redis (where results are stored)
celery_app = Celery(
    "ticket_booking",
    broker=settings.REDIS_URL,
    backend=settings.REDIS_URL,
    include=["app.tasks.email_tasks"],
)

# Route email tasks to a dedicated queue
celery_app.conf.task_routes = {
    "app.tasks.email_tasks.*": {"queue": "email"},
}

celery_app.conf.update(
    task_serializer="json",
    result_serializer="json",
    accept_content=["json"],
)
