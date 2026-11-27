require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const express = require('express');
const cors = require('cors');
const { QR_DIR, UPLOADS_DIR } = require('./db');

const authRoutes = require('./routes/auth');
const setupRoutes = require('./routes/setup');
const eventRoutes = require('./routes/events');
const registrationRoutes = require('./routes/registrations');
const checkinRoutes = require('./routes/checkin');
const settingsRoutes = require('./routes/settings');

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '6mb' }));

// Serve generated QR code PNG images and uploaded brand/event images
app.use('/qrcodes', express.static(QR_DIR));
app.use('/uploads', express.static(UPLOADS_DIR));

// API routes
app.get('/api/health', (req, res) => {
  res.json({ ok: true, timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/setup', setupRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/checkin', checkinRoutes);
app.use('/api/settings', settingsRoutes);

// Serve built React frontend in production (or when client/dist exists)
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/') || req.path.startsWith('/qrcodes/') || req.path.startsWith('/uploads/')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`AttenDesk server running on http://localhost:${PORT}`);
  });
}

module.exports = app;
