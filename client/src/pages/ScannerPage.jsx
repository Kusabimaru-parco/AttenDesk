import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  Keyboard,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Users,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '../api';

function playBeep(type = 'success') {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = type === 'success' ? 880 : type === 'warn' ? 520 : 240;
    gain.gain.value = 0.1;
    osc.start();
    osc.stop(ctx.currentTime + (type === 'success' ? 0.14 : 0.25));
  } catch {
    // ignore audio block
  }
}

export default function ScannerPage({ brand }) {
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(searchParams.get('event') || '');
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [recent, setRecent] = useState([]);
  const [stats, setStats] = useState({ total: 0, checked_in: 0 });
  const [processing, setProcessing] = useState(false);

  const scannerRef = useRef(null);
  const lastScannedRef = useRef({ code: '', time: 0 });
  const inputRef = useRef(null);

  const loadRecent = (eventId = selectedEventId) => {
    const q = eventId ? `?event_id=${eventId}` : '';
    apiFetch(`/api/checkin/recent${q}`)
      .then((res) => {
        setRecent(res.recent || []);
        setStats(res.stats || { total: 0, checked_in: 0 });
      })
      .catch(() => {});
  };

  useEffect(() => {
    apiFetch('/api/events')
      .then((res) => setEvents(res.events || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadRecent(selectedEventId);
  }, [selectedEventId]);

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const submitCode = async (code) => {
    const trimmed = String(code || '').trim();
    if (!trimmed) return;

    // Prevent rapid duplicate triggers from camera frame loop
    const now = Date.now();
    if (lastScannedRef.current.code === trimmed && now - lastScannedRef.current.time < 2500) {
      return;
    }
    lastScannedRef.current = { code: trimmed, time: now };

    setProcessing(true);
    try {
      const data = await apiFetch('/api/checkin/scan', {
        method: 'POST',
        body: JSON.stringify({
          ticket_code: trimmed,
          event_id: selectedEventId ? Number(selectedEventId) : undefined,
        }),
      });
      setScanResult(data);
      playBeep(data.status === 'checked_in' ? 'success' : 'warn');
      loadRecent(selectedEventId);
    } catch (err) {
      setScanResult({
        status: err.data?.status || 'invalid',
        message: err.data?.message || err.message,
        attendee: err.data?.attendee,
      });
      playBeep('error');
    } finally {
      setProcessing(false);
      setManualCode('');
      if (inputRef.current) inputRef.current.focus();
    }
  };

  const startCamera = async () => {
    setCameraError('');
    try {
      const html5QrCode = new Html5Qrcode('qr-reader');
      scannerRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (decodedText) => {
          submitCode(decodedText);
        },
        () => {}
      );
      setCameraActive(true);
    } catch (err) {
      setCameraError(err?.message || 'Unable to access camera. Check browser permissions or use USB/manual entry.');
      setCameraActive(false);
    }
  };

  const stopCamera = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch {
        // ignore
      }
      scannerRef.current = null;
    }
    setCameraActive(false);
  };

  const handleManualSubmit = (e) => {
    e.preventDefault();
    submitCode(manualCode);
  };

  const brandColor = brand?.brand_color || '#4f46e5';
  const pct = stats.total > 0 ? Math.round((stats.checked_in / stats.total) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      {/* Header & Event Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">On-Site Check-In Scanner</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Scan attendee QR tickets using your device camera or a USB/Bluetooth barcode scanner.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Seminars</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadRecent(selectedEventId)}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
            title="Refresh Stats"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Live Attendance Progress Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-6">
        <div className="flex items-center justify-between text-sm mb-2">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Users className="w-4 h-4 text-indigo-600" />
            Live Check-In Progress
          </div>
          <div className="font-bold text-slate-900">
            {stats.checked_in} / {stats.total} <span className="text-slate-500 font-normal">({pct}%)</span>
          </div>
        </div>
        <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: brandColor }} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Scanner Controls */}
        <div className="lg:col-span-7 space-y-6">
          {/* Scan Result Banner */}
          {scanResult && (
            <div
              className={`rounded-2xl p-6 border-2 shadow-sm transition ${
                scanResult.status === 'checked_in'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : scanResult.status === 'already_checked_in'
                  ? 'bg-amber-50 border-amber-400 text-amber-950'
                  : 'bg-red-50 border-red-400 text-red-950'
              }`}
            >
              <div className="flex items-start gap-4">
                {scanResult.status === 'checked_in' ? (
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
                ) : scanResult.status === 'already_checked_in' ? (
                  <AlertTriangle className="w-10 h-10 text-amber-600 shrink-0" />
                ) : (
                  <XCircle className="w-10 h-10 text-red-600 shrink-0" />
                )}
                <div className="flex-1">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-80">
                    {scanResult.status === 'checked_in'
                      ? 'Access Granted — Checked In'
                      : scanResult.status === 'already_checked_in'
                      ? 'Duplicate Scan — Already Checked In'
                      : 'Check-In Denied'}
                  </div>
                  <div className="text-lg font-bold mt-0.5">{scanResult.message}</div>
                  {scanResult.attendee && (
                    <div className="mt-3 pt-3 border-t border-black/10 grid grid-cols-2 gap-2 text-xs">
                      <div>
                        <span className="opacity-70">Organization:</span>{' '}
                        <strong>{scanResult.attendee.organization || '—'}</strong>
                      </div>
                      <div>
                        <span className="opacity-70">Pass Type:</span>{' '}
                        <strong>{scanResult.attendee.ticket_type}</strong>
                      </div>
                      <div>
                        <span className="opacity-70">Ticket:</span>{' '}
                        <strong className="font-mono">{scanResult.attendee.ticket_code}</strong>
                      </div>
                      <div>
                        <span className="opacity-70">Event:</span>{' '}
                        <strong>{scanResult.attendee.event_title}</strong>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* USB / Keyboard Scanner Input */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
              <Keyboard className="w-4 h-4 text-indigo-600" />
              USB / Bluetooth Barcode Scanner or Manual Entry
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Keep this field focused when using a handheld USB/Bluetooth scanner, or type a ticket code manually.
            </p>
            <form onSubmit={handleManualSubmit} className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                autoFocus
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Scan QR or enter AD-2026-XXXX-XXXX..."
                className="flex-1 px-4 py-3 rounded-xl border border-slate-300 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={processing}
                className="px-5 py-3 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: brandColor }}
              >
                Check In
              </button>
            </form>
          </div>

          {/* Camera QR Scanner */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Camera className="w-4 h-4 text-indigo-600" />
                  Camera QR Scanner
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Use your smartphone, tablet, or laptop camera.</p>
              </div>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  Stop Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: brandColor }}
                >
                  <Camera className="w-4 h-4" />
                  Start Camera
                </button>
              )}
            </div>

            {cameraError && (
              <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                {cameraError}
              </div>
            )}

            <div
              id="qr-reader"
              className={`w-full rounded-xl overflow-hidden bg-slate-900 ${cameraActive ? 'min-h-[280px]' : 'h-0'}`}
            />
            {!cameraActive && (
              <div className="h-44 rounded-xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-xs">
                <Camera className="w-8 h-8 mb-2 opacity-50" />
                Click &ldquo;Start Camera&rdquo; to begin scanning QR tickets
              </div>
            )}
          </div>
        </div>

        {/* Right: Recent Check-ins Feed */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Recent Check-Ins</h2>
            <span className="text-xs text-slate-500">Latest {recent.length}</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
            {recent.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No check-ins recorded yet. Scan a QR code to see live entries here.
              </div>
            ) : (
              recent.map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-slate-900 truncate">{item.full_name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {item.organization || item.ticket_type} &middot; <span className="font-mono">{item.ticket_code}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                      <CheckCircle2 className="w-3 h-3" />
                      In
                    </span>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {item.checked_in_at ? new Date(item.checked_in_at).toLocaleTimeString() : ''}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
