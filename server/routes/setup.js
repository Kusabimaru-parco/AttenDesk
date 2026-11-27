const os = require('node:os');
const express = require('express');
const QRCode = require('qrcode');
const { db, getAllSettings, setSetting, hashPassword, saveBase64Image } = require('../db');
const { signToken, requireAuth } = require('../auth');

const router = express.Router();

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

// Check whether first-run setup wizard has been completed
router.get('/status', (req, res) => {
  const s = getAllSettings();
  res.json({
    setup_completed: s.setup_completed === 'true',
    brand_name: s.brand_name || 'AttenDesk',
    brand_color: s.brand_color || '#4f46e5',
    brand_logo: s.brand_logo || '',
  });
});

// Complete guided first-run setup wizard (no technical setup required)
router.post('/complete', (req, res) => {
  try {
    const {
      brand_name,
      brand_tagline,
      brand_color,
      brand_logo_data,
      support_email,
      admin_name,
      admin_email,
      admin_password,
      email_mode,
      smtp_host,
      smtp_port,
      smtp_secure,
      smtp_user,
      smtp_pass,
      smtp_from,
    } = req.body || {};

    if (!admin_name || !admin_email) {
      return res.status(400).json({ error: 'Organizer name and email are required' });
    }

    if (brand_name) setSetting('brand_name', brand_name.trim());
    if (brand_tagline) setSetting('brand_tagline', brand_tagline.trim());
    if (brand_color) setSetting('brand_color', brand_color);
    if (support_email) setSetting('support_email', support_email.trim());

    if (brand_logo_data) {
      const logoUrl = saveBase64Image(brand_logo_data, 'logo');
      setSetting('brand_logo', logoUrl);
    }

    if (email_mode) setSetting('email_mode', email_mode);
    if (smtp_host !== undefined) setSetting('smtp_host', smtp_host);
    if (smtp_port !== undefined) setSetting('smtp_port', smtp_port);
    if (smtp_secure !== undefined) setSetting('smtp_secure', String(smtp_secure));
    if (smtp_user !== undefined) setSetting('smtp_user', smtp_user);
    if (smtp_pass) setSetting('smtp_pass', smtp_pass);
    if (smtp_from !== undefined) setSetting('smtp_from', smtp_from);

    // Update primary admin user (id=1) or insert new admin
    const existingAdmin = db.prepare('SELECT * FROM users ORDER BY id ASC LIMIT 1').get();
    let user;
    if (existingAdmin) {
      const newHash = admin_password && admin_password.length >= 6 ? hashPassword(admin_password) : existingAdmin.password_hash;
      db.prepare('UPDATE users SET name = ?, email = ?, password_hash = ? WHERE id = ?').run(
        admin_name.trim(),
        admin_email.trim().toLowerCase(),
        newHash,
        existingAdmin.id
      );
      user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(existingAdmin.id);
    } else {
      const pw = admin_password && admin_password.length >= 6 ? admin_password : 'admin123';
      const ins = db
        .prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)')
        .run(admin_name.trim(), admin_email.trim().toLowerCase(), hashPassword(pw), 'admin');
      user = db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(ins.lastInsertRowid);
    }

    setSetting('setup_completed', 'true');
    const token = signToken(user);

    res.json({ ok: true, token, user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Upload image (logo or event banner) via GUI
router.post('/upload', requireAuth, (req, res) => {
  try {
    const { dataUrl, prefix } = req.body || {};
    const url = saveBase64Image(dataUrl, prefix === 'logo' ? 'logo' : 'banner');
    res.json({ url });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get LAN URLs + scannable QR code so staff phones can open Scanner / Registration on Wi-Fi
router.get('/network', requireAuth, async (req, res) => {
  try {
    const port = Number(process.env.PORT || 4000);
    const ips = getLanAddresses();
    const primaryIp = ips[0] || 'localhost';
    const baseUrl = req.query.origin || `http://${primaryIp}:${port}`;
    const scannerUrl = `${baseUrl}/scanner`;
    const homeUrl = `${baseUrl}/`;

    const [scannerQr, homeQr] = await Promise.all([
      QRCode.toDataURL(scannerUrl, { width: 280, margin: 2 }),
      QRCode.toDataURL(homeUrl, { width: 280, margin: 2 }),
    ]);

    res.json({
      ips,
      port,
      primaryUrl: baseUrl,
      scannerUrl,
      scannerQr,
      homeUrl,
      homeQr,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Generate a QR code image for any URL (used for printable "Scan to Register" event posters)
router.get('/qr-url', requireAuth, async (req, res) => {
  try {
    const url = String(req.query.url || '').trim();
    if (!url) return res.status(400).json({ error: 'url is required' });
    const dataUrl = await QRCode.toDataURL(url, {
      width: 420,
      margin: 2,
      errorCorrectionLevel: 'H',
    });
    res.json({ url, dataUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
