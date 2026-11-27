import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Users, ArrowRight, QrCode, Mail, ScanLine, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../api';

export default function HomePage({ brand, user }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch('/api/events/public')
      .then((res) => setEvents(res.events || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const brandColor = brand?.brand_color || '#4f46e5';

  return (
    <div>
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
          <div className="max-w-3xl">
            <div
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold mb-4"
              style={{ backgroundColor: `${brandColor}15`, color: brandColor }}
            >
              <QrCode className="w-3.5 h-3.5" />
              {brand?.brand_name || 'AttenDesk'} &middot; Automated Seminar Ticketing &amp; QR Check-In
            </div>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Seamless Seminar Registration &amp; Instant QR Passes
            </h1>
            <p className="mt-4 text-lg text-slate-600 leading-relaxed">
              Register online in seconds, receive your unique QR code ticket automatically by email, and breeze through on-site check-in on event day.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#seminars"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
                style={{ backgroundColor: brandColor }}
              >
                Browse Upcoming Seminars
                <ArrowRight className="w-4 h-4" />
              </a>
              <Link
                to={user ? '/admin' : '/login'}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition"
              >
                {user ? 'Open Organizer Dashboard' : 'Organizer Portal'}
              </Link>
            </div>
          </div>

          {/* 4-Step Feature Strip */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                icon: Users,
                title: '1. Online Registration',
                desc: 'Branded web forms with real-time capacity and validation.',
              },
              {
                icon: QrCode,
                title: '2. Unique QR Generation',
                desc: 'Automatic database entry & cryptographically unique QR pass.',
              },
              {
                icon: Mail,
                title: '3. Automated Email Tickets',
                desc: 'Instant confirmation email with embedded QR code pass.',
              },
              {
                icon: ScanLine,
                title: '4. Fast On-Site Check-In',
                desc: 'Scan with any smartphone camera or USB barcode scanner.',
              },
            ].map((item) => (
              <div key={item.title} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                <item.icon className="w-5 h-5 mb-2.5" style={{ color: brandColor }} />
                <div className="font-semibold text-sm text-slate-900">{item.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Active Seminars List */}
      <section id="seminars" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Upcoming Seminars</h2>
            <p className="text-sm text-slate-600 mt-1">Select an event below to register and claim your QR pass.</p>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <ShieldCheck className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-semibold text-slate-900">No active seminars right now</h3>
            <p className="text-sm text-slate-500 mt-1">Organizers can log in to create and publish new seminars.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => {
              const seatsLeft = Math.max(0, event.capacity - (event.registered_count || 0));
              const isFull = seatsLeft === 0;
              return (
                <div
                  key={event.id}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition overflow-hidden flex flex-col"
                >
                  <div className="h-2.5" style={{ backgroundColor: event.brand_color || brandColor }} />
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {event.organizer_name}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                          isFull ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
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
                        <span>{event.event_date}</span>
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

                    <Link
                      to={`/register/${event.slug}`}
                      className="mt-6 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 transition"
                      style={{ backgroundColor: event.brand_color || brandColor }}
                    >
                      {isFull ? 'View Event' : 'Register Now'}
                      <ArrowRight className="w-4 h-4" />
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
