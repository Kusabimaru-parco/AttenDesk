import React, { useEffect, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { apiFetch, getStoredUser, getToken, clearAuth } from './api';
import Navbar from './components/Navbar';
import AdminLayout from './components/AdminLayout';
import HomePage from './pages/HomePage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import SetupWizardPage from './pages/SetupWizardPage';
import AdminDashboard from './pages/AdminDashboard';
import EventDetailPage from './pages/EventDetailPage';
import ScannerPage from './pages/ScannerPage';
import SettingsPage from './pages/SettingsPage';
import HelpPage from './pages/HelpPage';

function ProtectedAdmin({ user, brand, onLogout, children }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return (
    <AdminLayout brand={brand} user={user} onLogout={onLogout}>
      {children}
    </AdminLayout>
  );
}

function PublicLayout({ brand, user, onLogout, children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar brand={brand} user={user} onLogout={onLogout} />
      <main className="flex-1">{children}</main>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => getStoredUser());
  const [brand, setBrand] = useState({
    brand_name: 'AttenDesk',
    brand_tagline: 'Seminar Registration & Smart QR Check-In',
    brand_color: '#4f46e5',
    brand_logo: '',
    support_email: 'support@attendesk.app',
    setup_completed: true,
  });

  const loadBrand = () => {
    apiFetch('/api/settings/public')
      .then((data) => {
        setBrand(data);
        if (data.brand_name) {
          document.title = `${data.brand_name} — ${data.brand_tagline || 'Seminar Registration'}`;
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadBrand();
    if (getToken()) {
      apiFetch('/api/auth/me')
        .then((res) => setUser(res.user))
        .catch(() => {
          clearAuth();
          setUser(null);
        });
    }
  }, []);

  const handleLogout = () => setUser(null);

  return (
    <Routes>
      {/* Guided First-Run Setup Wizard */}
      <Route
        path="/setup"
        element={
          <SetupWizardPage
            onComplete={(u) => {
              setUser(u);
              loadBrand();
            }}
          />
        }
      />

      {/* Public Attendee Pages */}
      <Route
        path="/"
        element={
          <PublicLayout brand={brand} user={user} onLogout={handleLogout}>
            <HomePage brand={brand} user={user} />
          </PublicLayout>
        }
      />
      <Route
        path="/register/:slug"
        element={
          <PublicLayout brand={brand} user={user} onLogout={handleLogout}>
            <RegisterPage brand={brand} />
          </PublicLayout>
        }
      />
      <Route
        path="/login"
        element={
          <PublicLayout brand={brand} user={user} onLogout={handleLogout}>
            <LoginPage brand={brand} onLogin={(u) => setUser(u)} />
          </PublicLayout>
        }
      />

      {/* Full Sidebar Organizer GUI */}
      <Route
        path="/admin"
        element={
          <ProtectedAdmin user={user} brand={brand} onLogout={handleLogout}>
            <AdminDashboard brand={brand} />
          </ProtectedAdmin>
        }
      />
      <Route
        path="/admin/events/:id"
        element={
          <ProtectedAdmin user={user} brand={brand} onLogout={handleLogout}>
            <EventDetailPage brand={brand} />
          </ProtectedAdmin>
        }
      />
      <Route
        path="/scanner"
        element={
          <ProtectedAdmin user={user} brand={brand} onLogout={handleLogout}>
            <ScannerPage brand={brand} />
          </ProtectedAdmin>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedAdmin user={user} brand={brand} onLogout={handleLogout}>
            <SettingsPage brand={brand} onBrandUpdated={loadBrand} />
          </ProtectedAdmin>
        }
      />
      <Route
        path="/help"
        element={
          <ProtectedAdmin user={user} brand={brand} onLogout={handleLogout}>
            <HelpPage brand={brand} />
          </ProtectedAdmin>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
