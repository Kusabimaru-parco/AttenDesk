import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  ArrowRight,
  QrCode,
  Mail,
  ScanLine,
  ShieldCheck,
  Search,
  Sparkles,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import { apiFetch } from '../api';

export default function HomePage({ brand, user }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    apiFetch('/api/events/public')
      .then((res) => setEvents(res.events || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const brandColor = brand?.brand_color || '#4f46e5';
  const filteredEvents = events.filter((ev) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      ev.title.toLowerCase().includes(q) ||
      ev.venue.toLowerCase().includes(q) ||
      (ev.organizer_name || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="bg-[#F5F7FA]">
      {/* Dark Obsidian ZeBeyond-Inspired Bento Hero */}
      <section className="relative bg-[#0B0F14] text-white overflow-hidden border-b border-white/10">
        <div className="absolute inset-0 bg-tech-grid opacity-80 pointer-events-none" />
        <div
          className="absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #10B981 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-32 -left-24 w-96 h-96 rounded-full blur-3xl opacity-20 pointer-events-none"
          style={{ background: `radial-gradient(circle, ${brandColor} 0%, transparent 70%)` }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-mono font-semibold bg-white/8 text-emerald-300 border border-white/12 mb-5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {(brand?.brand_name || 'AttenDesk').toUpperCase()} &middot; SMART SEMINAR PLATFORM
              </div>
              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-extrabold tracking-tight text-white leading-[1.08]">
                Frictionless Seminar Registration &amp;{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-indigo-300">
                  Instant QR Check-In
                </span>
              </h1>
              <p className="mt-4 sm:mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Register attendees in seconds, generate unique QR passes automatically, dispatch branded confirmation emails, and check guests in from any smartphone or barcode scanner.
              </p>

              <div className="mt-7 flex flex-col sm:flex-row gap-3">
                <a
                  href="#seminars"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-lg shadow-emerald-500/20 active:scale-[0.98] transition"
                >
                  Browse Open Seminars
                  <ArrowRight className="w-4 h-4" />
                </a>
                <Link
                  to={user ? '/admin' : '/login'}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 active:scale-[0.98] transition"
                >
                  {user ? 'Open Organizer Studio' : 'Organizer Portal'}
                </Link>
              </div>
            </div>

            {/* Right ZeBeyond Bento Live Pass Simulation Card */}
            <div className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2 rounded-2xl bg-[#131922]/90 border border-white/10 p-5 shadow-2xl backdrop-blur">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
                      <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                      Digital Pass Engine
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold bg-emerald-400/15 text-emerald-300 border border-emerald-400/25">
                      <CheckCircle2 className="w-3 h-3" />
                      VERIFIED
                    </span>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-white p-2 flex items-center justify-center shrink-0 shadow-md">
                      <QrCode className="w-full h-full text-slate-950" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs text-slate-400">Instant E-Ticket</div>
                      <div className="font-mono text-sm sm:text-base font-bold text-white tracking-wider truncate mt-0.5">
                        AD-2026-8F4A-9C12
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-white/10 text-slate-200">
                          VIP Pass
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/20 text-indigo-200">
                          Email Sent
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#131922]/90 border border-white/10 p-4">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono uppercase">Scan Speed</span>
                    <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  </div>
                  <div className="text-2xl font-extrabold text-white font-mono">0.3s</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Camera &amp; USB ready</div>
                </div>

                <div className="rounded-2xl bg-[#131922]/90 border border-white/10 p-4">
                  <div className="flex items-center justify-between text-slate-400 mb-2">
                    <span className="text-[11px] font-mono uppercase">Open Events</span>
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  </div>
                  <div className="text-2xl font-extrabold text-white font-mono">{events.length}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Live registration</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Step Modular Bento Strip */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            {
              step: '01',
              icon: Users,
              title: 'Online Registration',
              desc: 'Mobile-first forms with real-time capacity & duplicate checks.',
            },
            {
              step: '02',
              icon: QrCode,
              title: 'Unique QR Pass',
              desc: 'Instant database entry and downloadable high-res QR e-ticket.',
            },
            {
              step: '03',
              icon: Mail,
              title: 'Automated Email',
              desc: 'Branded confirmation email with embedded QR code ticket.',
            },
            {
              step: '04',
              icon: ScanLine,
              title: 'On-Site Check-In',
              desc: 'Scan with phones, tablets, or USB barcode scanners in real time.',
            },
          ].map((item) => (
            <div
              key={item.step}
              className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-9 h-9 rounded-xl bg-slate-900 text-emerald-400 flex items-center justify-center">
                  <item.icon className="w-4 h-4" />
                </div>
                <span className="font-mono text-xs font-bold text-slate-400">{item.step}</span>
              </div>
              <div className="font-bold text-sm text-slate-900">{item.title}</div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Active Seminars Catalog */}
      <section id="seminars" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-600">
              Event Directory
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">Upcoming Seminars</h2>
            <p className="text-sm text-slate-600 mt-1">Select an event to register and claim your digital QR pass.</p>
          </div>

          {events.length > 0 && (
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search seminars or venues..."
                className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white border border-slate-200 text-sm shadow-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="h-72 rounded-3xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-xs">
            <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-bold text-slate-900">
              {events.length === 0 ? 'No active seminars right now' : 'No matching seminars found'}
            </h3>
            <p className="text-sm text-slate-500 mt-1">
              {events.length === 0
                ? 'Organizers can sign in to create and publish new seminars.'
                : 'Try a different search keyword.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => {
              const registered = event.registered_count || 0;
              const seatsLeft = Math.max(0, event.capacity - registered);
              const pct = event.capacity > 0 ? Math.min(100, Math.round((registered / event.capacity) * 100)) : 0;
              const isFull = seatsLeft === 0;
              return (
                <div
                  key={event.id}
                  className="bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition overflow-hidden flex flex-col"
                >
                  {event.banner_url ? (
                    <img src={event.banner_url} alt={event.title} className="w-full h-40 object-cover" />
                  ) : (
                    <div className="h-2.5" style={{ backgroundColor: event.brand_color || brandColor }} />
                  )}

                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-slate-500 truncate">
                        {event.organizer_name}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
                          isFull ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                        }`}
                      >
                        {isFull ? 'Sold Out' : `${seatsLeft} seats left`}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 leading-snug">{event.title}</h3>
                    <p className="text-sm text-slate-600 mt-2 line-clamp-3 flex-1">{event.description}</p>

                    <div className="mt-5 space-y-2 text-xs text-slate-600 border-t border-slate-100 pt-4">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="font-medium text-slate-800">{event.event_date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        <span>{event.event_time}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                        <span className="truncate">{event.venue}</span>
                      </div>
                    </div>

                    <div className="mt-4">
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: event.brand_color || brandColor }}
                        />
                      </div>
                    </div>

                    <Link
                      to={`/register/${event.slug}`}
                      className="mt-5 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-bold text-white bg-slate-950 hover:bg-slate-800 active:scale-[0.98] shadow-sm transition"
                    >
                      {isFull ? 'View Event Details' : 'Register Now'}
                      <ArrowRight className="w-4 h-4 text-emerald-400" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
