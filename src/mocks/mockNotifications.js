import { simulateDelay } from './mockAuth';
import { INITIAL_MOCK_NOTIFICATIONS } from './mockData';

const NOTIF_KEY = 'kintra_mock_notifications_v1';

function readNotifications() {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    if (!raw) {
      localStorage.setItem(NOTIF_KEY, JSON.stringify(INITIAL_MOCK_NOTIFICATIONS));
      return [...INITIAL_MOCK_NOTIFICATIONS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...INITIAL_MOCK_NOTIFICATIONS];
  } catch {
    return [...INITIAL_MOCK_NOTIFICATIONS];
  }
}

function writeNotifications(items) {
  try {
    localStorage.setItem(NOTIF_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage errors
  }
}

export async function mockGetNotifications() {
  await simulateDelay(180);
  const notifications = readNotifications();
  const unreadCount = notifications.filter((n) => !n.read).length;
  return { notifications, unreadCount };
}

export async function mockMarkNotificationRead(id) {
  await simulateDelay(140);
  const notifications = readNotifications().map((item) =>
    item.id === id ? { ...item, read: true } : item
  );
  writeNotifications(notifications);
  const updated = notifications.find((n) => n.id === id) || null;
  const unreadCount = notifications.filter((n) => !n.read).length;
  return { notification: updated, unreadCount };
}
