import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ScanLine,
  Settings,
  HelpCircle,
  ExternalLink,
  LogOut,
  Menu,
  X,
  QrCode,
  Smartphone,
  Copy,
  Check,
  Wand2,
} from 'lucide-react';
import { apiFetch, clearAuth } from '../api';

export default function AdminLayout({ brand, user, onLogout, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [networkInfo, setNetworkInfo] = useState(null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const brandColor = brand?.brand_color || '#4f46e5';

  const handleLogout = () => {
    clearAuth();
    if (onLogout) onLogout();
    navigate('/');
  };

  const openPhoneModal = async () => {
    setPhoneModalOpen(true);
    try {
      const data = await apiFetch('/api/setup/network');
      setNetworkInfo(data);
    } catch {
      // ignore
    }
  };

  const navItems = [
    { to: '/admin', label: 'Dashboard & Seminars', icon: LayoutDashboard, match: (p) => p === '/admin' || p.startsWith('/admin/events') },
    { to: '/scanner', label: 'Check-In Scanner', icon: ScanLine, match: (p) => p.startsWith('/scanner') },
    { to: '/settings', label: 'Branding & Email', icon: Settings, match: (p) => p.startsWith('/settings') },
    { to: '/help', label: 'Quick-Start Guide', icon: HelpCircle, match: (p) => p.startsWith('/help') },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
        {brand?.brand_logo ? (
          <img src={brand.brand_logo} alt={brand.brand_name} className="w-9 h-9 rounded-xl object-contain bg-slate-50 border border-slate-200 p-0.5" />
        ) : (
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0" style={{ backgroundColor: brandColor }}>
            <QrCode className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <div className="font-bold text-slate-900 truncate leading-tight">{brand?.brand_name || 'AttenDesk'}</div>
          <div className="text-[11px] text-slate-500 truncate">Organizer Studio</div>
        </div>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = item.match(location.pathname);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? 'text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
              style={active ? { backgroundColor: brandColor } : undefined}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-slate-200 space-y-1">
          <div className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick Tools
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openPhoneModal();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition cursor-pointer"
          >
            <Smartphone className="w-4 h-4 shrink-0 text-indigo-500" />
            <span>Connect Staff Phones</span>
          </button>
          <Link
            to="/setup"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            <Wand2 className="w-4 h-4 shrink-0 text-violet-500" />
            <span>Setup Wizard</span>
          </Link>
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-slate-400" />
            <span>Public Portal</span>
          </Link>
        </div>
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/70">
        <div className="px-3 py-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-900 truncate">{user?.name || 'Organizer'}</div>
            <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-100 text-slate-600 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-slate-900 text-sm">{brand?.brand_name || 'AttenDesk'}</span>
          <button
            type="button"
            onClick={openPhoneModal}
            className="p-2 -mr-2 rounded-lg text-indigo-600 hover:bg-indigo-50 cursor-pointer"
            title="Connect Staff Phones"
          >
            <Smartphone className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1">{children}</main>
      </div>

      {/* Connect Staff Phones (LAN Wi-Fi QR) Modal */}
      {phoneModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Smartphone className="w-5 h-5 text-indigo-600" />
                Connect Staff Phones &amp; Tablets
              </div>
              <button onClick={() => setPhoneModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 text-center">
              <p className="text-sm text-slate-600 mb-4">
                Have your check-in staff connect to the same Wi-Fi and scan this QR code with their phone camera to open the Check-In Scanner instantly.
              </p>
              {networkInfo ? (
                <>
                  <img
                    src={networkInfo.scannerQr}
                    alt="Staff Scanner QR"
                    className="w-52 h-52 mx-auto rounded-xl border border-slate-200 p-2 bg-white shadow-xs"
                  />
                  <div className="mt-4 p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2 text-left">
                    <code className="text-xs font-mono text-slate-800 truncate">{networkInfo.scannerUrl}</code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(networkInfo.scannerUrl);
                        setCopiedUrl(true);
                        setTimeout(() => setCopiedUrl(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0 cursor-pointer"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedUrl ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-3">
                    Tip: For mobile camera scanning on non-localhost Wi-Fi, deploy with HTTPS or use Chrome/Safari USB/manual mode.
                  </p>
                </>
              ) : (
                <div className="py-10 text-sm text-slate-500">Detecting local network address...</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
