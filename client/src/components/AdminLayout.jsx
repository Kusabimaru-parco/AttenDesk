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
    { to: '/admin', shortLabel: 'Events', label: 'Dashboard & Seminars', icon: LayoutDashboard, match: (p) => p === '/admin' || p.startsWith('/admin/events') },
    { to: '/scanner', shortLabel: 'Scanner', label: 'Check-In Scanner', icon: ScanLine, match: (p) => p.startsWith('/scanner') },
    { to: '/settings', shortLabel: 'Settings', label: 'Branding & Email', icon: Settings, match: (p) => p.startsWith('/settings') },
    { to: '/help', shortLabel: 'Guide', label: 'Quick-Start Guide', icon: HelpCircle, match: (p) => p.startsWith('/help') },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B0F14] text-slate-200 border-r border-white/10">
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
        {brand?.brand_logo ? (
          <img src={brand.brand_logo} alt={brand.brand_name} className="w-9 h-9 rounded-xl object-contain bg-white/10 border border-white/15 p-0.5" />
        ) : (
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm ring-1 ring-white/20 shrink-0" style={{ backgroundColor: brandColor }}>
            <QrCode className="w-5 h-5" />
          </div>
        )}
        <div className="min-w-0">
          <div className="font-bold text-white truncate leading-tight flex items-center gap-2">
            <span className="truncate">{brand?.brand_name || 'AttenDesk'}</span>
          </div>
          <div className="text-[11px] font-mono text-emerald-400/90 truncate">ORGANIZER STUDIO</div>
        </div>
      </div>

      {/* Main Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <div className="px-3 pb-1.5 pt-1 text-[10px] font-mono uppercase tracking-widest text-slate-500">
          Operations
        </div>
        {navItems.map((item) => {
          const active = item.match(location.pathname);
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                active
                  ? 'bg-emerald-400 text-slate-950 font-semibold shadow-sm'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
          <div className="px-3 pb-1.5 text-[10px] font-mono uppercase tracking-widest text-slate-500">
            Field Tools
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              openPhoneModal();
            }}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/8 hover:text-white transition cursor-pointer"
          >
            <Smartphone className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>Connect Staff Phones</span>
          </button>
          <Link
            to="/setup"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/8 hover:text-white transition"
          >
            <Wand2 className="w-4 h-4 shrink-0 text-indigo-400" />
            <span>Setup Wizard</span>
          </Link>
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/8 hover:text-white transition"
          >
            <ExternalLink className="w-4 h-4 shrink-0 text-slate-400" />
            <span>Public Portal</span>
          </Link>
        </div>
      </nav>

      {/* User Footer */}
      <div className="p-3 border-t border-white/10 bg-white/[0.03]">
        <div className="px-3 py-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-bold text-white truncate">{user?.name || 'Organizer'}</div>
            <div className="text-[11px] text-slate-400 truncate">{user?.email}</div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-lg text-slate-400 hover:text-red-300 hover:bg-red-500/15 transition cursor-pointer"
            title="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FA] overflow-x-hidden">
      {/* Desktop Obsidian Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-3.5 right-3.5 p-2 rounded-xl bg-white/10 text-slate-200 hover:bg-white/20 cursor-pointer"
              aria-label="Close menu"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Sticky Top Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-[#0B0F14]/95 backdrop-blur-md text-white border-b border-white/10 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-2 rounded-xl text-slate-200 hover:bg-white/10 cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
            <span className="font-bold text-white text-sm truncate">{brand?.brand_name || 'AttenDesk'}</span>
          </div>
          <button
            type="button"
            onClick={openPhoneModal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-emerald-400/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold cursor-pointer"
            title="Connect Staff Phones"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Staff QR</span>
          </button>
        </header>

        {/* Content with bottom clearance for mobile tab bar */}
        <main className="flex-1 pb-24 lg:pb-8">{children}</main>

        {/* Mobile Native-Style Fixed Bottom Navigation Bar */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#0B0F14]/95 backdrop-blur-xl border-t border-white/10 px-2 pt-1.5 pb-safe">
          <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
            {navItems.map((item) => {
              const active = item.match(location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl transition ${
                    active ? 'text-emerald-400 bg-white/8' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <item.icon className="w-5 h-5 mb-0.5" />
                  <span className="text-[11px] font-medium leading-none">{item.shortLabel}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      {/* Connect Staff Phones (LAN Wi-Fi QR) Modal */}
      {phoneModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[#0B0F14] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                Connect Staff Phones &amp; Tablets
              </div>
              <button onClick={() => setPhoneModalOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 text-center pb-8 sm:pb-6">
              <p className="text-sm text-slate-600 mb-4">
                Have your check-in staff connect to the same Wi-Fi and scan this QR code to open the Check-In Scanner on their phones.
              </p>
              {networkInfo ? (
                <>
                  <img
                    src={networkInfo.scannerQr}
                    alt="Staff Scanner QR"
                    className="w-52 h-52 mx-auto rounded-2xl border border-slate-200 p-2.5 bg-white shadow-xs"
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
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 shrink-0 cursor-pointer"
                    >
                      {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedUrl ? 'Copied' : 'Copy'}
                    </button>
                  </div>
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
