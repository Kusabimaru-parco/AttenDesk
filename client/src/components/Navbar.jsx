import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { QrCode, LayoutDashboard, ScanLine, Settings, LogOut, LogIn, Calendar, Menu, X } from 'lucide-react';
import { clearAuth } from '../api';

export default function Navbar({ brand, user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    clearAuth();
    if (onLogout) onLogout();
    setMenuOpen(false);
    navigate('/');
  };

  const brandColor = brand?.brand_color || '#4f46e5';

  const navLinkClass = (path) => {
    const active = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
    return `inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-sm font-medium transition ${
      active
        ? 'bg-white/12 text-white border border-white/15'
        : 'text-slate-300 hover:text-white hover:bg-white/8'
    }`;
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0F14]/90 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 min-w-0">
          {brand?.brand_logo ? (
            <img
              src={brand.brand_logo}
              alt={brand.brand_name || 'Logo'}
              className="w-9 h-9 rounded-xl object-contain bg-white/10 border border-white/15 p-0.5 shrink-0"
            />
          ) : (
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm ring-1 ring-white/20 shrink-0"
              style={{ backgroundColor: brandColor }}
            >
              <QrCode className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <div className="font-bold text-white leading-tight truncate flex items-center gap-2">
              <span>{brand?.brand_name || 'AttenDesk'}</span>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-400/15 text-emerald-300 border border-emerald-400/25">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                LIVE
              </span>
            </div>
            <div className="text-[11px] text-slate-400 hidden sm:block truncate">
              {brand?.brand_tagline || 'Seminar Registration & Smart QR Check-In'}
            </div>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5">
          <Link to="/" className={navLinkClass('/')}>
            <Calendar className="w-4 h-4" />
            <span>Seminars</span>
          </Link>

          {user ? (
            <>
              <Link to="/admin" className={navLinkClass('/admin')}>
                <LayoutDashboard className="w-4 h-4" />
                <span>Dashboard</span>
              </Link>
              <Link to="/scanner" className={navLinkClass('/scanner')}>
                <ScanLine className="w-4 h-4" />
                <span>Scanner</span>
              </Link>
              <Link to="/settings" className={navLinkClass('/settings')}>
                <Settings className="w-4 h-4" />
                <span>Settings</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-medium text-slate-300 hover:text-red-300 hover:bg-red-500/10 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="ml-2 inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-sm transition"
            >
              <LogIn className="w-4 h-4" />
              <span>Organizer Portal</span>
            </Link>
          )}
        </nav>

        {/* Mobile Actions */}
        <div className="flex md:hidden items-center gap-2">
          {!user && (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold text-slate-950 bg-emerald-400 active:scale-95 transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Login</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="p-2 rounded-xl text-slate-200 bg-white/8 border border-white/10 hover:bg-white/15 cursor-pointer"
            aria-label="Toggle Menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {menuOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#0F141B] px-4 py-3 space-y-1.5">
          <Link
            to="/"
            onClick={() => setMenuOpen(false)}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/8"
          >
            <Calendar className="w-4 h-4 text-emerald-400" />
            Upcoming Seminars
          </Link>
          {user ? (
            <>
              <Link
                to="/admin"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/8"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-400" />
                Organizer Dashboard
              </Link>
              <Link
                to="/scanner"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/8"
              >
                <ScanLine className="w-4 h-4 text-emerald-400" />
                Check-In Scanner
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-200 hover:bg-white/8"
              >
                <Settings className="w-4 h-4 text-emerald-400" />
                Branding &amp; Email Settings
              </Link>
              <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/10 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold text-emerald-300 bg-emerald-400/10 border border-emerald-400/20"
            >
              <LogIn className="w-4 h-4" />
              Organizer Portal Login
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
