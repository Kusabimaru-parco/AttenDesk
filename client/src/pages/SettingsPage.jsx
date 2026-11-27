import React, { useEffect, useState } from 'react';
import { Save, Mail, Send, Palette, Eye, X, CheckCircle2, AlertCircle, Upload } from 'lucide-react';
import { apiFetch } from '../api';

export default function SettingsPage({ brand, onBrandUpdated }) {
  const [settings, setSettings] = useState(null);
  const [logs, setLogs] = useState([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);
  const [previewLog, setPreviewLog] = useState(null);

  const loadAll = async () => {
    const [sRes, lRes] = await Promise.all([
      apiFetch('/api/settings'),
      apiFetch('/api/settings/email-logs'),
    ]);
    setSettings(sRes.settings);
    setLogs(lRes.logs || []);
  };

  useEffect(() => {
    loadAll().catch((err) => setError(err.message));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const res = await apiFetch('/api/settings', {
        method: 'PUT',
        body: JSON.stringify(settings),
      });
      setSettings(res.settings);
      setMessage('Settings saved successfully!');
      if (onBrandUpdated) onBrandUpdated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async (e) => {
    e.preventDefault();
    if (!testEmail.trim()) return;
    setSendingTest(true);
    setMessage('');
    setError('');
    try {
      const res = await apiFetch('/api/settings/test-email', {
        method: 'POST',
        body: JSON.stringify({ to: testEmail.trim() }),
      });
      setMessage(res.message);
      loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setSendingTest(false);
    }
  };

  const applySmtpPreset = (preset) => {
    if (preset === 'gmail') {
      setSettings((s) => ({ ...s, email_mode: 'smtp', smtp_host: 'smtp.gmail.com', smtp_port: '465', smtp_secure: 'true' }));
    } else if (preset === 'sendgrid') {
      setSettings((s) => ({ ...s, email_mode: 'smtp', smtp_host: 'smtp.sendgrid.net', smtp_port: '587', smtp_secure: 'false', smtp_user: 'apikey' }));
    } else if (preset === 'resend') {
      setSettings((s) => ({ ...s, email_mode: 'smtp', smtp_host: 'smtp.resend.com', smtp_port: '465', smtp_secure: 'true', smtp_user: 'resend' }));
    }
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const res = await apiFetch('/api/setup/upload', {
          method: 'POST',
          body: JSON.stringify({ dataUrl: reader.result, prefix: 'logo' }),
        });
        setSettings((s) => ({ ...s, brand_logo: res.url }));
      } catch (err) {
        setError(err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  if (!settings) {
    return <div className="max-w-5xl mx-auto px-4 py-12 text-center text-sm text-slate-500">Loading settings...</div>;
  }

  const brandColor = settings.brand_color || brand?.brand_color || '#4f46e5';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">White-Label &amp; Email Automation Settings</h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Customize branding for your clients and configure automated QR ticket email delivery.
        </p>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* White-Label Branding */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex items-center gap-2 font-bold text-slate-900 mb-4">
            <Palette className="w-5 h-5 text-indigo-600" />
            White-Label Branding
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">App / Brand Name</label>
              <input
                type="text"
                value={settings.brand_name || ''}
                onChange={(e) => setSettings({ ...settings, brand_name: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={settings.brand_tagline || ''}
                onChange={(e) => setSettings({ ...settings, brand_tagline: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                value={settings.support_email || ''}
                onChange={(e) => setSettings({ ...settings, support_email: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Brand Color</label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={settings.brand_color || '#4f46e5'}
                  onChange={(e) => setSettings({ ...settings, brand_color: e.target.value })}
                  className="w-12 h-10 rounded-lg border border-slate-300 cursor-pointer"
                />
                <input
                  type="text"
                  value={settings.brand_color || ''}
                  onChange={(e) => setSettings({ ...settings, brand_color: e.target.value })}
                  className="flex-1 px-3 py-2 rounded-xl border border-slate-300 font-mono text-sm"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Brand Logo (PNG / JPG / SVG)</label>
              <div className="flex items-center gap-3">
                {settings.brand_logo && (
                  <img
                    src={settings.brand_logo}
                    alt="Brand Logo"
                    className="w-12 h-12 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1"
                  />
                )}
                <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  {settings.brand_logo ? 'Change Logo' : 'Upload Company Logo'}
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
                </label>
                {settings.brand_logo && (
                  <button
                    type="button"
                    onClick={() => setSettings({ ...settings, brand_logo: '' })}
                    className="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Automated Email Delivery */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Mail className="w-5 h-5 text-indigo-600" />
              Automated Email Delivery (Step 3)
            </div>
            <div className="flex gap-1.5">
              {['gmail', 'sendgrid', 'resend'].map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => applySmtpPreset(p)}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 capitalize cursor-pointer"
                >
                  {p} Preset
                </button>
              ))}
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Delivery Mode</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSettings({ ...settings, email_mode: 'local' })}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  settings.email_mode === 'local'
                    ? 'border-indigo-500 bg-indigo-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-sm text-slate-900">Local Outbox (Test / Sandbox)</div>
                <div className="text-xs text-slate-500 mt-0.5">Captures full HTML QR emails below without external SMTP.</div>
              </button>
              <button
                type="button"
                onClick={() => setSettings({ ...settings, email_mode: 'smtp' })}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                  settings.email_mode === 'smtp'
                    ? 'border-indigo-500 bg-indigo-50/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="font-semibold text-sm text-slate-900">Live SMTP Delivery</div>
                <div className="text-xs text-slate-500 mt-0.5">Sends real emails via Gmail, SendGrid, Resend, or custom SMTP.</div>
              </button>
            </div>
          </div>

          {settings.email_mode === 'smtp' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Host</label>
                <input
                  type="text"
                  value={settings.smtp_host || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_host: e.target.value })}
                  placeholder="smtp.gmail.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Port</label>
                  <input
                    type="text"
                    value={settings.smtp_port || '587'}
                    onChange={(e) => setSettings({ ...settings, smtp_port: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">TLS/SSL</label>
                  <select
                    value={String(settings.smtp_secure)}
                    onChange={(e) => setSettings({ ...settings, smtp_secure: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="false">STARTTLS (587)</option>
                    <option value="true">SSL/TLS (465)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Username</label>
                <input
                  type="text"
                  value={settings.smtp_user || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_user: e.target.value })}
                  placeholder="your-email@gmail.com or apikey"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SMTP Password / API Key</label>
                <input
                  type="password"
                  value={settings.smtp_pass || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_pass: e.target.value })}
                  placeholder="App Password or API Key"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">From Address</label>
                <input
                  type="text"
                  value={settings.smtp_from || ''}
                  onChange={(e) => setSettings({ ...settings, smtp_from: e.target.value })}
                  placeholder="AttenDesk Events <noreply@yourdomain.com>"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
              style={{ backgroundColor: brandColor }}
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </div>
      </form>

      {/* Send Test Email */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="font-bold text-slate-900 text-sm mb-1">Verify Email Delivery</h2>
        <p className="text-xs text-slate-500 mb-4">Send a test email to confirm your configuration is working.</p>
        <form onSubmit={handleTestEmail} className="flex gap-2 max-w-md">
          <input
            type="email"
            required
            value={testEmail}
            onChange={(e) => setTestEmail(e.target.value)}
            placeholder="test@example.com"
            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={sendingTest}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            {sendingTest ? 'Sending...' : 'Send Test'}
          </button>
        </form>
      </div>

      {/* Email Outbox / Delivery Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900 text-sm">Email Outbox &amp; Delivery Logs</h2>
            <p className="text-xs text-slate-500">Preview every automated confirmation email and embedded QR code sent by the system.</p>
          </div>
          <span className="text-xs text-slate-500">{logs.length} emails</span>
        </div>

        <div className="divide-y divide-slate-200">
          {logs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No emails sent yet. Submit a test registration to see the automated QR ticket email here.
            </div>
          ) : (
            logs.map((log) => (
              <div key={log.id} className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-slate-900 truncate">{log.subject}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    To: <strong>{log.recipient_email}</strong> &middot; {log.created_at}
                  </div>
                  {log.error_message && <div className="text-xs text-red-600 mt-1">{log.error_message}</div>}
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      log.status === 'sent'
                        ? 'bg-emerald-50 text-emerald-700'
                        : log.status === 'delivered_sandbox'
                        ? 'bg-blue-50 text-blue-700'
                        : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {log.status === 'delivered_sandbox' ? 'Sandbox Delivered' : log.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewLog(log)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Email HTML Preview Modal */}
      {previewLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-2xl h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div className="min-w-0">
                <div className="font-bold text-sm text-slate-900 truncate">{previewLog.subject}</div>
                <div className="text-xs text-slate-500">To: {previewLog.recipient_email}</div>
              </div>
              <button onClick={() => setPreviewLog(null)} className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <iframe
              title="Email Preview"
              srcDoc={previewLog.html_body}
              className="flex-1 w-full bg-slate-100 border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
