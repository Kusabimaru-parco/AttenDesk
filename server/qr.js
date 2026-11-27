const crypto = require('node:crypto');
const path = require('node:path');
const QRCode = require('qrcode');
const { QR_DIR } = require('./db');

function generateTicketCode(prefix = 'AD') {
  const year = new Date().getFullYear();
  const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const part2 = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${year}-${part1}-${part2}`;
}

async function createTicketQRCode(ticketCode) {
  const filename = `${ticketCode}.png`;
  const filePath = path.join(QR_DIR, filename);

  const options = {
    errorCorrectionLevel: 'H',
    type: 'png',
    width: 420,
    margin: 2,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  };

  await QRCode.toFile(filePath, ticketCode, options);
  const dataUrl = await QRCode.toDataURL(ticketCode, options);

  return {
    filename,
    filePath,
    qrUrl: `/qrcodes/${filename}`,
    dataUrl,
  };
}

module.exports = {
  generateTicketCode,
  createTicketQRCode,
};
