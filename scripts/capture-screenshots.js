const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const app = require('../server/index');

const OUT_DIR = path.join(__dirname, '..', 'docs', 'screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

async function shot(page, filename, opts = {}) {
  const fullPath = path.join(OUT_DIR, filename);
  await page.waitForTimeout(350);
  await page.screenshot({ path: fullPath, fullPage: Boolean(opts.fullPage) });
  console.log(`[SHOT] ${filename}`);
}

async function run() {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address();
  const BASE = `http://127.0.0.1:${port}`;

  let browser;
  let createdAttendeeId = null;
  let authToken = null;

  try {
    browser = await chromium.launch({
      channel: 'msedge',
      headless: true,
    });
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1.5,
    });
    const page = await context.newPage();

    // 1. Public Portal (User Side)
    await page.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    await shot(page, '01_public_portal.png', { fullPage: true });

    // 2. Public Registration Form (User Side)
    await page.click('text=Register Now');
    await page.waitForURL('**/register/**');
    await page.waitForLoadState('networkidle');
    await page.fill('input[placeholder="Jane Doe"]', 'Maria Santos');
    await page.fill('input[placeholder="jane.doe@company.com"]', 'maria.santos@brighttech.example');
    await page.fill('input[placeholder="Acme Corp"]', 'BrightTech Corp');
    await page.fill('input[placeholder="+1 (555) 234-5678"]', '+63 917 555 0101');
    await page.selectOption('select', 'VIP Pass');
    await shot(page, '02_registration_form.png', { fullPage: true });

    // 3. Submit Registration & Capture Instant QR E-Ticket Confirmation
    await page.click('button[type="submit"]:has-text("Complete Registration")');
    await page.waitForSelector('text=Registration Complete', { timeout: 10000 });
    await page.waitForTimeout(400);
    await shot(page, '03_qr_ticket_confirmation.png', { fullPage: true });

    // Grab generated ticket code from screen
    const ticketCode = (await page.locator('.font-mono.text-lg').first().textContent()).trim();
    console.log(`[INFO] Captured ticket code: ${ticketCode}`);

    // 4. Organizer Login Screen (Admin Side)
    await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
    await shot(page, '04_admin_login.png');

    // Login as Organizer
    await page.click('button[type="submit"]:has-text("Sign In to Dashboard")');
    await page.waitForURL('**/admin');
    await page.waitForLoadState('networkidle');
    authToken = await page.evaluate(() => localStorage.getItem('passflow_token'));

    // 5. Guided 3-Step Setup Wizard
    await page.goto(`${BASE}/setup`, { waitUntil: 'networkidle' });
    await shot(page, '05_setup_wizard.png');

    // 6. Organizer Dashboard
    await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
    await shot(page, '06_admin_dashboard.png');

    // 7. Printable "Scan to Register" QR Poster Modal
    await page.click('button:has-text("QR Poster")');
    await page.waitForSelector('img[alt="Registration QR Poster"]', { timeout: 10000 });
    await shot(page, '07_qr_poster_modal.png');
    await page.keyboard.press('Escape');
    // Close modal via X button
    await page.locator('.fixed button').first().click().catch(() => {});
    await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });

    // 8. Event Attendees Management Table
    await page.click('a:has-text("Attendees")');
    await page.waitForURL('**/admin/events/**');
    await page.waitForLoadState('networkidle');
    await shot(page, '08_event_attendees.png');

    // Find attendee ID via API for cleanup later
    const attRes = await fetch(`${BASE}/api/registrations/event/1`, {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const attData = await attRes.json();
    const maria = (attData.attendees || []).find((a) => a.ticket_code === ticketCode);
    if (maria) createdAttendeeId = maria.id;

    // 9. On-Site Check-In Scanner (Scan Maria's ticket -> Green Checked In banner)
    await page.goto(`${BASE}/scanner`, { waitUntil: 'networkidle' });
    await page.fill('input[placeholder*="Scan QR or enter"]', ticketCode);
    await page.click('button:has-text("Check In")');
    await page.waitForSelector('text=Access Granted', { timeout: 10000 });
    await shot(page, '09_checkin_scanner_success.png');

    // 10. White-Label Branding & Automated Email Settings
    await page.goto(`${BASE}/settings`, { waitUntil: 'networkidle' });
    await shot(page, '10_branding_email_settings.png', { fullPage: true });

    // 11. Automated Confirmation Email Preview Modal (with embedded QR code)
    await page.click('button:has-text("Preview")');
    await page.waitForSelector('iframe[title="Email Preview"]', { timeout: 10000 });
    await page.waitForTimeout(500);
    await shot(page, '11_email_preview_modal.png');

    // 12. Connect Staff Phones (Wi-Fi QR Modal)
    await page.goto(`${BASE}/admin`, { waitUntil: 'networkidle' });
    await page.click('button:has-text("Connect Staff Phones")');
    await page.waitForSelector('img[alt="Staff Scanner QR"]', { timeout: 10000 });
    await shot(page, '12_connect_staff_phones.png');

    // Mobile 390x844 responsive verification screenshots
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
    });
    const mPage = await mobileCtx.newPage();
    await mPage.goto(`${BASE}/`, { waitUntil: 'networkidle' });
    const homeOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await shot(mPage, '13_mobile_home.png');

    await mPage.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
    await mPage.click('button[type="submit"]:has-text("Sign In to Dashboard")');
    await mPage.waitForURL('**/admin');
    await mPage.waitForLoadState('networkidle');
    const adminOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await shot(mPage, '14_mobile_dashboard.png');

    await mPage.goto(`${BASE}/scanner`, { waitUntil: 'networkidle' });
    const scannerOverflow = await mPage.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    await shot(mPage, '15_mobile_scanner.png');
    await mobileCtx.close();

    console.log(`[MOBILE CHECK] Horizontal overflow -> home:${homeOverflow}, admin:${adminOverflow}, scanner:${scannerOverflow}`);
    if (homeOverflow || adminOverflow || scannerOverflow) {
      throw new Error('Detected horizontal overflow on mobile viewport!');
    }

    console.log('\nAll desktop & mobile GUI screenshots captured successfully in docs/screenshots/');
  } finally {
    if (createdAttendeeId && authToken) {
      await fetch(`${BASE}/api/registrations/${createdAttendeeId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
      console.log('[CLEANUP] Removed sample attendee from database');
    }
    if (browser) await browser.close();
    server.close();
  }
}

run().catch((err) => {
  console.error('SCREENSHOT CAPTURE FAILED:', err);
  process.exit(1);
});
