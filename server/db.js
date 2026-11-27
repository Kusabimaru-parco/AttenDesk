const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', 'data');
const QR_DIR = path.join(DATA_DIR, 'qrcodes');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(QR_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const dbPath = path.join(DATA_DIR, 'seminar.db');
const db = new DatabaseSync(dbPath);

db.exec('PRAGMA foreign_keys = ON;');
db.exec('PRAGMA journal_mode = WAL;');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'admin',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    event_date TEXT NOT NULL,
    event_time TEXT NOT NULL DEFAULT '09:00 AM - 05:00 PM',
    venue TEXT NOT NULL,
    capacity INTEGER NOT NULL DEFAULT 200,
    brand_color TEXT NOT NULL DEFAULT '#4f46e5',
    organizer_name TEXT NOT NULL DEFAULT 'AttenDesk Events',
    banner_url TEXT NOT NULL DEFAULT '',
    require_organization INTEGER NOT NULL DEFAULT 1,
    require_phone INTEGER NOT NULL DEFAULT 1,
    ticket_types TEXT NOT NULL DEFAULT 'General Admission,VIP Pass,Speaker / Panelist,Student / Academic',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS attendees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    ticket_code TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL,
    organization TEXT NOT NULL DEFAULT '',
    contact_number TEXT NOT NULL DEFAULT '',
    ticket_type TEXT NOT NULL DEFAULT 'General Admission',
    qr_filename TEXT NOT NULL,
    checked_in INTEGER NOT NULL DEFAULT 0,
    checked_in_at TEXT,
    checked_in_by TEXT,
    email_status TEXT NOT NULL DEFAULT 'pending',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_attendees_event_id ON attendees(event_id);
  CREATE INDEX IF NOT EXISTS idx_attendees_ticket_code ON attendees(ticket_code);
  CREATE INDEX IF NOT EXISTS idx_attendees_email ON attendees(email);

  CREATE TABLE IF NOT EXISTS email_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    attendee_id INTEGER,
    event_id INTEGER,
    recipient_email TEXT NOT NULL,
    subject TEXT NOT NULL,
    html_body TEXT NOT NULL,
    status TEXT NOT NULL,
    error_message TEXT,
    mode TEXT NOT NULL DEFAULT 'local',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (attendee_id) REFERENCES attendees(id) ON DELETE SET NULL,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
  );
`);

// Safe migrations for existing databases
const eventCols = db.prepare('PRAGMA table_info(events)').all().map((c) => c.name);
if (!eventCols.includes('banner_url')) {
  db.exec("ALTER TABLE events ADD COLUMN banner_url TEXT NOT NULL DEFAULT ''");
}
if (!eventCols.includes('require_organization')) {
  db.exec('ALTER TABLE events ADD COLUMN require_organization INTEGER NOT NULL DEFAULT 1');
}
if (!eventCols.includes('require_phone')) {
  db.exec('ALTER TABLE events ADD COLUMN require_phone INTEGER NOT NULL DEFAULT 1');
}
if (!eventCols.includes('ticket_types')) {
  db.exec("ALTER TABLE events ADD COLUMN ticket_types TEXT NOT NULL DEFAULT 'General Admission,VIP Pass,Speaker / Panelist,Student / Academic'");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  const [salt, key] = storedHash.split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

// Seed default settings
const defaultSettings = {
  brand_name: 'AttenDesk',
  brand_tagline: 'Seminar Registration & Smart QR Check-In',
  brand_color: '#4f46e5',
  brand_logo: '',
  support_email: 'support@attendesk.app',
  setup_completed: 'false',
  email_mode: process.env.SMTP_HOST ? 'smtp' : 'local',
  smtp_host: process.env.SMTP_HOST || '',
  smtp_port: process.env.SMTP_PORT || '587',
  smtp_secure: process.env.SMTP_SECURE || 'false',
  smtp_user: process.env.SMTP_USER || '',
  smtp_pass: process.env.SMTP_PASS || '',
  smtp_from: process.env.SMTP_FROM || 'AttenDesk Events <noreply@attendesk.app>',
};

const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(defaultSettings)) {
  insertSetting.run(k, String(v));
}

// Seed default admin user if none exist
const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
if (userCount === 0) {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@attendesk.app';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
  db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
    'Event Organizer',
    adminEmail,
    hashPassword(adminPassword),
    'admin'
  );
}

// Seed a sample seminar event if none exist
const eventCount = db.prepare('SELECT COUNT(*) AS count FROM events').get().count;
if (eventCount === 0) {
  db.prepare(`
    INSERT INTO events (slug, title, description, event_date, event_time, venue, capacity, brand_color, organizer_name, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `).run(
    'ai-business-summit-2026',
    'AI & Digital Leadership Seminar 2026',
    'Join industry leaders, founders, and innovators for a full-day executive seminar covering practical AI workflows, automation strategies, and live networking. Your digital QR pass will be emailed immediately upon registration.',
    '2026-12-15',
    '09:00 AM - 05:00 PM',
    'Grand Horizon Convention Center, Hall A',
    250,
    '#4f46e5',
    'AttenDesk Events'
  );
}

function getAllSettings() {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const map = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(
    key,
    String(value ?? '')
  );
}

function saveBase64Image(dataUrl, prefix = 'img') {
  const match = String(dataUrl || '').match(/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,(.+)$/i);
  if (!match) {
    throw new Error('Invalid image format. Please upload a PNG, JPG, WebP, or SVG image.');
  }
  const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase() === 'svg+xml' ? 'svg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    throw new Error('Image is too large. Maximum size is 4 MB.');
  }
  const filename = `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
  return `/uploads/${filename}`;
}

module.exports = {
  db,
  DATA_DIR,
  QR_DIR,
  UPLOADS_DIR,
  hashPassword,
  verifyPassword,
  getAllSettings,
  setSetting,
  saveBase64Image,
};
