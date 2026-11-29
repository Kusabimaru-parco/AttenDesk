import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Calendar,
  Users,
  CheckCircle2,
  ExternalLink,
  Copy,
  Check,
  Trash2,
  Edit3,
  ScanLine,
  ArrowRight,
  X,
  QrCode,
  Printer,
  Upload,
  Wand2,
} from 'lucide-react';
import { apiFetch } from '../api';

const EMPTY_FORM = {
  title: '',
  description: '',
  event_date: new Date().toISOString().slice(0, 10),
  event_time: '09:00 AM - 05:00 PM',
  venue: '',
  capacity: 200,
  brand_color: '#4f46e5',
  organizer_name: 'AttenDesk Events',
  banner_url: '',
  require_organization: true,
  require_phone: true,
  ticket_types: 'General Admission,VIP Pass,Speaker / Panelist,Student / Academic',
  is_active: true,
};

export default function AdminDashboard({ brand }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [error, setError] = useState('');

  const [posterEvent, setPosterEvent] = useState(null);
  const [posterQr, setPosterQr] = useState('');

  const loadEvents = () => {
    setLoading(true);
    apiFetch('/api/events')
      .then((res) => setEvents(res.events || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const totalRegistered = events.reduce((sum, e) => sum + (e.registered_count || 0), 0);
  const totalCheckedIn = events.reduce((sum, e) => sum + (e.checked_in_count || 0), 0);
  const checkinRate = totalRegistered > 0 ? Math.round((totalCheckedIn / totalRegistered) * 100) : 0;

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      brand_color: brand?.brand_color || '#4f46e5',
      organizer_name: brand?.brand_name || 'AttenDesk Events',
    });
    setError('');
    setModalOpen(true);
  };

  const openEdit = (ev) => {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      description: ev.description || '',
      event_date: ev.event_date,
      event_time: ev.event_time,
      venue: ev.venue,
      capacity: ev.capacity,
      brand_color: ev.brand_color || '#4f46e5',
      organizer_name: ev.organizer_name || '',
      banner_url: ev.banner_url || '',
      require_organization: ev.require_organization !== 0,
      require_phone: ev.require_phone !== 0,
      ticket_types: ev.ticket_types || 'General Admission,VIP Pass',
      is_active: Boolean(ev.is_active),
    });
    setError('');
    setModalOpen(true);
  };

  const handleBannerUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/api/setup/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: reader.result, prefix: 'banner' }),
        });
        setForm((f) => ({ ...f, banner_url: res.url }));
      } catch (err) {
        setError(err.message);
      } finally {
        setUploadingBanner(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await apiFetch(`/api/events/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch('/api/events', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (ev) => {
    if (!window.confirm(`Delete "${ev.title}" and all its attendee records?`)) return;
    await apiFetch(`/api/events/${ev.id}`, { method: 'DELETE' });
    loadEvents();
  };

  const copyLink = (ev) => {
    const url = `${window.location.origin}/register/${ev.slug}`;
    navigator.clipboard.writeText(url);
    setCopiedId(ev.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const openPoster = async (ev) => {
    setPosterEvent(ev);
    setPosterQr('');
    const url = `${window.location.origin}/register/${ev.slug}`;
    try {
      const res = await apiFetch(`/api/setup/qr-url?url=${encodeURIComponent(url)}`);
      setPosterQr(res.dataUrl);
    } catch {
      // ignore
    }
  };

  const brandColor = brand?.brand_color || '#4f46e5';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-emerald-600">
            Command Center
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
            {brand?.brand_name || 'AttenDesk'} Dashboard
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Create seminars, print QR registration posters, and track check-ins live.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <Link
            to="/scanner"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-full text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 shadow-xs transition"
          >
            <ScanLine className="w-4 h-4 text-emerald-600" />
            <span>Scanner</span>
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-sm active:scale-[0.98] transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Seminar</span>
          </button>
        </div>
      </div>

      {/* First-Time Friendly Welcome Banner */}
      {!brand?.setup_completed && (
        <div className="mb-6 p-5 rounded-3xl bg-[#0B0F14] text-white border border-white/10 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden">
          <div className="absolute inset-0 bg-tech-grid opacity-40 pointer-events-none" />
          <div className="relative flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-400/15 border border-emerald-400/25 flex items-center justify-center shrink-0">
              <Wand2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="font-bold text-base">Personalize Your App in 60 Seconds</div>
              <div className="text-xs text-slate-300 mt-0.5">
                Run the Guided Setup Wizard to add your company logo, brand colors, admin password, and email settings.
              </div>
            </div>
          </div>
          <Link
            to="/setup"
            className="relative w-full sm:w-auto text-center px-5 py-2.5 rounded-full bg-emerald-400 text-slate-950 font-bold text-xs hover:bg-emerald-300 shrink-0 transition"
          >
            Open Setup Wizard
          </Link>
        </div>
      )}

      {/* ZeBeyond Bento KPI Cards (2x2 on mobile, 4x1 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
        {[
          { label: 'Active Seminars', value: events.filter((e) => e.is_active).length, icon: Calendar, accent: 'text-emerald-400' },
          { label: 'Total Registered', value: totalRegistered, icon: Users, accent: 'text-sky-400' },
          { label: 'Checked In', value: totalCheckedIn, icon: CheckCircle2, accent: 'text-emerald-400' },
          { label: 'Check-In Rate', value: `${checkinRate}%`, icon: ScanLine, accent: 'text-indigo-400' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-[#0B0F14] text-white rounded-2xl sm:rounded-3xl border border-white/10 p-4 sm:p-5 shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 truncate">
                {kpi.label}
              </span>
              <kpi.icon className={`w-4 h-4 shrink-0 ${kpi.accent}`} />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono text-white mt-3">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Events List */}
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-bold text-slate-900">Your Seminars</h2>
          <span className="text-xs font-mono text-slate-500">{events.length} total</span>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading seminars...</div>
        ) : events.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-500">No seminars created yet.</p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-4 inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-slate-950 bg-emerald-400 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Create Your First Seminar
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {events.map((ev) => {
              const pct = ev.capacity > 0 ? Math.min(100, Math.round(((ev.registered_count || 0) / ev.capacity) * 100)) : 0;
              return (
                <div key={ev.id} className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: ev.brand_color }} />
                      <Link to={`/admin/events/${ev.id}`} className="text-base font-bold text-slate-900 hover:text-indigo-600 truncate">
                        {ev.title}
                      </Link>
                      <span
                        className={`text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full ${
                          ev.is_active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {ev.is_active ? 'OPEN' : 'CLOSED'}
                      </span>
                    </div>
                    <div className="mt-1.5 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                      <span>{ev.event_date} &middot; {ev.event_time}</span>
                      <span className="truncate">{ev.venue}</span>
                    </div>
                    <div className="mt-3 max-w-sm">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-600 font-medium">
                          {ev.registered_count || 0} / {ev.capacity} registered
                        </span>
                        <span className="text-emerald-600 font-bold">
                          {ev.checked_in_count || 0} checked in
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: ev.brand_color }} />
                      </div>
                    </div>
                  </div>

                  {/* Responsive Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 lg:pt-0 border-t border-slate-100 lg:border-0">
                    <button
                      type="button"
                      onClick={() => openPoster(ev)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 transition cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      QR Poster
                    </button>
                    <button
                      type="button"
                      onClick={() => copyLink(ev)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                    >
                      {copiedId === ev.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedId === ev.id ? 'Copied!' : 'Copy Link'}
                    </button>
                    <Link
                      to={`/register/${ev.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Form
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEdit(ev)}
                      className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition cursor-pointer"
                      title="Edit Seminar"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(ev)}
                      className="p-2 rounded-full text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      title="Delete Seminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Link
                      to={`/admin/events/${ev.id}`}
                      className="ml-auto sm:ml-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold text-white bg-slate-950 hover:bg-slate-800 transition"
                    >
                      Attendees
                      <ArrowRight className="w-3.5 h-3.5 text-emerald-400" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create / Edit Seminar Modal (Bottom sheet on mobile, centered modal on desktop) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between sticky top-0 bg-white z-10">
              <h3 className="font-bold text-slate-900">{editingId ? 'Edit Seminar' : 'Create New Seminar'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-xs">{error}</div>}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Seminar Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Executive Growth & AI Workshop"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="What attendees will learn..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={form.event_date}
                    onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Time</label>
                  <input
                    type="text"
                    value={form.event_time}
                    onChange={(e) => setForm({ ...form, event_time: e.target.value })}
                    placeholder="09:00 AM - 05:00 PM"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Venue / Location *</label>
                <input
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder="Grand Ballroom, Downtown Conference Center"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    value={form.capacity}
                    onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Accent Color</label>
                  <input
                    type="color"
                    value={form.brand_color}
                    onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
                    className="w-full h-11 rounded-xl border border-slate-300 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Organizer</label>
                  <input
                    type="text"
                    value={form.organizer_name}
                    onChange={(e) => setForm({ ...form, organizer_name: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm"
                  />
                </div>
              </div>

              {/* Event Banner Upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Event Banner Image (Optional)</label>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingBanner ? 'Uploading...' : form.banner_url ? 'Change Banner' : 'Upload Banner Image'}
                    <input type="file" accept="image/*" onChange={handleBannerUpload} className="hidden" />
                  </label>
                  {form.banner_url && (
                    <>
                      <img src={form.banner_url} alt="Banner preview" className="h-10 w-20 object-cover rounded-lg border border-slate-200" />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, banner_url: '' })}
                        className="text-xs text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Form Customization */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="text-xs font-bold text-slate-800">Registration Form Fields</div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Pass / Ticket Categories (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.ticket_types}
                    onChange={(e) => setForm({ ...form, ticket_types: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs"
                  />
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.require_organization}
                      onChange={(e) => setForm({ ...form, require_organization: e.target.checked })}
                    />
                    Require Organization
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.require_phone}
                      onChange={(e) => setForm({ ...form, require_phone: e.target.checked })}
                    />
                    Require Contact Number
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    Registration Open
                  </label>
                </div>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-full text-sm font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-full text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Seminar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable "Scan to Register" QR Poster Modal */}
      {posterEvent && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-5 bg-[#0B0F14] text-white flex items-center justify-between">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                  Walk-In Registration Poster
                </div>
                <div className="font-bold text-lg leading-tight mt-0.5">{posterEvent.title}</div>
              </div>
              <button onClick={() => setPosterEvent(null)} className="p-1 text-slate-400 hover:text-white print:hidden cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 text-center">
              <div className="text-sm font-bold text-slate-900 mb-1">Scan to Register &amp; Get Your QR Pass</div>
              <div className="text-xs text-slate-500 mb-5">
                {posterEvent.event_date} &middot; {posterEvent.venue}
              </div>
              {posterQr ? (
                <img src={posterQr} alt="Registration QR Poster" className="w-56 h-56 mx-auto rounded-2xl border-2 border-slate-200 p-3 bg-white shadow-xs" />
              ) : (
                <div className="w-56 h-56 mx-auto rounded-2xl bg-slate-100 animate-pulse" />
              )}
              <div className="mt-4 text-xs font-mono text-slate-500 break-all">
                {window.location.origin}/register/{posterEvent.slug}
              </div>

              <div className="mt-6 flex gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-full text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Poster
                </button>
                <button
                  type="button"
                  onClick={() => copyLink(posterEvent)}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-full text-sm font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  <Copy className="w-4 h-4" />
                  Copy URL
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
