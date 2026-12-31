import Notification from '../models/Notification.js';

export async function createNotification({ recipient, title, message, type, relatedItem, session }) {
  const [notification] = await Notification.create([{
    recipient,
    title,
    message,
    type,
    relatedItem,
  }], session ? { session } : undefined);
  return notification;
}

export async function createNotifications(recipients, payload) {
  const uniqueRecipients = [...new Set(recipients.filter(Boolean).map((id) => id.toString()))];
  if (!uniqueRecipients.length) return [];
  return Notification.insertMany(uniqueRecipients.map((recipient) => ({ ...payload, recipient })));
}
