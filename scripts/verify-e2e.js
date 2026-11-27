const fs = require('node:fs');
const path = require('node:path');
const app = require('../server/index');

async function run() {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const BASE = `http://127.0.0.1:${port}`;

  try {
    const healthRes = await fetch(`${BASE}/api/health`);
    if (!healthRes.ok) throw new Error(`Health check returned ${healthRes.status}`);
    console.log(`[OK] Server started on port ${port} and /api/health responded`);

    // Check production React frontend bundle is served
    const htmlRes = await fetch(`${BASE}/`);
    if (!htmlRes.ok) throw new Error(`Frontend root returned ${htmlRes.status}`);
    const htmlText = await htmlRes.text();
    if (!htmlText.includes('<div id="root">')) throw new Error('Built frontend HTML missing root mount');
    console.log('[OK] Production React frontend served cleanly');

    // Login as organizer
    const loginRes = await fetch(`${BASE}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@attendesk.app', password: 'admin123' }),
    });
    const loginData = await loginRes.json();
    if (!loginRes.ok || !loginData.token) throw new Error(`Login failed: ${JSON.stringify(loginData)}`);
    const authHeaders = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${loginData.token}`,
    };
    console.log('[OK] Organizer authentication verified');

    // Fetch seeded public event
    const eventsRes = await fetch(`${BASE}/api/events/public`);
    const eventsData = await eventsRes.json();
    const demoEvent = eventsData.events[0];
    if (!demoEvent) throw new Error('No seeded public event found');

    // Step 1, 2 & 3: Submit a test registration
    const testEmail = `verify-${Date.now()}@example.com`;
    const regRes = await fetch(`${BASE}/api/registrations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event_slug: demoEvent.slug,
        full_name: 'Alex Rivera',
        email: testEmail,
        organization: 'Acme Innovations',
        contact_number: '+1-555-0199',
        ticket_type: 'VIP Pass',
      }),
    });
    const regData = await regRes.json();
    if (!regRes.ok) throw new Error(`Registration failed: ${JSON.stringify(regData)}`);
    const { attendee, email } = regData;
    console.log(`[OK] Step 1 (Registration Form): Registered ${attendee.full_name} (${attendee.ticket_code})`);

    // Step 2 Verification: Confirm QR PNG exists on disk and is served via HTTP
    const qrFilePath = path.join(__dirname, '..', 'data', 'qrcodes', attendee.qr_filename);
    if (!fs.existsSync(qrFilePath) || fs.statSync(qrFilePath).size < 200) {
      throw new Error(`QR PNG file missing or invalid at ${qrFilePath}`);
    }
    const qrHttpRes = await fetch(`${BASE}${attendee.qr_url}`);
    if (!qrHttpRes.ok || !qrHttpRes.headers.get('content-type')?.includes('image/png')) {
      throw new Error(`QR HTTP image fetch failed (${qrHttpRes.status})`);
    }
    console.log(`[OK] Step 2 (Database & QR Code): Unique QR PNG created & served (${attendee.qr_url})`);

    // Step 3 Verification: Confirm automated email was logged with embedded QR image
    const logsRes = await fetch(`${BASE}/api/settings/email-logs`, { headers: authHeaders });
    const logsData = await logsRes.json();
    const matchingLog = (logsData.logs || []).find((l) => l.recipient_email === testEmail);
    if (!matchingLog || !matchingLog.html_body.includes('data:image/png;base64,')) {
      throw new Error('Automated email log missing or does not contain embedded QR code image');
    }
    console.log(`[OK] Step 3 (Automated Email Delivery): Confirmation email logged (${email.status}) with embedded QR`);

    // Step 4 Verification: Scan QR code to check in attendee
    const scan1Res = await fetch(`${BASE}/api/checkin/scan`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ ticket_code: attendee.ticket_code, event_id: demoEvent.id }),
    });
    const scan1Data = await scan1Res.json();
    if (!scan1Res.ok || scan1Data.status !== 'checked_in' || !scan1Data.attendee.checked_in) {
      throw new Error(`Check-in scan failed: ${JSON.stringify(scan1Data)}`);
    }
    console.log(`[OK] Step 4 (On-Site Check-In Scanner): Ticket ${attendee.ticket_code} marked as Checked In`);

    // Duplicate scan protection check
    const scan2Res = await fetch(`${BASE}/api/checkin/scan`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ ticket_code: attendee.ticket_code, event_id: demoEvent.id }),
    });
    const scan2Data = await scan2Res.json();
    if (scan2Data.status !== 'already_checked_in') {
      throw new Error(`Expected duplicate scan warning, got: ${JSON.stringify(scan2Data)}`);
    }
    console.log('[OK] Duplicate check-in protection verified');

    // Verify new GUI endpoints (Setup status, LAN Staff QR, Registration Poster QR)
    const setupRes = await fetch(`${BASE}/api/setup/status`);
    if (!setupRes.ok) throw new Error('Setup status endpoint failed');
    const netRes = await fetch(`${BASE}/api/setup/network`, { headers: authHeaders });
    const netData = await netRes.json();
    if (!netRes.ok || !netData.scannerQr?.startsWith('data:image/png')) {
      throw new Error('LAN network QR endpoint failed');
    }
    const posterRes = await fetch(`${BASE}/api/setup/qr-url?url=${encodeURIComponent(`${BASE}/register/${demoEvent.slug}`)}`, {
      headers: authHeaders,
    });
    const posterData = await posterRes.json();
    if (!posterRes.ok || !posterData.dataUrl?.startsWith('data:image/png')) {
      throw new Error('Registration QR poster endpoint failed');
    }
    console.log('[OK] Full GUI endpoints verified (Setup Wizard, Staff Phone Wi-Fi QR, Registration QR Poster)');

    // Clean up test attendee so database stays clean
    await fetch(`${BASE}/api/registrations/${attendee.id}`, {
      method: 'DELETE',
      headers: authHeaders,
    });
    console.log('[OK] Cleaned up temporary verification entry');
    console.log('\nALL 4 WORKFLOWS VERIFIED SUCCESSFULLY!');
  } finally {
    server.close();
  }
}

run().catch((err) => {
  console.error('\nVERIFICATION FAILED:', err.message);
  process.exit(1);
});
