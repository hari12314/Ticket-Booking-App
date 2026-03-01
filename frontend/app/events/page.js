"use client";
import { useEffect, useState } from "react";
import Navbar from "../../components/Navbar";
import api from "../../lib/api";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { MapPin, Calendar, Armchair, Tag, Search, Filter } from "lucide-react";

const CATEGORY_STYLES = {
  movie:   { color: "bg-purple-500/20 text-purple-400 border-purple-500/30", emoji: "🎬" },
  bus:     { color: "bg-green-500/20 text-green-400 border-green-500/30",    emoji: "🚌" },
  show:    { color: "bg-orange-500/20 text-orange-400 border-orange-500/30", emoji: "🎭" },
  concert: { color: "bg-pink-500/20 text-pink-400 border-pink-500/30",       emoji: "🎵" },
  sports:  { color: "bg-red-500/20 text-red-400 border-red-500/30",          emoji: "⚽" },
};

function EventCard({ event, onBooked }) {
  const [seats, setSeats] = useState(1);
  const [loading, setLoading] = useState(false);
  const style = CATEGORY_STYLES[event.category] || {
    color: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    emoji: "🎟️",
  };
  const soldOut = event.available_seats === 0;
  const seatPct = Math.round(((event.total_seats - event.available_seats) / event.total_seats) * 100);

  const handleBook = async () => {
    setLoading(true);
    try {
      const res = await api.post("/api/bookings/", { event_id: event.id, seats });
      toast.success(`🎉 Booked! Ref: ${res.data.booking_ref}`);
      onBooked(); // Refresh events list
    } catch (err) {
      toast.error(err.response?.data?.detail || "Booking failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card p-6 flex flex-col gap-4 hover:border-slate-700 transition-all">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-bold text-white leading-tight">{event.title}</h2>
        <span className={`badge border ${style.color} whitespace-nowrap`}>
          {style.emoji} {event.category}
        </span>
      </div>

      {/* Description */}
      {event.description && (
        <p className="text-slate-400 text-sm line-clamp-2">{event.description}</p>
      )}

      {/* Details */}
      <div className="space-y-2 text-sm text-slate-400">
        <div className="flex items-center gap-2">
          <MapPin size={14} className="text-slate-500 shrink-0" />
          <span>{event.venue}</span>
        </div>
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-slate-500 shrink-0" />
          <span>{format(new Date(event.event_date), "dd MMM yyyy · hh:mm a")}</span>
        </div>
        <div className="flex items-center gap-2">
          <Armchair size={14} className="text-slate-500 shrink-0" />
          <span>
            <span className={soldOut ? "text-red-400" : "text-green-400"}>
              {event.available_seats}
            </span>
            {" / "}{event.total_seats} seats available
          </span>
        </div>
      </div>

      {/* Seat availability bar */}
      <div className="w-full bg-slate-800 rounded-full h-1.5">
        <div
          className={`h-1.5 rounded-full transition-all ${seatPct > 80 ? "bg-red-500" : seatPct > 50 ? "bg-amber-500" : "bg-green-500"}`}
          style={{ width: `${seatPct}%` }}
        />
      </div>

      {/* Price + booking */}
      <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-800">
        <div>
          <p className="text-2xl font-bold text-white">₹{event.price}</p>
          <p className="text-xs text-slate-500">per seat</p>
        </div>

        {!soldOut ? (
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              max={event.available_seats}
              value={seats}
              onChange={(e) => setSeats(Math.max(1, Math.min(event.available_seats, parseInt(e.target.value) || 1)))}
              className="w-16 text-center px-2 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm"
            />
            <button
              onClick={handleBook}
              disabled={loading}
              className="btn-primary py-2 px-4 text-sm"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                "Book Now"
              )}
            </button>
          </div>
        ) : (
          <span className="badge bg-red-500/20 text-red-400 border border-red-500/30">
            Sold Out
          </span>
        )}
      </div>
    </div>
  );
}

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const fetchEvents = async () => {
    try {
      const res = await api.get("/api/events/");
      setEvents(res.data);
      setFiltered(res.data);
    } catch {
      toast.error("Failed to load events.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  // Filter logic
  useEffect(() => {
    let result = events;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.venue.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q)
      );
    }
    if (categoryFilter !== "all") {
      result = result.filter((e) => e.category === categoryFilter);
    }
    setFiltered(result);
  }, [search, categoryFilter, events]);

  const categories = ["all", ...new Set(events.map((e) => e.category))];

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-white">Available Events</h1>
          <p className="text-slate-400 mt-1">
            {events.length} event{events.length !== 1 ? "s" : ""} available for booking
          </p>
        </div>

        {/* Search + Filter bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Search events, venues..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10"
            />
          </div>
          <div className="relative">
            <Filter size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="input pl-10 pr-8 appearance-none cursor-pointer capitalize"
            >
              {categories.map((c) => (
                <option key={c} value={c} className="capitalize">
                  {c === "all" ? "All Categories" : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Empty state */}
        {!loading && filtered.length === 0 && (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">🎟️</div>
            <p className="text-xl text-slate-300 font-semibold">No events found</p>
            <p className="text-slate-500 mt-1">Try a different search or category</p>
          </div>
        )}

        {/* Events grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((event) => (
            <EventCard key={event.id} event={event} onBooked={fetchEvents} />
          ))}
        </div>
      </main>
    </div>
  );
}
