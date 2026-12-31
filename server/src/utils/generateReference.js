import crypto from 'node:crypto';

export default function generateReference(prefix = 'CR') {
  return `${prefix}-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}
