import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Palette, UserCheck, Mail, Upload, ArrowRight, ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import { apiFetch, setAuth } from '../api';

export default function SetupWizardPage({ onComplete }) {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    brand_name: 'AttenDesk',
    brand_tagline: 'Seminar Registration & Smart QR Check-In',
    brand_color: '#4f46e5',
    brand_logo_data: '',
    support_email: 'support@attendesk.app',
    admin_name: 'Event Organizer',
    admin_email: 'admin@attendesk.app',
    admin_password: '',
    email_mode: 'local',
    smtp_host: '',
    smtp_port: '587',
    smtp_secure: 'false',
    smtp_user: '',
    smtp_pass: '',
    smtp_from: '',
  });

  const handleLogoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm((f) => ({ ...f, brand_logo_data: reader.result }));
    reader.readAsDataURL(file);
  };

  const handleFinish = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await apiFetch('/api/setup/complete', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setAuth(res.token, res.user);
      if (onComplete) onComplete(res.user);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const steps = [
    { num: 1, title: 'Your Brand', icon: Palette },
    { num: 2, title: 'Admin Account', icon: UserCheck },
    { num: 3, title: 'Email Setup', icon: Mail },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-8 py-6 text-white" style={{ backgroundColor: form.brand_color }}>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Guided Setup Wizard
          </div>
          <h1 className="text-2xl font-bold">Welcome to {form.brand_name || 'AttenDesk'}</h1>
          <p className="text-sm opacity-90 mt-1">
            Personalize your seminar registration app in 3 simple steps — no coding required.
          </p>
        </div>

        {/* Step Indicator */}
        <div className="px-8 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          {steps.map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className={`flex items-center gap-2 text-xs sm:text-sm font-semibold px-3 py-1.5 rounded-xl transition cursor-pointer ${
                step === s.num
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : step > s.num
                  ? 'text-emerald-700'
                  : 'text-slate-400'
              }`}
            >
              {step > s.num ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <s.icon className="w-4 h-4" />}
              <span>{s.num}. {s.title}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleFinish} className="p-8 space-y-5">
          {error && <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">{error}</div>}

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Company / App Name</label>
                  <input
                    type="text"
                    required
                    value={form.brand_name}
                    onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
                    placeholder="Acme Events"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
                  <input
                    type="email"
                    value={form.support_email}
                    onChange={(e) => setForm({ ...form, support_email: e.target.value })}
                    placeholder="help@yourdomain.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
                <input
                  type="text"
                  value={form.brand_tagline}
                  onChange={(e) => setForm({ ...form, brand_tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Theme Color</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={form.brand_color}
                      onChange={(e) => setForm({ ...form, brand_color: e.target.value })}
                      className="w-12 h-11 rounded-xl border border-slate-300 cursor-pointer"
                    />
                    <div className="flex gap-1.5">
                      {['#4f46e5', '#0f766e', '#2563eb', '#dc2626', '#7c3aed', '#0f172a'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setForm({ ...form, brand_color: c })}
                          className="w-7 h-7 rounded-full border-2 border-white shadow-xs cursor-pointer"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Upload Logo (Optional)</label>
                  <label className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    {form.brand_logo_data ? 'Logo Selected (Change)' : 'Choose PNG / JPG / SVG'}
                    <input type="file" accept="image/*" onChange={handleLogoFile} className="hidden" />
                  </label>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Organizer Full Name</label>
                <input
                  type="text"
                  required
                  value={form.admin_name}
                  onChange={(e) => setForm({ ...form, admin_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Admin Login Email</label>
                <input
                  type="email"
                  required
                  value={form.admin_email}
                  onChange={(e) => setForm({ ...form, admin_email: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Admin Password <span className="text-slate-400 font-normal">(leave blank to keep current password)</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={form.admin_password}
                  onChange={(e) => setForm({ ...form, admin_password: e.target.value })}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setForm({ ...form, email_mode: 'local' })}
                  className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
                    form.email_mode === 'local' ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="font-bold text-sm text-slate-900">Instant Mode (Recommended Now)</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Works right away with zero credentials. View all QR ticket emails in your built-in Outbox.
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, email_mode: 'smtp' })}
                  className={`p-4 rounded-2xl border-2 text-left transition cursor-pointer ${
                    form.email_mode === 'smtp' ? 'border-indigo-500 bg-indigo-50/40' : 'border-slate-200'
                  }`}
                >
                  <div className="font-bold text-sm text-slate-900">Connect Live Email (SMTP)</div>
                  <div className="text-xs text-slate-500 mt-1">
                    Send real emails via Gmail, SendGrid, or Resend. You can also configure this later in Settings.
                  </div>
                </button>
              </div>

              {form.email_mode === 'smtp' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <input
                    type="text"
                    placeholder="SMTP Host (e.g. smtp.gmail.com)"
                    value={form.smtp_host}
                    onChange={(e) => setForm({ ...form, smtp_host: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Port (587 or 465)"
                    value={form.smtp_port}
                    onChange={(e) => setForm({ ...form, smtp_port: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="SMTP Username / Email"
                    value={form.smtp_user}
                    onChange={(e) => setForm({ ...form, smtp_user: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  <input
                    type="password"
                    placeholder="App Password / API Key"
                    value={form.smtp_pass}
                    onChange={(e) => setForm({ ...form, smtp_pass: e.target.value })}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="text-xs font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                Skip for now
              </button>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep(step + 1)}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: form.brand_color }}
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: form.brand_color }}
              >
                <CheckCircle2 className="w-4 h-4" />
                {saving ? 'Finishing Setup...' : 'Launch Organizer Dashboard'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
