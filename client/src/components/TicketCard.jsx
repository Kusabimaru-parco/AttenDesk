import React from 'react';
import { Calendar, Clock, MapPin, Download, Printer, CheckCircle2, Mail } from 'lucide-react';

export default function TicketCard({ attendee, event, emailInfo }) {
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
    <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden max-w-xl mx-auto">
      <div className="px-6 py-5 bg-[#0B0F14] text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-tech-grid opacity-50 pointer-events-none" />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-slate-400">
              Official Seminar E-Ticket
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-emerald-400/20 text-emerald-300 border border-emerald-400/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {attendee.checked_in ? 'CHECKED IN' : 'CONFIRMED'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold mt-2 leading-snug">
            {event?.title || attendee.event_title}
          </h2>
        </div>
      </div>

      <div className="p-5 sm:p-8">
        <div className="flex flex-col items-center text-center bg-slate-50 border border-slate-200 rounded-2xl p-5 sm:p-6 mb-6">
          <img
            src={qrSrc}
            alt={`QR Code for ${attendee.ticket_code}`}
            className="w-48 h-48 sm:w-52 sm:h-52 rounded-xl bg-white p-2.5 border border-slate-200 shadow-sm"
          />
          <div className="mt-4 font-mono text-lg font-bold tracking-wider text-slate-900">
            {attendee.ticket_code}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Present this QR code at the check-in desk on event day
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-6">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] uppercase font-mono text-slate-500">Attendee</div>
            <div className="font-bold text-slate-900 mt-0.5">{attendee.full_name}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] uppercase font-mono text-slate-500">Organization</div>
            <div className="font-bold text-slate-900 mt-0.5">{attendee.organization || '—'}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] uppercase font-mono text-slate-500">Email</div>
            <div className="font-semibold text-slate-900 mt-0.5 break-all">{attendee.email}</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="text-[11px] uppercase font-mono text-slate-500">Pass Type</div>
            <div className="font-bold text-slate-900 mt-0.5">{attendee.ticket_type || 'General Admission'}</div>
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
            className={`mb-6 p-3.5 rounded-2xl text-sm flex items-start gap-2.5 ${
              emailInfo.ok
                ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                : 'bg-amber-50 text-amber-900 border border-amber-200'
            }`}
          >
            <Mail className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              <div className="font-bold">
                {emailInfo.ok ? 'Confirmation Email Dispatched' : 'Email Delivery Warning'}
              </div>
              <div className="text-xs opacity-90 mt-0.5">{emailInfo.message || emailInfo.error}</div>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 print:hidden">
          <button
            type="button"
            onClick={handleDownload}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-sm active:scale-[0.98] transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download QR Pass
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-[0.98] transition cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Print Ticket
          </button>
        </div>
      </div>
    </div>
  );
}
