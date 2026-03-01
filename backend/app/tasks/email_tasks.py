import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.core.config import settings
from app.tasks.celery_app import celery_app


def _send_email(to_email: str, subject: str, html_body: str) -> None:
    """
    Low-level SMTP email sender.
    This runs inside a Celery worker, NOT in the web request.
    """
    if not settings.MAIL_USERNAME or not settings.MAIL_PASSWORD:
        # Email not configured — just print to console for dev/demo
        print(f"[EMAIL SKIPPED - not configured] To: {to_email} | Subject: {subject}")
        return

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.MAIL_FROM
        msg["To"] = to_email
        msg.attach(MIMEText(html_body, "html"))

        with smtplib.SMTP(settings.MAIL_SERVER, settings.MAIL_PORT) as server:
            server.ehlo()
            server.starttls()
            server.login(settings.MAIL_USERNAME, settings.MAIL_PASSWORD)
            server.sendmail(settings.MAIL_FROM, to_email, msg.as_string())

        print(f"[EMAIL SENT] To: {to_email} | Subject: {subject}")
    except Exception as e:
        print(f"[EMAIL ERROR] To: {to_email} | Error: {e}")
        raise  # Re-raise so Celery marks the task as failed


def _booking_html(user_name: str, booking_ref: str, event_title: str,
                  event_date: str, venue: str, seats: int, total_price: float) -> str:
    """Generate the HTML body for a booking confirmation email."""
    return f"""
    <html>
    <body style="font-family: Arial, sans-serif; background: #f4f4f4; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: white; border-radius: 12px;
                  padding: 32px; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
        <h1 style="color: #2563eb;">🎫 Booking Confirmed!</h1>
        <p>Hi <strong>{user_name}</strong>, your ticket has been booked successfully.</p>

        <table style="width:100%; border-collapse:collapse; margin-top: 20px;">
          <tr style="background:#f0f4ff;">
            <td style="padding:12px; font-weight:bold;">Booking Reference</td>
            <td style="padding:12px;">{booking_ref}</td>
          </tr>
          <tr>
            <td style="padding:12px; font-weight:bold;">Event</td>
            <td style="padding:12px;">{event_title}</td>
          </tr>
          <tr style="background:#f0f4ff;">
            <td style="padding:12px; font-weight:bold;">Date</td>
            <td style="padding:12px;">{event_date}</td>
          </tr>
          <tr>
            <td style="padding:12px; font-weight:bold;">Venue</td>
            <td style="padding:12px;">{venue}</td>
          </tr>
          <tr style="background:#f0f4ff;">
            <td style="padding:12px; font-weight:bold;">Seats</td>
            <td style="padding:12px;">{seats}</td>
          </tr>
          <tr>
            <td style="padding:12px; font-weight:bold;">Total Paid</td>
            <td style="padding:12px; color:#16a34a; font-size:18px;"><strong>₹{total_price:.2f}</strong></td>
          </tr>
        </table>

        <p style="margin-top:24px; color:#6b7280; font-size:14px;">
          Thank you for booking with TicketApp! Show this email at the venue.
        </p>
      </div>
    </body>
    </html>
    """


@celery_app.task(name="send_booking_confirmation", bind=True, max_retries=3)
def send_booking_confirmation(
    self,
    user_email: str,
    user_name: str,
    booking_ref: str,
    event_title: str,
    event_date: str,
    venue: str,
    seats: int,
    total_price: float,
):
    """
    Celery task: sends booking confirmation emails to the user AND admin.
    This runs in the background — the API response returns immediately,
    and this task runs asynchronously in the celery_worker container.
    """
    print(f"[CELERY] Processing booking confirmation for {booking_ref}")

    html = _booking_html(user_name, booking_ref, event_title, event_date, venue, seats, total_price)

    # 1. Send to the user who booked
    try:
        _send_email(
            to_email=user_email,
            subject=f"✅ Booking Confirmed — {booking_ref}",
            html_body=html,
        )
    except Exception as exc:
        # Retry up to 3 times with 60-second delay
        raise self.retry(exc=exc, countdown=60)

    # 2. Notify the admin
    admin_html = f"""
    <html><body style="font-family:Arial,sans-serif; padding:20px;">
      <h2>🔔 New Booking Received</h2>
      <p><strong>Booking Ref:</strong> {booking_ref}</p>
      <p><strong>User:</strong> {user_name} ({user_email})</p>
      <p><strong>Event:</strong> {event_title}</p>
      <p><strong>Seats:</strong> {seats} | <strong>Revenue:</strong> ₹{total_price:.2f}</p>
    </body></html>
    """
    _send_email(
        to_email=settings.ADMIN_EMAIL,
        subject=f"New Booking — {booking_ref} | {event_title}",
        html_body=admin_html,
    )

    return {"status": "emails_sent", "booking_ref": booking_ref}
