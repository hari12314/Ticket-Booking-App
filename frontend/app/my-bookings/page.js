"use client";
import { useEffect, useState, useCallback } from "react";
import Navbar from "../../components/Navbar";
import api from "../../lib/api";
import { getUser } from "../../lib/auth";
import toast from "react-hot-toast";
import { format } from "date-fns";
import {
  Ticket, MapPin, Calendar, Users, IndianRupee,
  CheckCircle2, Clock, XCircle, Bell
} from "lucide-react";

const STATUS_STYLES = {
  confirmed: {
    badge: "bg-green-500/20 text-green-400 border-green-500/30",
    icon: CheckCircle2,
  },
  pending: {
    badge: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    icon: Clock,
  },
  cancelled: {
    badge: "bg-red-500/20 text-red-400 border-red-500/30",
    icon: XCircle,
  },
};

const CATEGORY_EMOJI = {
  movie: "🎬", bus: "🚌", show: "🎭", concert: "🎵", sports: "⚽",
};

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  // ── WebSocket push notifications ──────────────────────────────────
  useEffect(() => {
    const user = getUser();
    if (!user) return;

    const wsUrl = `${
      (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace("http", "ws")
    }/api/notifications/ws/${user.id}`;

    let ws;
    let pingInterval;

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl);
        ws.onopen = () => {
          pingInterval = setInterval(() => ws?.send("ping"), 25000);
        };
        ws.onmessage = (e) => {
          try {
            const msg = JSON.parse(e.data);
            if (msg.type === "booking_confirmed") {
              setNotification(msg);
              fetchBookings();
              setTimeout(() => setNotification(null), 6000);
            }
          } catch {}
        };
        ws.onclose = () => {
          clearInterval(pingInterval);
          setTimeout(connect, 3000);
        };
        ws.onerror = () => ws.close();
      } catch {}
    };

    connect();
    return () => {
      clearInterval(pingInterval);
      ws?.close();
    };
  }, []);

  const fetchBookings = useCallback(() => {
    api
      .get("/api/bookings/my")
      .then((res) => setBookings(res.data))
      .catch(() => toast.error("Failed to load bookings."))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const totalSpent = bookings.reduce((sum, b) => sum + b.total_price, 0);

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* Push notification banner */}
      {notification && (
        <div className="fixed top-20 right-4 z-50 max-w-sm w-full">
          <div className="card p-4 border-green-500/40 bg-green-500/10 flex items-start gap-3">
            <div className="p-2 bg-green-500/20 rounded-lg shrink-0">
              <Bell size={18} className="text-green-400" />
            </div>
            <div>
              <p className="font-semibold text-green-400 text-sm">Booking Confirmed!</p>
              <p className="text-slate-300 text-xs mt-0.5">{notification.message}</p>
              {notification.event && (
                <p className="text-slate-400 text-xs mt-1">
                  {notification.event} · {notification.seats} seat(s) · ₹{notification.total?.toFixed(2)}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <div className="mb-8 flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-white">My Bookings</h1>
            <p className="text-slate-400 mt-1">
              {bookings.length} booking{bookings.length !== 1 ? "s" : ""}
            </p>
          </div>
          {bookings.length > 0 && (
            <div className="card px-5 py-3 text-right">
              <p className="text-xs text-slate-500 mb-0.5">Total Spent</p>
              <p className="text-xl font-bold text-green-400">₹{totalSpent.toFixed(2)}</p>
            </div>
          )}
        </div>

        {loading && (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {!loading && bookings.length === 0 && (
          <div className="text-center py-20 card">
            <div className="text-5xl mb-4">🎟️</div>
            <p className="text-xl text-slate-300 font-semibold">No bookings yet</p>
            <p className="text-slate-500 mt-1">Go explore available events and book your first ticket!</p>
            <a href="/events" className="inline-block mt-6 btn-primary">Browse Events</a>
          </div>
        )}

        <div className="space-y-4">
          {bookings.map((booking) => {
            const statusStyle = STATUS_STYLES[booking.status] || STATUS_STYLES.pending;
            const StatusIcon = statusStyle.icon;
            const emoji = CATEGORY_EMOJI[booking.event_category] || "🎟️";
            return (
              <div key={booking.id} className="card p-6 hover:border-slate-700 transition-all">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="p-3 bg-blue-600/20 rounded-xl shrink-0">
                      <Ticket size={24} className="text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-white text-lg truncate">
                        {emoji} {booking.event_title || `Event #${booking.event_id}`}
                      </p>
                      <p className="font-mono text-blue-400 text-xs mt-0.5">{booking.booking_ref}</p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-sm text-slate-400">
                        {booking.event_venue && (
                          <span className="flex items-center gap-1">
                            <MapPin size={13} />{booking.event_venue}
                          </span>
                        )}
                        {booking.event_date && (
                          <span className="flex items-center gap-1">
                            <Calendar size={13} />
                            {format(new Date(booking.event_date), "dd MMM yyyy · hh:mm a")}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Users size={13} />{booking.seats} seat{booking.seats > 1 ? "s" : ""}
                        </span>
                      </div>
                      <p className="text-slate-500 text-xs mt-2">
                        Booked on {format(new Date(booking.created_at), "dd MMM yyyy")}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2 shrink-0">
                    <p className="text-2xl font-bold text-white flex items-center gap-1">
                      <IndianRupee size={20} />{booking.total_price.toFixed(2)}
                    </p>
                    <span className={`badge border ${statusStyle.badge} flex items-center gap-1`}>
                      <StatusIcon size={12} />{booking.status}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
