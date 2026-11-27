import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { QrCode, LayoutDashboard, ScanLine, Settings, LogOut, LogIn, Calendar } from 'lucide-react';
import { clearAuth } from '../api';

export default function Navbar({ brand, user, onLogout }) {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    clearAuth();
    if (onLogout) onLogout();
    navigate('/');
  };

  const navLinkClass = (path) => {
    const active = location.pathname === path || (path !== '/' && location.pathname.startsWith(path));
    return `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition ${
      active
        ? 'bg-indigo-50 text-indigo-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group">
          {brand?.brand_logo ? (
            <img
              src={brand.brand_logo}
              alt={brand.brand_name || 'Logo'}
              className="w-9 h-9 rounded-xl object-contain bg-slate-50 border border-slate-200 p-0.5"
            />
          ) : (
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm"
              style={{ backgroundColor: brand?.brand_color || '#4f46e5' }}
            >
              <QrCode className="w-5 h-5" />
            </div>
          )}
          <div>
            <div className="font-bold text-slate-900 leading-tight">{brand?.brand_name || 'AttenDesk'}</div>
            <div className="text-[11px] text-slate-500 hidden sm:block">
              {brand?.brand_tagline || 'Seminar Registration & QR Check-In'}
            </div>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-2">
          <Link to="/" className={navLinkClass('/')}>
            <Calendar className="w-4 h-4" />
            <span className="hidden sm:inline">Seminars</span>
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
                <span className="hidden md:inline">Settings</span>
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
              style={{ backgroundColor: brand?.brand_color || '#4f46e5' }}
            >
              <LogIn className="w-4 h-4" />
              <span>Organizer Login</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
