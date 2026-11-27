const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

// Scan QR / Barcode ticket code to check in attendee (Step 4)
router.post('/scan', requireAuth, (req, res) => {
  const { ticket_code, event_id } = req.body || {};
  const rawCode = String(ticket_code || '').trim();

  if (!rawCode) {
    return res.status(400).json({ status: 'invalid', message: 'Ticket code is empty' });
  }

  const attendee = db
    .prepare(`
      SELECT a.*, e.title AS event_title, e.event_date, e.venue
      FROM attendees a
      JOIN events e ON e.id = a.event_id
      WHERE upper(a.ticket_code) = upper(?)
    `)
    .get(rawCode);

  if (!attendee) {
    return res.status(404).json({
      status: 'invalid',
      message: `No registration found for code "${rawCode}"`,
    });
  }

  if (event_id && Number(event_id) !== attendee.event_id) {
    return res.status(409).json({
      status: 'wrong_event',
      message: `This ticket belongs to "${attendee.event_title}", not the selected event.`,
      attendee,
    });
  }

  if (attendee.checked_in) {
    return res.status(200).json({
      status: 'already_checked_in',
      message: `${attendee.full_name} was already checked in at ${attendee.checked_in_at}`,
      attendee: {
        ...attendee,
        qr_url: `/qrcodes/${attendee.qr_filename}`,
      },
    });
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE attendees SET checked_in = 1, checked_in_at = ?, checked_in_by = ? WHERE id = ?').run(
    now,
    req.user.name || req.user.email,
    attendee.id
  );

  const updated = db
    .prepare(`
      SELECT a.*, e.title AS event_title, e.event_date, e.venue
      FROM attendees a
      JOIN events e ON e.id = a.event_id
      WHERE a.id = ?
    `)
    .get(attendee.id);

  return res.json({
    status: 'checked_in',
    message: `${updated.full_name} successfully checked in!`,
    attendee: {
      ...updated,
      qr_url: `/qrcodes/${updated.qr_filename}`,
    },
  });
});

// Manual check-in toggle from Admin attendee list
router.post('/toggle/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const attendee = db.prepare('SELECT * FROM attendees WHERE id = ?').get(id);
  if (!attendee) {
    return res.status(404).json({ error: 'Attendee not found' });
  }

  if (attendee.checked_in) {
    db.prepare('UPDATE attendees SET checked_in = 0, checked_in_at = NULL, checked_in_by = NULL WHERE id = ?').run(id);
  } else {
    db.prepare('UPDATE attendees SET checked_in = 1, checked_in_at = ?, checked_in_by = ? WHERE id = ?').run(
      new Date().toISOString(),
      req.user.name || req.user.email,
      id
    );
  }

  const updated = db.prepare('SELECT * FROM attendees WHERE id = ?').get(id);
  res.json({
    attendee: {
      ...updated,
      qr_url: `/qrcodes/${updated.qr_filename}`,
    },
  });
});

// Recent check-in activity feed & live stats
router.get('/recent', requireAuth, (req, res) => {
  const eventId = req.query.event_id ? Number(req.query.event_id) : null;

  const recent = eventId
    ? db
        .prepare(`
          SELECT a.id, a.ticket_code, a.full_name, a.organization, a.ticket_type, a.checked_in_at, a.checked_in_by, e.title AS event_title
          FROM attendees a
          JOIN events e ON e.id = a.event_id
          WHERE a.checked_in = 1 AND a.event_id = ?
          ORDER BY a.checked_in_at DESC
          LIMIT 25
        `)
        .all(eventId)
    : db
        .prepare(`
          SELECT a.id, a.ticket_code, a.full_name, a.organization, a.ticket_type, a.checked_in_at, a.checked_in_by, e.title AS event_title
          FROM attendees a
          JOIN events e ON e.id = a.event_id
          WHERE a.checked_in = 1
          ORDER BY a.checked_in_at DESC
          LIMIT 25
        `)
        .all();

  const stats = eventId
    ? db
        .prepare(`
          SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN checked_in = 1 THEN 1 ELSE 0 END) AS checked_in
          FROM attendees
          WHERE event_id = ?
        `)
        .get(eventId)
    : db
        .prepare(`
          SELECT
            COUNT(*) AS total,
            SUM(CASE WHEN checked_in = 1 THEN 1 ELSE 0 END) AS checked_in
          FROM attendees
        `)
        .get();

  res.json({
    recent,
    stats: {
      total: stats.total || 0,
      checked_in: stats.checked_in || 0,
    },
  });
});

module.exports = router;
