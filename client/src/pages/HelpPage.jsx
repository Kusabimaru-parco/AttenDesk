import React from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, QrCode, Mail, ScanLine, Smartphone, ArrowRight } from 'lucide-react';

export default function HelpPage({ brand }) {
  const brandColor = brand?.brand_color || '#4f46e5';

  const guides = [
    {
      step: 'Step 1',
      title: 'Create a Seminar & Share Your Registration Form',
      icon: CalendarPlus,
      desc: 'Click "New Seminar" on the Dashboard. Set your title, date, venue, banner image, and ticket categories. Click "Poster & Share" to copy the link or print a "Scan to Register" QR poster for your venue entrance.',
      link: '/admin',
      cta: 'Go to Dashboard',
    },
    {
      step: 'Step 2',
      title: 'Automatic Database & Unique QR Code Tickets',
      icon: QrCode,
      desc: 'Every time an attendee submits the form, they are saved in your database with a unique ticket code (e.g. AD-2026-XXXX-XXXX) and high-resolution QR code pass that they can download or print immediately.',
      link: '/admin',
      cta: 'View Attendees',
    },
    {
      step: 'Step 3',
      title: 'Automated Confirmation Emails',
      icon: Mail,
      desc: 'By default, emails are saved in the built-in Email Outbox so you can preview every ticket email safely. When ready for live events, open Branding & Email Settings, click the Gmail/SendGrid/Resend preset, and send a test email.',
      link: '/settings',
      cta: 'Configure Email',
    },
    {
      step: 'Step 4',
      title: 'Event-Day Check-In Scanner (Phones, Tablets & USB Scanners)',
      icon: ScanLine,
      desc: 'Open Check-In Scanner on any laptop, tablet, or smartphone. Use your camera or plug in a USB barcode scanner. Valid tickets flash Green, duplicate scans warn Amber, and invalid tickets alert Red.',
      link: '/scanner',
      cta: 'Open Scanner',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Quick-Start User Guide</h1>
        <p className="text-sm text-slate-600 mt-1">
          Everything you and your team need to run smooth, professional seminars from registration to check-in.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {guides.map((g) => (
          <div key={g.step} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                {g.step}
              </span>
              <g.icon className="w-5 h-5" style={{ color: brandColor }} />
            </div>
            <h2 className="text-base font-bold text-slate-900">{g.title}</h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed flex-1">{g.desc}</p>
            <Link
              to={g.link}
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
              style={{ color: brandColor }}
            >
              {g.cta}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ))}
      </div>

      <div className="bg-indigo-50 border border-indigo-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
          <Smartphone className="w-6 h-6" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-indigo-950 text-sm">Using Multiple Check-In Staff on Event Day?</h3>
          <p className="text-xs text-indigo-900/80 mt-1 leading-relaxed">
            Click <strong>Connect Staff Phones</strong> in the left sidebar. Your staff can scan the Wi-Fi QR code on your screen to open the check-in scanner on their own phones or tablets — all synced live to your database!
          </p>
        </div>
      </div>
    </div>
  );
}
