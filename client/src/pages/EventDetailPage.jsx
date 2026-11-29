import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Download,
  QrCode,
  Mail,
  CheckCircle2,
  Circle,
  Trash2,
  ExternalLink,
  ScanLine,
  X,
} from 'lucide-react';
import { apiFetch, getToken } from '../api';
import TicketCard from '../components/TicketCard';

export default function EventDetailPage({ brand }) {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadData = async () => {
    setLoading(true);
    try {
      const [evRes, attRes] = await Promise.all([
        apiFetch(`/api/events/${id}`),
        apiFetch(`/api/registrations/event/${id}?search=${encodeURIComponent(search)}&status=${statusFilter}`),
      ]);
      setEvent(evRes.event);
      setAttendees(attRes.attendees || []);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id, statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData();
  };

  const handleToggleCheckIn = async (attendee) => {
    const res = await apiFetch(`/api/checkin/toggle/${attendee.id}`, { method: 'POST' });
    setAttendees((prev) => prev.map((a) => (a.id === attendee.id ? res.attendee : a)));
    loadData();
  };

  const handleResendEmail = async (attendee) => {
    try {
      const res = await apiFetch(`/api/registrations/${attendee.id}/resend-email`, { method: 'POST' });
      showToast(res.email?.message || 'Confirmation email resent!');
      loadData();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleDelete = async (attendee) => {
    if (!window.confirm(`Remove ${attendee.full_name} from this seminar?`)) return;
    await apiFetch(`/api/registrations/${attendee.id}`, { method: 'DELETE' });
    loadData();
  };

  const handleExportCsv = async () => {
    const res = await fetch(`/api/registrations/event/${id}/export`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${event?.slug || 'attendees'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
      <Link to="/admin" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-4">
        <ArrowLeft className="w-4 h-4" />
        Back to Dashboard
      </Link>

      {toast && (
        <div className="mb-4 p-3.5 rounded-2xl bg-[#0B0F14] text-emerald-300 border border-emerald-400/30 text-sm font-medium shadow-md">
          {toast}
        </div>
      )}

      {event && (
        <div className="bg-[#0B0F14] text-white rounded-3xl border border-white/10 p-5 sm:p-6 shadow-md mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-tech-grid opacity-40 pointer-events-none" />
          <div className="relative">
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">{event.title}</h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              {event.event_date} &middot; {event.event_time} &middot; {event.venue}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs font-mono font-semibold">
              <span className="px-3 py-1 rounded-full bg-white/10 text-slate-200 border border-white/10">
                Registered: {event.registered_count || 0} / {event.capacity}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-400/15 text-emerald-300 border border-emerald-400/25">
                Checked In: {event.checked_in_count || 0}
              </span>
            </div>
          </div>

          <div className="relative flex flex-wrap gap-2">
            <Link
              to={`/register/${event.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/10"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Form
            </Link>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/10 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <Link
              to={`/scanner?event=${event.id}`}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300"
            >
              <ScanLine className="w-3.5 h-3.5" />
              Scan Check-In
            </Link>
          </div>
        </div>
      )}

      {/* Search & Filter Bar */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, org, ticket..."
                className="w-full pl-10 pr-3 py-2.5 rounded-full border border-slate-300 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-full text-sm font-bold bg-slate-950 text-white hover:bg-slate-800 cursor-pointer shrink-0"
            >
              Search
            </button>
          </form>

          <div className="grid grid-cols-3 sm:flex gap-1 bg-slate-100 p-1 rounded-full">
            {[
              { key: 'all', label: 'All' },
              { key: 'checked_in', label: 'Checked In' },
              { key: 'pending', label: 'Pending' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  statusFilter === tab.key ? 'bg-white text-slate-950 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Card View (< md) */}
        <div className="md:hidden divide-y divide-slate-200">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading attendees...</div>
          ) : attendees.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              No attendees found. Share the registration link to start collecting entries.
            </div>
          ) : (
            attendees.map((a) => (
              <div key={a.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 truncate">{a.full_name}</div>
                    <div className="text-xs text-slate-500 truncate">{a.email}</div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      {a.organization || '—'} {a.contact_number ? `· ${a.contact_number}` : ''}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] font-bold px-2 py-1 rounded-lg bg-slate-100 text-slate-800 shrink-0">
                    {a.ticket_code}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleToggleCheckIn(a)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition cursor-pointer ${
                      a.checked_in
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-900 text-white'
                    }`}
                  >
                    {a.checked_in ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                    {a.checked_in ? 'Checked In' : 'Check In'}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(a)}
                      className="p-2.5 rounded-full bg-slate-100 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 cursor-pointer"
                      title="View QR Ticket"
                    >
                      <QrCode className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleResendEmail(a)}
                      className="p-2.5 rounded-full bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-600 cursor-pointer"
                      title="Resend Email"
                    >
                      <Mail className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(a)}
                      className="p-2.5 rounded-full bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      title="Delete Attendee"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Precision Table (md+) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase font-mono text-slate-500">
              <tr>
                <th className="px-4 py-3 font-semibold">Attendee</th>
                <th className="px-4 py-3 font-semibold">Organization &amp; Contact</th>
                <th className="px-4 py-3 font-semibold">Ticket Code</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Check-In Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                    Loading attendees...
                  </td>
                </tr>
              ) : attendees.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    No attendees found. Share the registration form link to start collecting registrations.
                  </td>
                </tr>
              ) : (
                attendees.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{a.full_name}</div>
                      <div className="text-xs text-slate-500">{a.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-800">{a.organization || '—'}</div>
                      <div className="text-xs text-slate-500">{a.contact_number}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-mono text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800">
                        {a.ticket_code}
                      </span>
                      <div className="text-[11px] text-slate-500 mt-1">{a.ticket_type}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          a.email_status === 'sent'
                            ? 'bg-emerald-50 text-emerald-700'
                            : a.email_status === 'delivered_sandbox'
                            ? 'bg-blue-50 text-blue-700'
                            : a.email_status === 'failed'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {a.email_status === 'delivered_sandbox' ? 'Outbox (Sandbox)' : a.email_status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleCheckIn(a)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                          a.checked_in
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {a.checked_in ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        {a.checked_in ? 'Checked In' : 'Pending'}
                      </button>
                      {a.checked_in_at && (
                        <div className="text-[11px] text-slate-400 mt-1">
                          {new Date(a.checked_in_at).toLocaleTimeString()}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setSelectedTicket(a)}
                          className="p-2 rounded-full text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          title="View QR Ticket"
                        >
                          <QrCode className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResendEmail(a)}
                          className="p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                          title="Resend Confirmation Email"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(a)}
                          className="p-2 rounded-full text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          title="Delete Attendee"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* QR Ticket Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-xl my-8">
            <button
              type="button"
              onClick={() => setSelectedTicket(null)}
              className="absolute -top-3 -right-3 z-10 w-10 h-10 rounded-full bg-white text-slate-800 shadow-lg flex items-center justify-center hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <TicketCard attendee={selectedTicket} event={event} />
          </div>
        </div>
      )}
    </div>
  );
}
