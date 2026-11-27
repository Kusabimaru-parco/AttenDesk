const express = require('express');
const { db, getAllSettings, setSetting } = require('../db');
const { requireAuth } = require('../auth');
const { sendTestEmail } = require('../email');

const router = express.Router();

router.get('/public', (req, res) => {
  const s = getAllSettings();
  res.json({
    brand_name: s.brand_name || 'AttenDesk',
    brand_tagline: s.brand_tagline || 'Seminar Registration & Smart QR Check-In',
    brand_color: s.brand_color || '#4f46e5',
    brand_logo: s.brand_logo || '',
    support_email: s.support_email || 'support@attendesk.app',
    setup_completed: s.setup_completed === 'true',
  });
});

router.get('/', requireAuth, (req, res) => {
  const s = getAllSettings();
  res.json({
    settings: {
      ...s,
      smtp_pass: s.smtp_pass ? '••••••••' : '',
      has_smtp_pass: Boolean(s.smtp_pass),
    },
  });
});

router.put('/', requireAuth, (req, res) => {
  const allowed = [
    'brand_name',
    'brand_tagline',
    'brand_color',
    'brand_logo',
    'support_email',
    'email_mode',
    'smtp_host',
    'smtp_port',
    'smtp_secure',
    'smtp_user',
    'smtp_pass',
    'smtp_from',
  ];

  const body = req.body || {};
  for (const key of allowed) {
    if (body[key] === undefined) continue;
    if (key === 'smtp_pass' && body[key] === '••••••••') continue;
    setSetting(key, body[key]);
  }

  const updated = getAllSettings();
  res.json({
    ok: true,
    settings: {
      ...updated,
      smtp_pass: updated.smtp_pass ? '••••••••' : '',
      has_smtp_pass: Boolean(updated.smtp_pass),
    },
  });
});

router.post('/test-email', requireAuth, async (req, res) => {
  try {
    const { to } = req.body || {};
    if (!to || !to.includes('@')) {
      return res.status(400).json({ error: 'Valid recipient email is required' });
    }
    const result = await sendTestEmail(to.trim());
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/email-logs', requireAuth, (req, res) => {
  const logs = db
    .prepare(`
      SELECT l.*, e.title AS event_title
      FROM email_logs l
      LEFT JOIN events e ON e.id = l.event_id
      ORDER BY l.created_at DESC, l.id DESC
      LIMIT 50
    `)
    .all();

  res.json({ logs });
});

module.exports = router;
