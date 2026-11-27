const fs = require('node:fs');
const path = require('node:path');
const nodemailer = require('nodemailer');
const { db, QR_DIR, getAllSettings } = require('./db');

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildTicketEmailHtml({ attendee, event, settings, qrImageSrc }) {
  const brandColor = event.brand_color || settings.brand_color || '#4f46e5';
  const brandName = settings.brand_name || 'AttenDesk';

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Your Seminar Ticket - ${escapeHtml(event.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 10px 25px rgba(15,23,42,0.08);">
          <tr>
            <td style="background:${brandColor};padding:28px 32px;color:#ffffff;">
              <div style="font-size:12px;letter-spacing:1.4px;text-transform:uppercase;opacity:0.85;font-weight:600;">${escapeHtml(brandName)} Digital Pass</div>
              <h1 style="margin:8px 0 0;font-size:24px;line-height:1.3;font-weight:700;">${escapeHtml(event.title)}</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="margin:0 0 16px;font-size:16px;color:#0f172a;">Hi <strong>${escapeHtml(attendee.full_name)}</strong>,</p>
              <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#475569;">
                Your registration is confirmed! Please present the QR code below at the registration desk on event day for fast check-in.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;margin-bottom:24px;">
                <tr>
                  <td align="center" style="padding:24px;">
                    <img src="${qrImageSrc}" alt="Ticket QR Code" width="220" height="220" style="display:block;border-radius:8px;border:1px solid #e2e8f0;background:#ffffff;padding:8px;" />
                    <div style="margin-top:14px;font-family:monospace;font-size:18px;font-weight:700;letter-spacing:1.5px;color:#0f172a;">
                      ${escapeHtml(attendee.ticket_code)}
                    </div>
                    <div style="margin-top:4px;font-size:12px;color:#64748b;">
                      ${escapeHtml(attendee.ticket_type || 'General Admission')}
                    </div>
                  </td>
                </tr>
              </table>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font-size:14px;color:#334155;">
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#64748b;width:140px;">Date</td>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(event.event_date)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Time</td>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(event.event_time)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Venue</td>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(event.venue)}</td>
                </tr>
                <tr>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Attendee</td>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(attendee.full_name)}</td>
                </tr>
                ${
                  attendee.organization
                    ? `<tr>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;color:#64748b;">Organization</td>
                  <td style="padding:8px 0;border-bottom:1px solid #e2e8f0;font-weight:600;color:#0f172a;">${escapeHtml(attendee.organization)}</td>
                </tr>`
                    : ''
                }
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:20px 32px;text-align:center;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
              Organized by ${escapeHtml(event.organizer_name || brandName)} &middot; Need help? Contact ${escapeHtml(settings.support_email || 'support@attendesk.app')}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function createTransporter(settings) {
  return nodemailer.createTransport({
    host: settings.smtp_host,
    port: Number(settings.smtp_port || 587),
    secure: String(settings.smtp_secure) === 'true',
    auth: settings.smtp_user
      ? {
          user: settings.smtp_user,
          pass: settings.smtp_pass,
        }
      : undefined,
  });
}

async function sendTicketEmail({ attendee, event, qrDataUrl }) {
  const settings = getAllSettings();
  const subject = `Your Ticket & QR Pass: ${event.title} (${attendee.ticket_code})`;
  const qrFilePath = path.join(QR_DIR, attendee.qr_filename);

  let previewSrc = qrDataUrl;
  if (!previewSrc && fs.existsSync(qrFilePath)) {
    const b64 = fs.readFileSync(qrFilePath).toString('base64');
    previewSrc = `data:image/png;base64,${b64}`;
  }

  const previewHtml = buildTicketEmailHtml({
    attendee,
    event,
    settings,
    qrImageSrc: previewSrc || '',
  });

  const isSmtp = settings.email_mode === 'smtp' && Boolean(settings.smtp_host);

  if (!isSmtp) {
    db.prepare(
      `INSERT INTO email_logs (attendee_id, event_id, recipient_email, subject, html_body, status, mode)
       VALUES (?, ?, ?, ?, ?, ?, 'local')`
    ).run(attendee.id, event.id, attendee.email, subject, previewHtml, 'delivered_sandbox');

    db.prepare('UPDATE attendees SET email_status = ? WHERE id = ?').run('delivered_sandbox', attendee.id);

    return {
      ok: true,
      mode: 'local',
      status: 'delivered_sandbox',
      message: 'Delivered to local Email Outbox (configure SMTP in Settings for live inbox delivery).',
    };
  }

  try {
    const transporter = createTransporter(settings);
    const smtpHtml = buildTicketEmailHtml({
      attendee,
      event,
      settings,
      qrImageSrc: 'cid:ticket-qr@passflow',
    });

    await transporter.sendMail({
      from: settings.smtp_from || settings.smtp_user,
      to: attendee.email,
      subject,
      html: smtpHtml,
      attachments: fs.existsSync(qrFilePath)
        ? [
            {
              filename: `${attendee.ticket_code}.png`,
              path: qrFilePath,
              cid: 'ticket-qr@passflow',
            },
          ]
        : [],
    });

    db.prepare(
      `INSERT INTO email_logs (attendee_id, event_id, recipient_email, subject, html_body, status, mode)
       VALUES (?, ?, ?, ?, ?, ?, 'smtp')`
    ).run(attendee.id, event.id, attendee.email, subject, previewHtml, 'sent');

    db.prepare('UPDATE attendees SET email_status = ? WHERE id = ?').run('sent', attendee.id);

    return {
      ok: true,
      mode: 'smtp',
      status: 'sent',
      message: `Confirmation email sent to ${attendee.email}`,
    };
  } catch (err) {
    db.prepare(
      `INSERT INTO email_logs (attendee_id, event_id, recipient_email, subject, html_body, status, error_message, mode)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'smtp')`
    ).run(attendee.id, event.id, attendee.email, subject, previewHtml, 'failed', err.message);

    db.prepare('UPDATE attendees SET email_status = ? WHERE id = ?').run('failed', attendee.id);

    return {
      ok: false,
      mode: 'smtp',
      status: 'failed',
      error: err.message,
    };
  }
}

async function sendTestEmail(toEmail) {
  const settings = getAllSettings();
  const subject = `${settings.brand_name || 'AttenDesk'} — SMTP Test Email`;
  const html = `<div style="font-family:sans-serif;padding:24px;"><h2>SMTP Connection Verified</h2><p>Your ${escapeHtml(
    settings.brand_name || 'AttenDesk'
  )} automated email delivery is working properly.</p></div>`;

  if (settings.email_mode !== 'smtp' || !settings.smtp_host) {
    db.prepare(
      `INSERT INTO email_logs (recipient_email, subject, html_body, status, mode)
       VALUES (?, ?, ?, 'delivered_sandbox', 'local')`
    ).run(toEmail, subject, html);
    return {
      ok: true,
      mode: 'local',
      message: 'Sandbox test email logged in Email Outbox. Switch Email Mode to SMTP to send to a real inbox.',
    };
  }

  const transporter = createTransporter(settings);
  await transporter.sendMail({
    from: settings.smtp_from || settings.smtp_user,
    to: toEmail,
    subject,
    html,
  });

  db.prepare(
    `INSERT INTO email_logs (recipient_email, subject, html_body, status, mode)
     VALUES (?, ?, ?, 'sent', 'smtp')`
  ).run(toEmail, subject, html);

  return {
    ok: true,
    mode: 'smtp',
    message: `Test email sent to ${toEmail}`,
  };
}

module.exports = {
  sendTicketEmail,
  sendTestEmail,
};
