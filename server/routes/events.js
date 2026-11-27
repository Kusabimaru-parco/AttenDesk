const express = require('express');
const { db } = require('../db');
const { requireAuth } = require('../auth');

const router = express.Router();

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

router.get('/public', (req, res) => {
  const events = db
    .prepare(`
      SELECT e.*,
        (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) AS registered_count
      FROM events e
      WHERE e.is_active = 1
      ORDER BY e.event_date ASC, e.id DESC
    `)
    .all();

  res.json({ events });
});

router.get('/public/:slug', (req, res) => {
  const event = db
    .prepare(`
      SELECT e.*,
        (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) AS registered_count
      FROM events e
      WHERE e.slug = ? AND e.is_active = 1
    `)
    .get(req.params.slug);

  if (!event) {
    return res.status(404).json({ error: 'Event not found or registration is closed' });
  }

  res.json({ event });
});

router.get('/', requireAuth, (req, res) => {
  const events = db
    .prepare(`
      SELECT e.*,
        (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) AS registered_count,
        (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id AND a.checked_in = 1) AS checked_in_count
      FROM events e
      ORDER BY e.created_at DESC, e.id DESC
    `)
    .all();

  res.json({ events });
});

router.get('/:id', requireAuth, (req, res) => {
  const event = db
    .prepare(`
      SELECT e.*,
        (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id) AS registered_count,
        (SELECT COUNT(*) FROM attendees a WHERE a.event_id = e.id AND a.checked_in = 1) AS checked_in_count
      FROM events e
      WHERE e.id = ?
    `)
    .get(Number(req.params.id));

  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }

  res.json({ event });
});

router.post('/', requireAuth, (req, res) => {
  const {
    title,
    slug,
    description,
    event_date,
    event_time,
    venue,
    capacity,
    brand_color,
    organizer_name,
    banner_url,
    require_organization,
    require_phone,
    ticket_types,
    is_active,
  } = req.body || {};

  if (!title || !event_date || !venue) {
    return res.status(400).json({ error: 'Title, date, and venue are required' });
  }

  let finalSlug = slugify(slug || title) || `event-${Date.now()}`;
  const existing = db.prepare('SELECT id FROM events WHERE slug = ?').get(finalSlug);
  if (existing) {
    finalSlug = `${finalSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const result = db
    .prepare(`
      INSERT INTO events (
        slug, title, description, event_date, event_time, venue, capacity, brand_color,
        organizer_name, banner_url, require_organization, require_phone, ticket_types, is_active
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      finalSlug,
      title.trim(),
      (description || '').trim(),
      event_date.trim(),
      (event_time || '09:00 AM - 05:00 PM').trim(),
      venue.trim(),
      Math.max(1, Number(capacity) || 200),
      brand_color || '#4f46e5',
      (organizer_name || 'AttenDesk Events').trim(),
      (banner_url || '').trim(),
      require_organization === false || require_organization === 0 ? 0 : 1,
      require_phone === false || require_phone === 0 ? 0 : 1,
      (ticket_types || 'General Admission,VIP Pass,Speaker / Panelist,Student / Academic').trim(),
      is_active === false || is_active === 0 ? 0 : 1
    );

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ event });
});

router.put('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Event not found' });
  }

  const {
    title,
    description,
    event_date,
    event_time,
    venue,
    capacity,
    brand_color,
    organizer_name,
    banner_url,
    require_organization,
    require_phone,
    ticket_types,
    is_active,
  } = req.body || {};

  db.prepare(`
    UPDATE events
    SET title = ?, description = ?, event_date = ?, event_time = ?, venue = ?,
        capacity = ?, brand_color = ?, organizer_name = ?, banner_url = ?,
        require_organization = ?, require_phone = ?, ticket_types = ?, is_active = ?
    WHERE id = ?
  `).run(
    (title ?? existing.title).trim(),
    (description ?? existing.description).trim(),
    (event_date ?? existing.event_date).trim(),
    (event_time ?? existing.event_time).trim(),
    (venue ?? existing.venue).trim(),
    Math.max(1, Number(capacity ?? existing.capacity)),
    brand_color ?? existing.brand_color,
    (organizer_name ?? existing.organizer_name).trim(),
    (banner_url ?? existing.banner_url ?? '').trim(),
    require_organization === undefined ? existing.require_organization : require_organization ? 1 : 0,
    require_phone === undefined ? existing.require_phone : require_phone ? 1 : 0,
    (ticket_types ?? existing.ticket_types ?? 'General Admission,VIP Pass').trim(),
    is_active === undefined ? existing.is_active : is_active ? 1 : 0,
    id
  );

  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(id);
  res.json({ event });
});

router.delete('/:id', requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM events WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Event not found' });
  }
  res.json({ ok: true });
});

module.exports = router;
