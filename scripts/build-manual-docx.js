const fs = require('node:fs');
const path = require('node:path');
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  ImageRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
  ShadingType,
  PageBreak,
  Header,
  Footer,
  PageNumber,
} = require('docx');

const SHOTS_DIR = path.join(__dirname, '..', 'docs', 'screenshots');
const OUT_DOCX = path.join(__dirname, '..', 'docs', 'AttenDesk_User_and_Admin_Manual.docx');

const BRAND_HEX = '4F46E5';
const DARK_HEX = '0F172A';
const MUTED_HEX = '475569';
const LIGHT_BG = 'F8FAFC';
const ACCENT_BG = 'EEF2FF';
const BORDER_HEX = 'CBD5E1';

function getPngDimensions(buffer) {
  // PNG width & height are big-endian 32-bit ints at bytes 16..23
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  return { width, height };
}

function makeScreenshotBlock(filename, caption) {
  const filePath = path.join(SHOTS_DIR, filename);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Missing screenshot: ${filePath}`);
  }
  const buf = fs.readFileSync(filePath);
  const { width, height } = getPngDimensions(buf);
  const maxW = 580;
  const maxH = 440;
  const scale = Math.min(maxW / width, maxH / height, 1);
  const targetW = Math.round(width * scale);
  const targetH = Math.round(height * scale);

  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 80 },
      children: [
        new ImageRun({
          data: buf,
          transformation: { width: targetW, height: targetH },
          type: 'png',
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 0, after: 220 },
      children: [
        new TextRun({
          text: caption,
          italics: true,
          size: 19,
          color: MUTED_HEX,
        }),
      ],
    }),
  ];
}

function sectionHeading(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 320, after: 140 },
    border: {
      bottom: { color: BRAND_HEX, space: 4, style: BorderStyle.SINGLE, size: 12 },
    },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 32,
        color: BRAND_HEX,
      }),
    ],
  });
}

function subHeading(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 100 },
    children: [
      new TextRun({
        text,
        bold: true,
        size: 24,
        color: DARK_HEX,
      }),
    ],
  });
}

function bodyPara(text, opts = {}) {
  return new Paragraph({
    spacing: { before: 40, after: 120, line: 300 },
    children: [
      new TextRun({
        text,
        size: 21,
        color: DARK_HEX,
        ...opts,
      }),
    ],
  });
}

function bullet(lead, text) {
  return new Paragraph({
    bullet: { level: 0 },
    spacing: { before: 30, after: 70, line: 280 },
    children: [
      new TextRun({ text: `${lead}: `, bold: true, size: 20, color: DARK_HEX }),
      new TextRun({ text, size: 20, color: MUTED_HEX }),
    ],
  });
}

function calloutBox(title, text) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: ACCENT_BG },
            borders: {
              left: { color: BRAND_HEX, size: 24, style: BorderStyle.SINGLE },
              top: { color: BORDER_HEX, size: 4, style: BorderStyle.SINGLE },
              right: { color: BORDER_HEX, size: 4, style: BorderStyle.SINGLE },
              bottom: { color: BORDER_HEX, size: 4, style: BorderStyle.SINGLE },
            },
            margins: { top: 140, bottom: 140, left: 200, right: 180 },
            children: [
              new Paragraph({
                spacing: { after: 60 },
                children: [new TextRun({ text: title, bold: true, size: 21, color: BRAND_HEX })],
              }),
              new Paragraph({
                spacing: { after: 0, line: 270 },
                children: [new TextRun({ text, size: 20, color: DARK_HEX })],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function simpleTable(headers, rows) {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: BRAND_HEX },
          margins: { top: 100, bottom: 100, left: 140, right: 140 },
          children: [
            new Paragraph({
              children: [new TextRun({ text: h, bold: true, size: 20, color: 'FFFFFF' })],
            }),
          ],
        })
    ),
  });

  const dataRows = rows.map(
    (r, idx) =>
      new TableRow({
        children: r.map(
          (cellText, cIdx) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: idx % 2 === 0 ? 'FFFFFF' : LIGHT_BG },
              borders: {
                top: { color: BORDER_HEX, size: 4, style: BorderStyle.SINGLE },
                bottom: { color: BORDER_HEX, size: 4, style: BorderStyle.SINGLE },
                left: { color: BORDER_HEX, size: 4, style: BorderStyle.SINGLE },
                right: { color: BORDER_HEX, size: 4, style: BorderStyle.SINGLE },
              },
              margins: { top: 90, bottom: 90, left: 140, right: 140 },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: cellText,
                      bold: cIdx === 0,
                      size: 19,
                      color: cIdx === 0 ? DARK_HEX : MUTED_HEX,
                    }),
                  ],
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [headerRow, ...dataRows],
  });
}

async function build() {
  const doc = new Document({
    creator: 'AttenDesk',
    title: 'AttenDesk — Complete User & Administrator Manual',
    description: 'End-to-end illustrated guide for Attendees and Event Organizers using AttenDesk.',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 21, color: DARK_HEX },
        },
      },
    },
    sections: [
      // COVER PAGE
      {
        properties: {
          page: { margin: { top: 1440, bottom: 1440, left: 1200, right: 1200 } },
        },
        children: [
          new Paragraph({ spacing: { before: 1600, after: 200 } }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 140 },
            children: [
              new TextRun({
                text: 'ATTENDESK',
                bold: true,
                size: 64,
                color: BRAND_HEX,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 320 },
            children: [
              new TextRun({
                text: 'Seminar Registration, QR Ticketing & On-Site Check-In Suite',
                size: 28,
                color: MUTED_HEX,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 400, after: 180 },
            border: {
              top: { color: BRAND_HEX, size: 12, style: BorderStyle.SINGLE, space: 12 },
              bottom: { color: BRAND_HEX, size: 12, style: BorderStyle.SINGLE, space: 12 },
            },
            children: [
              new TextRun({
                text: 'COMPLETE USER & ADMINISTRATOR MANUAL',
                bold: true,
                size: 32,
                color: DARK_HEX,
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 240, after: 1400 },
            children: [
              new TextRun({
                text: 'Illustrated Step-by-Step Guide for Attendees (Users) and Event Organizers (Admins)',
                size: 22,
                italics: true,
                color: MUTED_HEX,
              }),
            ],
          }),
          simpleTable(
            ['Document Information', 'Details'],
            [
              ['Application Name', 'AttenDesk — Seminar Registration & QR Check-In'],
              ['Version', '1.0 (Full GUI & White-Label Edition)'],
              ['Audience', 'Seminar Attendees (Users), Event Organizers (Admins), and Check-In Staff'],
              ['Default Local URL', 'http://localhost:4000'],
              ['Default Admin Login', 'admin@attendesk.app  /  admin123  (customizable via Setup Wizard)'],
            ]
          ),
        ],
      },

      // MAIN MANUAL CONTENT
      {
        properties: {
          page: { margin: { top: 1100, bottom: 1100, left: 1080, right: 1080 } },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'AttenDesk — Complete User & Administrator Manual',
                    size: 17,
                    color: MUTED_HEX,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'AttenDesk Documentation  |  Page ', size: 17, color: MUTED_HEX }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 17, color: MUTED_HEX }),
                  new TextRun({ text: ' of ', size: 17, color: MUTED_HEX }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], size: 17, color: MUTED_HEX }),
                ],
              }),
            ],
          }),
        },
        children: [
          // SECTION 1: OVERVIEW & LAUNCH
          sectionHeading('1. System Overview & Quick Launch'),
          bodyPara(
            'AttenDesk is an all-in-one, white-labelable seminar registration and event-day check-in application. It automates the entire attendee journey from online registration to instant QR code ticketing, automated confirmation emails, and fast on-site check-in using smartphones, tablets, or USB barcode scanners.'
          ),
          simpleTable(
            ['Stage', 'Who Uses It', 'What AttenDesk Does'],
            [
              ['1. Registration Form', 'Attendees (Users)', 'Captures Full Name, Email, Organization, Contact Number, and Pass Category with live seat-capacity validation.'],
              ['2. Database & QR Pass', 'Automatic (Backend)', 'Stores every entry in SQLite and generates a unique ticket code (AD-YYYY-XXXX-XXXX) plus a high-res QR code PNG.'],
              ['3. Automated Email', 'Automatic / Admin', 'Dispatches a branded confirmation email with the QR code embedded inline (works in Sandbox Outbox or live SMTP).'],
              ['4. On-Site Check-In', 'Organizer & Staff', 'Scans QR passes via device camera or USB barcode scanner, marking attendees "Checked In" with duplicate protection.'],
            ]
          ),

          subHeading('How to Start AttenDesk'),
          bullet('One-Click Windows Launcher (Recommended)', 'Double-click "Launch AttenDesk.bat" inside the application folder. It automatically launches the server and opens http://localhost:4000 in your web browser.'),
          bullet('Command Line / Cloud Server', 'Run "npm start" in the project folder to start the single-process server on port 4000.'),
          bullet('Standalone Windows .exe Desktop App', 'Run "npm install -D electron electron-builder" followed by "npm run build:exe" to generate a sellable Windows installer and portable .exe in the dist/ folder.'),

          new Paragraph({ children: [new PageBreak()] }),

          // SECTION 2: ATTENDEE (USER) GUIDE
          sectionHeading('2. Attendee (User) Guide'),
          bodyPara(
            'This section covers everything an attendee sees and interacts with — no account or login is required for attendees to register and receive their digital QR pass.'
          ),

          subHeading('2.1 Browsing Active Seminars (Public Portal)'),
          bodyPara(
            'When attendees visit the public AttenDesk portal (http://localhost:4000), they see a clean landing page branded with your organization name, logo, and theme color. All open seminars are listed as cards showing the event date, time, venue, organizer name, and live remaining seat count.'
          ),
          ...makeScreenshotBlock(
            '01_public_portal.png',
            'Figure 1: AttenDesk Public Seminar Portal showing the branded hero, 4-step workflow overview, and open seminar cards.'
          ),
          bullet('Browse & Compare', 'Attendees can review event descriptions, dates, venues, and live seat availability.'),
          bullet('Register Now', 'Clicking "Register Now" opens that seminar\'s dedicated registration page (/register/<event-slug>).'),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('2.2 Completing the Seminar Registration Form'),
          bodyPara(
            'Each seminar has its own shareable registration URL. The left column displays the event details, optional banner image, remaining seats, and an "Already registered?" ticket lookup box. The right column displays the registration form.'
          ),
          ...makeScreenshotBlock(
            '02_registration_form.png',
            'Figure 2: Public Seminar Registration Form capturing Full Name, Email Address, Organization, Contact Number, and Pass Category.'
          ),
          bullet('Required Fields', 'Full Name and Email Address are always required. Organization and Contact Number can be toggled required/optional per seminar by the organizer.'),
          bullet('Duplicate & Capacity Protection', 'AttenDesk automatically prevents the same email from registering twice for the same seminar and closes registration when capacity is reached.'),
          bullet('Ticket Lookup', 'Attendees who misplaced their pass can type their ticket code (e.g., AD-2026-XXXX-XXXX) into the "Already registered?" box on the left to retrieve it anytime.'),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('2.3 Instant Confirmation & Downloadable QR E-Ticket'),
          bodyPara(
            'Immediately after clicking "Complete Registration & Get QR Ticket", AttenDesk saves the attendee to the database, generates a unique QR code PNG, dispatches an automated confirmation email, and displays the official digital e-ticket on screen.'
          ),
          ...makeScreenshotBlock(
            '03_qr_ticket_confirmation.png',
            'Figure 3: Instant Registration Confirmation Screen displaying the attendee\'s unique QR code pass, ticket code, and download/print buttons.'
          ),
          bullet('Download QR Pass', 'Saves the high-resolution QR code image directly to the attendee\'s phone or computer.'),
          bullet('Print Ticket', 'Opens a clean print view suitable for physical badges or paper tickets.'),
          bullet('Email Dispatch Banner', 'Confirms that the automated ticket email has been dispatched to the attendee\'s email address.'),

          new Paragraph({ children: [new PageBreak()] }),

          // SECTION 3: ORGANIZER (ADMIN) GUIDE
          sectionHeading('3. Organizer (Admin) Guide'),
          bodyPara(
            'This section explains how event organizers, administrators, and check-in staff manage seminars, customize white-label branding, monitor emails, and check in attendees on event day.'
          ),

          subHeading('3.1 Organizer Login'),
          bodyPara(
            'Click "Organizer Login" in the top-right corner of the public portal (or visit /login). Sign in with your administrator email and password. On first launch, use the default demo credentials (admin@attendesk.app / admin123) and then personalize them in the Setup Wizard.'
          ),
          ...makeScreenshotBlock(
            '04_admin_login.png',
            'Figure 4: AttenDesk Organizer Login screen with secure JWT session authentication.'
          ),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.2 Guided 3-Step Setup Wizard (First-Run Personalization)'),
          bodyPara(
            'Designed so anyone you sell AttenDesk to can configure the app with zero coding. Open "Setup Wizard" from the sidebar (or /setup) to walk through three visual steps: (1) Brand Name, Theme Color & Logo Upload, (2) Admin Account & Password, and (3) Email Delivery Mode.'
          ),
          ...makeScreenshotBlock(
            '05_setup_wizard.png',
            'Figure 5: Guided 3-Step Setup Wizard allowing buyers to brand AttenDesk with their own name, color, and logo in under 60 seconds.'
          ),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.3 Organizer Dashboard & Creating Seminars'),
          bodyPara(
            'After signing in, the full-screen AttenDesk Organizer Studio opens with a left navigation sidebar and live KPI cards (Active Seminars, Total Registered, Checked In, Check-In Rate). Every seminar row provides one-click actions to generate a QR Poster, copy the registration link, preview the form, edit settings, delete, or open the Attendee List.'
          ),
          ...makeScreenshotBlock(
            '06_admin_dashboard.png',
            'Figure 6: AttenDesk Organizer Dashboard with sidebar navigation, live KPI cards, and seminar management controls.'
          ),
          bullet('New Seminar', 'Click "New Seminar" to configure title, description, date, time, venue, capacity, accent color, custom banner upload, required form fields, and comma-separated ticket categories.'),
          bullet('Copy Link / Form', 'Share the direct registration link via social media, WhatsApp, or email campaigns.'),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.4 Printable "Scan to Register" QR Posters'),
          bodyPara(
            'Need to accept walk-in registrations at the seminar venue? Click "QR Poster" on any seminar row to generate a clean, ready-to-print poster containing a scannable QR code linked directly to that seminar\'s registration form.'
          ),
          ...makeScreenshotBlock(
            '07_qr_poster_modal.png',
            'Figure 7: Walk-In Registration QR Poster modal ready to print and display at the venue entrance.'
          ),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.5 Managing Attendees & Exporting CSV'),
          bodyPara(
            'Click "Attendees" on any seminar to open the dedicated Attendee Management table. Organizers can search by name, email, organization, contact number, or ticket code, and filter by All, Checked In, or Not Checked In.'
          ),
          ...makeScreenshotBlock(
            '08_event_attendees.png',
            'Figure 8: Event Attendees Management Table showing registration details, ticket codes, email status, and check-in controls.'
          ),
          bullet('Manual Check-In Toggle', 'Click the "Pending" or "Checked In" pill on any row to manually check in (or undo check-in) for an attendee.'),
          bullet('Action Icons', 'View/print an attendee\'s QR ticket, resend their confirmation email, or remove a registration.'),
          bullet('Export CSV', 'Click "Export CSV" to download the full attendance sheet for Excel or Google Sheets reporting.'),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.6 On-Site Check-In Scanner (Event Day)'),
          bodyPara(
            'Click "Check-In Scanner" in the left sidebar (/scanner) on event day. It works on laptops, tablets, and smartphones and supports both live camera QR scanning and handheld USB/Bluetooth barcode scanners.'
          ),
          ...makeScreenshotBlock(
            '09_checkin_scanner_success.png',
            'Figure 9: On-Site Check-In Scanner displaying a live Green "Access Granted — Checked In" confirmation, attendance progress bar, and Recent Check-Ins feed.'
          ),
          bullet('Green — Access Granted', 'Valid ticket checked in for the first time. Plays a high-pitched confirmation chime and records the timestamp and staff member.'),
          bullet('Amber — Duplicate Scan', 'Warns immediately if the same QR code has already been scanned, showing the original check-in time.'),
          bullet('Red — Check-In Denied', 'Alerts staff if a ticket code does not exist or belongs to a different seminar when an event filter is selected.'),
          bullet('Camera & USB Modes', 'Click "Start Camera" to scan with a webcam or phone camera, or keep the top input focused to scan rapidly with a USB/Bluetooth barcode scanner.'),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.7 White-Label Branding & Automated Email Settings'),
          bodyPara(
            'Open "Branding & Email" in the left sidebar (/settings) to customize your white-label identity (App Name, Tagline, Support Email, Brand Color, Company Logo) and configure automated email delivery.'
          ),
          ...makeScreenshotBlock(
            '10_branding_email_settings.png',
            'Figure 10: White-Label Branding & Automated Email Settings page featuring one-click Gmail, SendGrid, and Resend SMTP presets plus the Email Outbox.'
          ),
          bullet('Local Outbox (Sandbox Mode)', 'Enabled out of the box so you can test the entire registration-to-email pipeline safely without external SMTP credentials.'),
          bullet('Live SMTP Delivery', 'Switch to "Live SMTP Delivery", click the Gmail, SendGrid, or Resend preset, enter your credentials, click Save, and verify with "Send Test".'),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.8 Previewing Automated Confirmation Emails'),
          bodyPara(
            'Every confirmation email generated by AttenDesk is logged in the Email Outbox at the bottom of the Settings page. Click "Preview" on any row to inspect the exact HTML email and embedded QR code sent to the attendee.'
          ),
          ...makeScreenshotBlock(
            '11_email_preview_modal.png',
            'Figure 11: Interactive Email Preview modal showing the branded confirmation email with the attendee\'s embedded QR pass and seminar details.'
          ),

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('3.9 Connecting Staff Phones & Tablets via Wi-Fi QR'),
          bodyPara(
            'Running a busy registration desk with multiple volunteers? Click "Connect Staff Phones" in the left sidebar. AttenDesk automatically detects your computer\'s local Wi-Fi IP address and generates a scannable QR code so staff can open the Check-In Scanner on their phones immediately — all synced to the same live database.'
          ),
          ...makeScreenshotBlock(
            '12_connect_staff_phones.png',
            'Figure 12: Connect Staff Phones modal displaying the local Wi-Fi Scanner URL and scannable QR code for check-in staff.'
          ),

          new Paragraph({ children: [new PageBreak()] }),

          // SECTION 4: MOBILE EXPERIENCE
          sectionHeading('4. Mobile Experience (Smartphones & Tablets)'),
          bodyPara(
            'AttenDesk is engineered mobile-first so both attendees registering on their phones and event staff checking in guests at the door get a fast, native-app experience with zero horizontal scrolling.'
          ),
          ...makeScreenshotBlock(
            '13_mobile_home.png',
            'Figure 13: Mobile Public Portal (390px) featuring full-width touch CTAs, live Digital Pass telemetry, and stacked Bento cards.'
          ),
          ...makeScreenshotBlock(
            '14_mobile_dashboard.png',
            'Figure 14: Mobile Organizer Studio featuring 2x2 obsidian KPI cards, one-tap Staff QR access, and a fixed bottom navigation bar (Events, Scanner, Settings, Guide).'
          ),
          ...makeScreenshotBlock(
            '15_mobile_scanner.png',
            'Figure 15: Mobile Check-In Scanner optimized for one-handed phone operation at the registration desk.'
          ),
          bullet('Fixed Mobile Bottom Bar', 'Organizers can switch between Events, Scanner, Settings, and Guide with one thumb tap.'),
          bullet('Mobile Attendee Cards', 'On smartphones, the attendee table automatically converts into touch-friendly cards with one-tap Check-In, QR Pass, and Email buttons.'),

          new Paragraph({ children: [new PageBreak()] }),

          // SECTION 5: DEPLOYMENT & SELLING CHECKLIST
          sectionHeading('5. Production Deployment & Commercialization Checklist'),
          bodyPara(
            'Before selling or deploying AttenDesk for live client events, complete this quick production checklist:'
          ),
          bullet('1. Personalize Branding', 'Run the Setup Wizard (/setup) or visit Branding & Email Settings to apply your (or your client\'s) company name, logo, and color palette.'),
          bullet('2. Update Admin Password', 'Change the default demo password (admin123) and set a strong JWT_SECRET environment variable on your server.'),
          bullet('3. Enable Live SMTP Email', 'Configure Gmail App Password, SendGrid, or Resend in Settings and confirm delivery using the "Send Test" button.'),
          bullet('4. Enable HTTPS for Mobile Cameras', 'When hosting online (Render, Railway, Fly.io, or a VPS with Nginx/Caddy), enable HTTPS — iOS Safari and Android Chrome require HTTPS for camera QR scanning on non-localhost URLs.'),
          bullet('5. Package as a Desktop App (Optional)', 'Use "npm run build:exe" to distribute AttenDesk as a standalone Windows desktop installer for clients who prefer offline/local event check-in.'),

          new Paragraph({ spacing: { before: 200 } }),
          calloutBox(
            'Need Quick Automated Testing?',
            'Run "node scripts/verify-e2e.js" in the project folder anytime to automatically test all 4 workflows (Registration Form, Database & QR PNG creation, Automated Email with embedded QR, and On-Site Check-In with duplicate protection) in seconds.'
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  fs.writeFileSync(OUT_DOCX, buffer);
  console.log(`[OK] Generated ${OUT_DOCX} (${Math.round(buffer.length / 1024)} KB)`);
}

build().catch((err) => {
  console.error('DOCX GENERATION FAILED:', err);
  process.exit(1);
});
