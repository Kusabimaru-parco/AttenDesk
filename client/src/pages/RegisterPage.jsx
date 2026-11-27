import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, ArrowLeft, CheckCircle2, AlertCircle, Search } from 'lucide-react';
import { apiFetch } from '../api';
import TicketCard from '../components/TicketCard';

export default function RegisterPage({ brand }) {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    organization: '',
    contact_number: '',
    ticket_type: 'General Admission',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const [lookupCode, setLookupCode] = useState('');
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch(`/api/events/public/${slug}`)
      .then((res) => setEvent(res.event))
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await apiFetch('/api/registrations', {
        method: 'POST',
        body: JSON.stringify({
          event_slug: slug,
          ...form,
        }),
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!lookupCode.trim()) return;
    setLookupError('');
    try {
      const data = await apiFetch(`/api/registrations/ticket/${encodeURIComponent(lookupCode.trim())}`);
      setResult({ attendee: data.attendee, event });
    } catch (err) {
      setLookupError(err.message);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center text-slate-500">
        Loading seminar details...
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h1 className="text-xl font-bold text-slate-900">Seminar Not Available</h1>
        <p className="text-sm text-slate-600 mt-1">{loadError || 'This event could not be found.'}</p>
        <Link to="/" className="inline-flex items-center gap-2 mt-6 text-sm font-semibold text-indigo-600 hover:underline">
          <ArrowLeft className="w-4 h-4" />
          Back to Seminars
        </Link>
      </div>
    );
  }

  const brandColor = event.brand_color || brand?.brand_color || '#4f46e5';
  const seatsLeft = Math.max(0, event.capacity - (event.registered_count || 0));

  if (result) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold mb-2">
            <CheckCircle2 className="w-4 h-4" />
            Registration Complete
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">You&apos;re All Set!</h1>
          <p className="text-sm text-slate-600 mt-1">
            Save or print your QR ticket below. You will need it at the check-in desk.
          </p>
        </div>

        <TicketCard attendee={result.attendee} event={result.event || event} emailInfo={result.email} />

        <div className="text-center mt-8 print:hidden">
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setForm({
                full_name: '',
                email: '',
                organization: '',
                contact_number: '',
                ticket_type: 'General Admission',
              });
            }}
            className="text-sm font-semibold text-indigo-600 hover:underline cursor-pointer"
          >
            Register Another Attendee
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6">
        <ArrowLeft className="w-4 h-4" />
        All Seminars
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8 items-start">
        {/* Left: Event Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {event.banner_url && (
              <img src={event.banner_url} alt={event.title} className="w-full h-44 object-cover" />
            )}
            <div className="p-6 text-white" style={{ backgroundColor: brandColor }}>
              <div className="text-xs font-semibold uppercase tracking-wider opacity-90">
                {event.organizer_name}
              </div>
              <h1 className="text-2xl font-bold mt-2 leading-tight">{event.title}</h1>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-slate-600 leading-relaxed">{event.description}</p>
              <div className="space-y-2.5 text-sm text-slate-700 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-2.5">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span className="font-medium">{event.event_date}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{event.event_time}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{event.venue}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>
                    <strong>{seatsLeft}</strong> of {event.capacity} seats remaining
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Already registered? Lookup ticket */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-1">Already registered?</h3>
            <p className="text-xs text-slate-500 mb-3">Enter your ticket code to view or download your QR pass.</p>
            <form onSubmit={handleLookup} className="flex gap-2">
              <input
                type="text"
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="e.g. AD-2026-XXXX-XXXX"
                className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                Find
              </button>
            </form>
            {lookupError && <p className="text-xs text-red-600 mt-2">{lookupError}</p>}
          </div>
        </div>

        {/* Right: Registration Form */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <h2 className="text-xl font-bold text-slate-900">Attendee Registration Form</h2>
          <p className="text-sm text-slate-500 mt-1">
            Fill in your details below. Your unique QR code ticket will be generated immediately.
          </p>

          {error && (
            <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {seatsLeft === 0 ? (
            <div className="mt-6 p-6 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
              This seminar is currently at full capacity. Please check back later or contact the organizer.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Jane Doe"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jane.doe@company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <p className="text-xs text-slate-500 mt-1">Your QR code ticket will be emailed to this address.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Organization / Company {event.require_organization !== 0 && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="text"
                    required={event.require_organization !== 0}
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    placeholder="Acme Corp"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Contact Number {event.require_phone !== 0 && <span className="text-red-500">*</span>}
                  </label>
                  <input
                    type="tel"
                    required={event.require_phone !== 0}
                    value={form.contact_number}
                    onChange={(e) => setForm({ ...form, contact_number: e.target.value })}
                    placeholder="+1 (555) 234-5678"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Ticket / Pass Category</label>
                <select
                  value={form.ticket_type}
                  onChange={(e) => setForm({ ...form, ticket_type: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {(event.ticket_types || 'General Admission,VIP Pass,Speaker / Panelist,Student / Academic')
                    .split(',')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
                style={{ backgroundColor: brandColor }}
              >
                {submitting ? 'Generating Your QR Pass...' : 'Complete Registration & Get QR Ticket'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
