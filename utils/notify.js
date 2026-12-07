import Notification from '../models/Notification.js';

export async function notify({ recipientId, actor, type, message }) {
  if (String(recipientId) === String(actor._id)) return;
  await Notification.create({ recipientId, actorName: actor.name, type, message });
}