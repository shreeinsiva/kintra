import api, { USE_MOCK } from './api';
import { ENDPOINTS } from './endpoints';
import { mockGetNotifications, mockMarkNotificationRead } from '../mocks/mockNotifications';

export const notificationService = {
  async getNotifications() {
    if (USE_MOCK) {
      return mockGetNotifications();
    }
    const { data } = await api.get(ENDPOINTS.NOTIFICATIONS.LIST);
    return data;
  },

  async markAsRead(id) {
    if (USE_MOCK) {
      return mockMarkNotificationRead(id);
    }
    const { data } = await api.patch(ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
    return data;
  },
};
