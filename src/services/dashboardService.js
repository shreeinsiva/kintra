import api, { USE_MOCK } from './api';
import { ENDPOINTS } from './endpoints';
import {
  mockGetDashboardActivity,
  mockGetDashboardSessions,
  mockGetDashboardStats,
  mockGetRegistrations,
} from '../mocks/mockDashboard';

export const dashboardService = {
  async getStats() {
    if (USE_MOCK) {
      return mockGetDashboardStats();
    }
    const { data } = await api.get(ENDPOINTS.DASHBOARD.STATS);
    return data;
  },

  async getRegistrations(params = {}) {
    if (USE_MOCK) {
      return mockGetRegistrations(params);
    }
    const { data } = await api.get(ENDPOINTS.DASHBOARD.REGISTRATIONS, { params });
    return data;
  },

  async getActivity(params = {}) {
    if (USE_MOCK) {
      return mockGetDashboardActivity(params);
    }
    const { data } = await api.get(ENDPOINTS.DASHBOARD.ACTIVITY, { params });
    return data;
  },

  async getSessions(params = {}) {
    if (USE_MOCK) {
      return mockGetDashboardSessions(params);
    }
    const { data } = await api.get(ENDPOINTS.DASHBOARD.SESSIONS, { params });
    return data;
  },
};
