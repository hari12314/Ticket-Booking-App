"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "../../components/Navbar";
import api from "../../lib/api";
import { isAdmin } from "../../lib/auth";
import toast from "react-hot-toast";
import {
  BarChart3, Users, Ticket, TrendingUp, Plus, Trash2,
  IndianRupee, CalendarDays, Shield
} from "lucide-react";

// ── Stat Card ─────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color = "blue" }) {
  const colorMap = {
    blue: "bg-blue-600/20 text-blue-400",
    green: "bg-green-600/20 text-green-400",
    purple: "bg-purple-600/20 text-purple-400",
    amber: "bg-amber-600/20 text-amber-400",
  };
  return (
    <div className="card p-6 flex items-center gap-4">
      <div className={`p-3 rounded-xl ${colorMap[color]}`}>
        <Icon size={24} />
      </div>
      <div>
        <p className="text-slate-400 text-sm">{label}</p>
        <p className="text-2xl font-bold text-white">{value}</p>
      </div>
    </div>
  );
}

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "movie",
  venue: "",
  event_date: "",
  total_seats: 100,
  price: 200,
};

export default function AdminPage() {
  const router = useRouter();
  const [report, setReport] = useState(null);
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    if (!isAdmin()) {
      toast.error("Admin access required.");
      router.push("/events");
      return;
    }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [reportRes, eventsRes] = await Promise.all([
        api.get("/api/reports/summary"),
        api.get("/api/events/"),
      ]);
      setReport(reportRes.data);
      setEvents(eventsRes.data);
    } catch {
      toast.error("Failed to load admin data.");
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post("/api/events/", {
        ...form,
        total_seats: Number(form.total_seats),
        price: Number(form.price),
      });
      toast.success("Event created successfully!");
      setForm(EMPTY_FORM);
      fetchData();
      setActiveTab("events");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Failed to create event.");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteEvent = async (eventId, eventTitle) => {
    if (!confirm(`Delete "${eventTitle}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/events/${eventId}`);
      toast.success("Event deleted.");
      fetchData();
    } catch {
      toast.error("Failed to delete event.");
    }
  };

  const TABS = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "events", label: "Manage Events", icon: CalendarDays },
    { id: "create", label: "Create Event", icon: Plus },
    { id: "bookings", label: "Recent Bookings", icon: Ticket },
  ];

  return (
    <div className="min-h-screen">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="p-2 bg-amber-500/20 rounded-xl">
            <Shield size={24} className="text-amber-400" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Admin Dashboard</h1>
            <p className="text-slate-400 text-sm">Manage events, view reports, and monitor bookings</p>
          </div>
        </div>

        {/* Tab navigation */}
        <div className="flex gap-1 p-1 bg-slate-900 border border-slate-800 rounded-xl mb-8 overflow-x-auto">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-1 justify-center ${
                activeTab === id
                  ? "bg-blue-600 text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {/* ── OVERVIEW TAB ──────────────────────────────────────────── */}
        {activeTab === "overview" && report && (
          <div className="space-y-8">
            {/* Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard icon={Ticket}       label="Total Bookings" value={report.total_bookings} color="blue" />
              <StatCard icon={IndianRupee}  label="Total Revenue"  value={`₹${report.total_revenue?.toFixed(0)}`} color="green" />
              <StatCard icon={Users}        label="Total Users"    value={report.total_users} color="purple" />
              <StatCard icon={TrendingUp}   label="Events"         value={report.event_wise?.length} color="amber" />
            </div>

            {/* Event-wise table */}
            <div className="card overflow-hidden">
              <div className="p-6 border-b border-slate-800">
                <h2 className="text-lg font-bold text-white">Event-wise Breakdown</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-slate-500 border-b border-slate-800">
                      <th className="px-6 py-3">Event</th>
                      <th className="px-6 py-3">Category</th>
                      <th className="px-6 py-3">Seats Sold</th>
                      <th className="px-6 py-3">Bookings</th>
                      <th className="px-6 py-3">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.event_wise?.map((row) => (
                      <tr key={row.event_id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                        <td className="px-6 py-4 font-medium text-white">{row.event}</td>
                        <td className="px-6 py-4 text-slate-400 capitalize">{row.category}</td>
                        <td className="px-6 py-4 text-slate-300">{row.seats_sold} / {row.total_seats}</td>
                        <td className="px-6 py-4 text-slate-300">{row.bookings}</td>
                        <td className="px-6 py-4 text-green-400 font-semibold">₹{row.revenue}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ── MANAGE EVENTS TAB ─────────────────────────────────────── */}
        {activeTab === "events" && (
          <div className="card overflow-hidden">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">All Events ({events.length})</h2>
              <button
                onClick={() => setActiveTab("create")}
                className="btn-primary py-2 px-4 text-sm flex items-center gap-2"
              >
                <Plus size={16} /> Add Event
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-800">
                    <th className="px-6 py-3">Title</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Venue</th>
                    <th className="px-6 py-3">Available</th>
                    <th className="px-6 py-3">Price</th>
                    <th className="px-6 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr key={event.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="px-6 py-4 font-medium text-white">{event.title}</td>
                      <td className="px-6 py-4 text-slate-400 capitalize">{event.category}</td>
                      <td className="px-6 py-4 text-slate-400">{event.venue}</td>
                      <td className="px-6 py-4">
                        <span className={event.available_seats === 0 ? "text-red-400" : "text-green-400"}>
                          {event.available_seats}
                        </span>
                        <span className="text-slate-500"> / {event.total_seats}</span>
                      </td>
                      <td className="px-6 py-4 text-slate-300">₹{event.price}</td>
                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleDeleteEvent(event.id, event.title)}
                          className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {events.length === 0 && (
                <div className="text-center py-12 text-slate-500">
                  No events yet. Create one!
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── CREATE EVENT TAB ──────────────────────────────────────── */}
        {activeTab === "create" && (
          <div className="max-w-2xl">
            <div className="card p-8">
              <h2 className="text-xl font-bold text-white mb-6">Create New Event</h2>
              <form onSubmit={handleCreateEvent} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Title */}
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-300 mb-2">Event Title *</label>
                    <input className="input" placeholder="e.g. Avengers: Endgame" value={form.title}
                      onChange={(e) => setForm({ ...form, title: e.target.value })} required />
                  </div>

                  {/* Category */}
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Category *</label>
                    <select className="input appearance-none capitalize" value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {["movie", "bus", "show", "concert", "sports"].map((c) => (
                        <option key={c} value={c} className="capitalize">{c}</option>
                      ))}
                    </select>
                  </div>

                  {/* Venue */}
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Venue *</label>
                    <input className="input" placeholder="e.g. PVR Cinemas, Chennai" value={form.venue}
                      onChange={(e) => setForm({ ...form, venue: e.target.value })} required />
                  </div>

                  {/* Date */}
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Date & Time *</label>
                    <input type="datetime-local" className="input" value={form.event_date}
                      onChange={(e) => setForm({ ...form, event_date: e.target.value })} required />
                  </div>

                  {/* Total Seats */}
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2">Total Seats *</label>
                    <input type="number" min="1" className="input" value={form.total_seats}
                      onChange={(e) => setForm({ ...form, total_seats: e.target.value })} required />
                  </div>

                  {/* Price */}
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-300 mb-2">Price per Seat (₹) *</label>
                    <input type="number" min="0" step="0.01" className="input" value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })} required />
                  </div>

                  {/* Description */}
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-slate-300 mb-2">Description</label>
                    <textarea className="input resize-none h-24" placeholder="Optional description..."
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })} />
                  </div>
                </div>

                <button type="submit" disabled={creating} className="btn-primary w-full flex items-center justify-center gap-2">
                  {creating ? (
                    <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating...</>
                  ) : (
                    <><Plus size={18} /> Create Event</>
                  )}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ── RECENT BOOKINGS TAB ───────────────────────────────────── */}
        {activeTab === "bookings" && report && (
          <div className="card overflow-hidden">
            <div className="p-6 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white">Recent Bookings (Last 10)</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-800">
                    <th className="px-6 py-3">Ref</th>
                    <th className="px-6 py-3">User</th>
                    <th className="px-6 py-3">Event</th>
                    <th className="px-6 py-3">Seats</th>
                    <th className="px-6 py-3">Total</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {report.recent_bookings?.map((b) => (
                    <tr key={b.booking_ref} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                      <td className="px-6 py-4 font-mono text-blue-400 text-xs">{b.booking_ref}</td>
                      <td className="px-6 py-4">
                        <p className="text-slate-200 font-medium">{b.user}</p>
                        <p className="text-slate-500 text-xs">{b.user_email}</p>
                      </td>
                      <td className="px-6 py-4 text-slate-300">{b.event}</td>
                      <td className="px-6 py-4 text-slate-400">{b.seats}</td>
                      <td className="px-6 py-4 text-green-400 font-semibold">₹{b.total}</td>
                      <td className="px-6 py-4">
                        <span className={`badge border ${
                          b.status === "confirmed" ? "bg-green-500/20 text-green-400 border-green-500/30" :
                          b.status === "pending"   ? "bg-amber-500/20 text-amber-400 border-amber-500/30" :
                                                     "bg-red-500/20 text-red-400 border-red-500/30"
                        }`}>
                          {b.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">{b.booked_at?.slice(0, 10)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {report.recent_bookings?.length === 0 && (
                <div className="text-center py-12 text-slate-500">No bookings yet.</div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
