import React from 'react';
import { Calendar, Clock, MapPin, Download, Printer, CheckCircle2, Mail } from 'lucide-react';

export default function TicketCard({ attendee, event, emailInfo }) {
  const brandColor = event?.brand_color || '#4f46e5';
  const qrSrc = attendee.qr_data_url || attendee.qr_url;

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = qrSrc;
    link.download = `${attendee.ticket_code}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden max-w-xl mx-auto">
      <div className="px-6 py-5 text-white" style={{ backgroundColor: brandColor }}>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-widest opacity-90">
            Official Seminar E-Ticket
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-white/20">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {attendee.checked_in ? 'Checked In' : 'Confirmed'}
          </span>
        </div>
        <h2 className="text-xl sm:text-2xl font-bold mt-2">{event?.title || attendee.event_title}</h2>
      </div>

      <div className="p-6 sm:p-8">
        <div className="flex flex-col items-center text-center bg-slate-50 border border-slate-200 rounded-xl p-6 mb-6">
          <img
            src={qrSrc}
            alt={`QR Code for ${attendee.ticket_code}`}
            className="w-52 h-52 rounded-lg bg-white p-2 border border-slate-200 shadow-sm"
          />
          <div className="mt-4 font-mono text-lg font-bold tracking-wider text-slate-900">
            {attendee.ticket_code}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Present this QR code at the check-in desk on event day
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm mb-6">
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-xs text-slate-500">Attendee Name</div>
            <div className="font-semibold text-slate-900 mt-0.5">{attendee.full_name}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-xs text-slate-500">Organization</div>
            <div className="font-semibold text-slate-900 mt-0.5">{attendee.organization || '—'}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-xs text-slate-500">Email Address</div>
            <div className="font-semibold text-slate-900 mt-0.5 break-all">{attendee.email}</div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
            <div className="text-xs text-slate-500">Pass Type</div>
            <div className="font-semibold text-slate-900 mt-0.5">{attendee.ticket_type || 'General Admission'}</div>
          </div>
        </div>

        <div className="space-y-2 text-sm text-slate-600 border-t border-slate-200 pt-4 mb-6">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{event?.event_date || attendee.event_date}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{event?.event_time || attendee.event_time}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <span>{event?.venue || attendee.venue}</span>
          </div>
        </div>

        {emailInfo && (
          <div
            className={`mb-6 p-3.5 rounded-xl text-sm flex items-start gap-2.5 ${
              emailInfo.ok
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <Mail className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <div className="font-semibold">
                {emailInfo.ok ? 'Confirmation Email Dispatched' : 'Email Delivery Warning'}
              </div>
              <div className="text-xs opacity-90 mt-0.5">{emailInfo.message || emailInfo.error}</div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-3 print:hidden">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 transition cursor-pointer"
            style={{ backgroundColor: brandColor }}
          >
            <Download className="w-4 h-4" />
            Download QR Pass
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Ticket
          </button>
        </div>
      </div>
    </div>
  );
}
