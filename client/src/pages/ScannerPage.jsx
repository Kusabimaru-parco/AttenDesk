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

export default function ScannerPage() {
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
        { fps: 10, qrbox: { width: 220, height: 220 } },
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

  const pct = stats.total > 0 ? Math.round((stats.checked_in / stats.total) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-8">
      {/* Dark Obsidian Scanner Console Header */}
      <div className="bg-[#0B0F14] text-white rounded-3xl border border-white/10 p-5 sm:p-6 shadow-md mb-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-tech-grid opacity-45 pointer-events-none" />
        <div className="relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Gate Terminal
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-1">On-Site Check-In Scanner</h1>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedEventId}
                onChange={(e) => setSelectedEventId(e.target.value)}
                className="flex-1 md:flex-none px-4 py-2.5 rounded-full border border-white/15 bg-white/10 text-sm font-medium text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
              >
                <option value="" className="text-slate-900">All Seminars</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id} className="text-slate-900">
                    {ev.title}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => loadRecent(selectedEventId)}
                className="p-2.5 rounded-full bg-white/10 border border-white/15 text-slate-200 hover:bg-white/20 cursor-pointer shrink-0"
                title="Refresh Stats"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Live Attendance Progress Bar */}
          <div className="bg-white/[0.06] rounded-2xl border border-white/10 p-4">
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
              <div className="flex items-center gap-2 font-semibold text-slate-200">
                <Users className="w-4 h-4 text-emerald-400" />
                Live Check-In Progress
              </div>
              <div className="font-mono font-bold text-white">
                {stats.checked_in} / {stats.total}{' '}
                <span className="text-emerald-400">({pct}%)</span>
              </div>
            </div>
            <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        {/* Left: Scanner Controls */}
        <div className="lg:col-span-7 space-y-5">
          {/* High-Contrast Scan Result Banner */}
          {scanResult && (
            <div
              className={`rounded-3xl p-5 sm:p-6 border-2 shadow-md transition ${
                scanResult.status === 'checked_in'
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                  : scanResult.status === 'already_checked_in'
                  ? 'bg-amber-50 border-amber-400 text-amber-950'
                  : 'bg-red-50 border-red-400 text-red-950'
              }`}
            >
              <div className="flex items-start gap-3.5">
                {scanResult.status === 'checked_in' ? (
                  <CheckCircle2 className="w-9 h-9 text-emerald-600 shrink-0" />
                ) : scanResult.status === 'already_checked_in' ? (
                  <AlertTriangle className="w-9 h-9 text-amber-600 shrink-0" />
                ) : (
                  <XCircle className="w-9 h-9 text-red-600 shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] font-mono font-bold uppercase tracking-wider opacity-80">
                    {scanResult.status === 'checked_in'
                      ? 'Access Granted — Checked In'
                      : scanResult.status === 'already_checked_in'
                      ? 'Duplicate Scan — Already Checked In'
                      : 'Check-In Denied'}
                  </div>
                  <div className="text-base sm:text-lg font-extrabold mt-0.5">{scanResult.message}</div>
                  {scanResult.attendee && (
                    <div className="mt-3 pt-3 border-t border-black/10 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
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
                      <div className="truncate">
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
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900 mb-1">
              <Keyboard className="w-4 h-4 text-emerald-600" />
              USB / Bluetooth Scanner or Manual Entry
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Keep this field focused for handheld barcode scanners, or type a ticket code manually.
            </p>
            <form onSubmit={handleManualSubmit} className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={inputRef}
                type="text"
                autoFocus
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="Scan QR or enter AD-2026-XXXX-XXXX..."
                className="flex-1 px-4 py-3 rounded-xl border border-slate-300 font-mono text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="submit"
                disabled={processing}
                className="px-6 py-3 rounded-full text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 active:scale-[0.98] shadow-sm cursor-pointer shrink-0"
              >
                Check In
              </button>
            </form>
          </div>

          {/* Camera QR Scanner */}
          <div className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Camera className="w-4 h-4 text-emerald-600" />
                  Camera QR Scanner
                </div>
                <p className="text-xs text-slate-500 mt-0.5">Use your smartphone, tablet, or laptop camera.</p>
              </div>
              {cameraActive ? (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-red-50 text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <CameraOff className="w-4 h-4" />
                  Stop Camera
                </button>
              ) : (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold text-white bg-slate-950 hover:bg-slate-800 cursor-pointer"
                >
                  <Camera className="w-4 h-4 text-emerald-400" />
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
              className={`w-full rounded-2xl overflow-hidden bg-[#0B0F14] ${cameraActive ? 'min-h-[260px]' : 'h-0'}`}
            />
            {!cameraActive && (
              <div className="h-40 rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-xs text-center px-4">
                <Camera className="w-8 h-8 mb-2 opacity-50" />
                Tap &ldquo;Start Camera&rdquo; to scan attendee QR tickets live
              </div>
            )}
          </div>
        </div>

        {/* Right: Recent Check-ins Feed */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-sm">Recent Check-Ins</h2>
            <span className="text-xs font-mono text-slate-500">Latest {recent.length}</span>
          </div>
          <div className="divide-y divide-slate-100 max-h-[520px] overflow-y-auto">
            {recent.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No check-ins recorded yet. Scan a QR code to see live entries here.
              </div>
            ) : (
              recent.map((item) => (
                <div key={item.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-slate-900 truncate">{item.full_name}</div>
                    <div className="text-xs text-slate-500 truncate">
                      {item.organization || item.ticket_type} &middot; <span className="font-mono">{item.ticket_code}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      In
                    </span>
                    <div className="text-[11px] text-slate-400 mt-0.5 font-mono">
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
