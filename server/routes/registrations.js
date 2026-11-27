const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const { db, QR_DIR } = require('../db');
const { requireAuth } = require('../auth');
const { generateTicketCode, createTicketQRCode } = require('../qr');
const { sendTicketEmail } = require('../email');

const router = express.Router();

// Public registration endpoint (Step 1 + Step 2 + Step 3)
router.post('/', async (req, res) => {
  try {
    const { event_slug, event_id, full_name, email, organization, contact_number, ticket_type } = req.body || {};

    if (!full_name || !full_name.trim()) {
      return res.status(400).json({ error: 'Full Name is required' });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ error: 'A valid Email Address is required' });
    }

    const event = event_slug
      ? db.prepare('SELECT * FROM events WHERE slug = ? AND is_active = 1').get(event_slug)
      : db.prepare('SELECT * FROM events WHERE id = ? AND is_active = 1').get(Number(event_id));

    if (!event) {
      return res.status(404).json({ error: 'Seminar event not found or registration is closed' });
    }

    if (event.require_organization && (!organization || !organization.trim())) {
      return res.status(400).json({ error: 'Organization is required' });
    }
    if (event.require_phone && (!contact_number || !contact_number.trim())) {
      return res.status(400).json({ error: 'Contact Number is required' });
    }

    const currentCount = db.prepare('SELECT COUNT(*) AS count FROM attendees WHERE event_id = ?').get(event.id).count;
    if (currentCount >= event.capacity) {
      return res.status(409).json({ error: 'This seminar has reached maximum capacity' });
    }

    const duplicate = db
      .prepare('SELECT id, ticket_code FROM attendees WHERE event_id = ? AND lower(email) = lower(?)')
      .get(event.id, email.trim());
    if (duplicate) {
      return res.status(409).json({
        error: 'This email address is already registered for this seminar.',
        ticket_code: duplicate.ticket_code,
      });
    }

    // Generate unique ticket code and QR code image file
    let ticketCode = generateTicketCode();
    while (db.prepare('SELECT id FROM attendees WHERE ticket_code = ?').get(ticketCode)) {
      ticketCode = generateTicketCode();
    }

    const qr = await createTicketQRCode(ticketCode);

    const insert = db
      .prepare(`
        INSERT INTO attendees (event_id, ticket_code, full_name, email, organization, contact_number, ticket_type, qr_filename)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        event.id,
        ticketCode,
        full_name.trim(),
        email.trim().toLowerCase(),
        (organization || '').trim(),
        (contact_number || '').trim(),
        (ticket_type || 'General Admission').trim(),
        qr.filename
      );

    const attendee = db.prepare('SELECT * FROM attendees WHERE id = ?').get(insert.lastInsertRowid);

    // Trigger automated confirmation email with embedded QR ticket
    const emailResult = await sendTicketEmail({
      attendee,
      event,
      qrDataUrl: qr.dataUrl,
    });

    const refreshedAttendee = db.prepare('SELECT * FROM attendees WHERE id = ?').get(attendee.id);

    return res.status(201).json({
      attendee: {
        ...refreshedAttendee,
        qr_url: qr.qrUrl,
        qr_data_url: qr.dataUrl,
      },
      event,
      email: emailResult,
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Failed to complete registration' });
  }
});

// Public ticket lookup by ticket code
router.get('/ticket/:ticketCode', (req, res) => {
  const attendee = db
    .prepare(`
      SELECT a.*, e.title AS event_title, e.event_date, e.event_time, e.venue, e.brand_color, e.organizer_name
      FROM attendees a
      JOIN events e ON e.id = a.event_id
      WHERE a.ticket_code = ?
    `)
    .get(req.params.ticketCode.trim());

  if (!attendee) {
    return res.status(404).json({ error: 'Ticket not found' });
  }

  res.json({
    attendee: {
      ...attendee,
      qr_url: `/qrcodes/${attendee.qr_filename}`,
    },
  });
});

// Admin: list attendees for an event
router.get('/event/:eventId', requireAuth, (req, res) => {
  const eventId = Number(req.params.eventId);
  const { search = '', status = 'all' } = req.query;

  let sql = 'SELECT * FROM attendees WHERE event_id = ?';
  const params = [eventId];

  if (status === 'checked_in') {
    sql += ' AND checked_in = 1';
  } else if (status === 'pending') {
    sql += ' AND checked_in = 0';
  }

  if (search.trim()) {
    const q = `%${search.trim().toLowerCase()}%`;
    sql +=
      ' AND (lower(full_name) LIKE ? OR lower(email) LIKE ? OR lower(organization) LIKE ? OR lower(ticket_code) LIKE ? OR lower(contact_number) LIKE ?)';
    params.push(q, q, q, q, q);
  }

  sql += ' ORDER BY created_at DESC, id DESC';

  const attendees = db
    .prepare(sql)
    .all(...params)
    .map((a) => ({
      ...a,
      qr_url: `/qrcodes/${a.qr_filename}`,
    }));

  res.json({ attendees });
});

// Admin: export attendees as CSV
router.get('/event/:eventId/export', requireAuth, (req, res) => {
  const eventId = Number(req.params.eventId);
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(eventId);
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const attendees = db.prepare('SELECT * FROM attendees WHERE event_id = ? ORDER BY created_at ASC').all(eventId);

  const escapeCsv = (val) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const headers = [
    'Ticket Code',
    'Full Name',
    'Email',
    'Organization',
    'Contact Number',
    'Ticket Type',
    'Checked In',
    'Checked In At',
    'Email Status',
    'Registered At',
  ];

  const lines = [headers.join(',')];
  for (const a of attendees) {
    lines.push(
      [
        a.ticket_code,
        a.full_name,
        a.email,
        a.organization,
        a.contact_number,
        a.ticket_type,
        a.checked_in ? 'Yes' : 'No',
        a.checked_in_at || '',
        a.email_status,
        a.created_at,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${event.slug}-attendees.csv"`);
  res.send(lines.join('\n'));
});

// Admin: resend confirmation email
router.post('/:id/resend-email', requireAuth, async (req, res) => {
  try {
    const attendee = db.prepare('SELECT * FROM attendees WHERE id = ?').get(Number(req.params.id));
    if (!attendee) {
      return res.status(404).json({ error: 'Attendee not found' });
    }
    const event = db.prepare('SELECT * FROM events WHERE id = ?').get(attendee.event_id);
    const result = await sendTicketEmail({ attendee, event });
    res.json({ email: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin: delete attendee
router.delete('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const attendee = db.prepare('SELECT * FROM attendees WHERE id = ?').get(id);
  if (!attendee) {
    return res.status(404).json({ error: 'Attendee not found' });
  }

  db.prepare('DELETE FROM attendees WHERE id = ?').run(id);
  const qrPath = path.join(QR_DIR, attendee.qr_filename);
  if (fs.existsSync(qrPath)) {
    try {
      fs.unlinkSync(qrPath);
    } catch {
      // ignore cleanup error
    }
  }
  res.json({ ok: true });
});

module.exports = router;
