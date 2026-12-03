import { simulateDelay } from './mockAuth';
import {
  INITIAL_MOCK_USERS,
  MOCK_CHART_SERIES,
  MOCK_RECENT_ACTIVITY,
} from './mockData';
import { filterTimeSeriesByDateRange } from '../utils/tableHelpers';

const USERS_KEY = 'kintra_mock_users_v1';

export function getMockUsersSnapshot() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_MOCK_USERS));
      return [...INITIAL_MOCK_USERS];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length < INITIAL_MOCK_USERS.length) {
      // Merge any custom registered users from Phase 1 with our expanded Phase 2 seed roster
      const existingIds = new Set(INITIAL_MOCK_USERS.map((u) => u.email.toLowerCase()));
      const customUsers = Array.isArray(parsed)
        ? parsed.filter((u) => !existingIds.has(String(u.email || '').toLowerCase()))
        : [];
      const merged = [...customUsers, ...INITIAL_MOCK_USERS];
      localStorage.setItem(USERS_KEY, JSON.stringify(merged));
      return merged;
    }
    return parsed;
  } catch {
    return [...INITIAL_MOCK_USERS];
  }
}

export async function mockGetDashboardStats() {
  await simulateDelay(280);
  const users = getMockUsersSnapshot();
  const onlineCount = users.filter((u) => u.status === 'online').length;
  const totalPosts = users.reduce((sum, u) => sum + Number(u.postsCount || 0), 0);

  return {
    totalUsers: {
      value: users.length + 114,
      changePercent: 8.4,
      description: 'Registered workspace accounts',
    },
    currentlyActiveUsers: {
      value: onlineCount + 26,
      changePercent: 14.2,
      description: 'Active in the last 15 minutes',
    },
    loggedInToday: {
      value: 91,
      changePercent: 6.8,
      description: 'Unique sign-ins since midnight',
    },
    newUsersToday: {
      value: 7,
      changePercent: 16.7,
      description: 'New accounts created today',
    },
    totalPosts: {
      value: totalPosts + 240,
      changePercent: 11.3,
      description: 'Published updates in the feed',
    },
    totalComments: {
      value: 1284,
      changePercent: 9.5,
      description: 'Replies across team discussions',
    },
    averageSessionDuration: {
      valueSeconds: 3420, // 57m computed from backend session logs
      changePercent: 4.1,
      description: 'Mean duration per active session',
    },
    activeSessions: {
      value: onlineCount + 33,
      changePercent: -2.4,
      description: 'Open authenticated browser sessions',
    },
  };
}

export async function mockGetRegistrations({ period = 'daily', startDate = '', endDate = '' } = {}) {
  await simulateDelay(260);
  const raw = MOCK_CHART_SERIES[period] || MOCK_CHART_SERIES.daily;
  const filtered = filterTimeSeriesByDateRange(raw, startDate, endDate);

  return {
    period,
    series: filtered.map((item) => ({
      label: item.label,
      isoDate: item.isoDate,
      registrations: item.registrations,
    })),
  };
}

export async function mockGetDashboardActivity({ period = 'daily', startDate = '', endDate = '' } = {}) {
  await simulateDelay(280);
  const raw = MOCK_CHART_SERIES[period] || MOCK_CHART_SERIES.daily;
  const filtered = filterTimeSeriesByDateRange(raw, startDate, endDate);

  return {
    period,
    series: filtered.map((item) => ({
      label: item.label,
      isoDate: item.isoDate,
      activeUsers: item.activeUsers,
      logins: item.logins,
      likes: item.likes,
      comments: item.comments,
    })),
    recentActivity: MOCK_RECENT_ACTIVITY,
  };
}

export async function mockGetDashboardSessions({ status = 'all' } = {}) {
  await simulateDelay(250);
  const users = getMockUsersSnapshot();

  const sessions = users
    .map((u) => ({
      id: `sess_${u.id}`,
      userId: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      department: u.department || 'General',
      avatarUrl: u.avatarUrl || '',
      status: u.status || 'offline',
      loginAt: u.lastLoginAt,
      lastActiveAt: u.lastActiveAt,
      endedAt: u.status === 'offline' ? u.lastActiveAt : null,
    }))
    .filter((s) => (status === 'all' ? true : s.status === status))
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'online' ? -1 : 1;
      return new Date(b.lastActiveAt || 0).getTime() - new Date(a.lastActiveAt || 0).getTime();
    });

  return {
    sessions,
    summary: {
      online: users.filter((u) => u.status === 'online').length,
      offline: users.filter((u) => u.status !== 'online').length,
      total: users.length,
    },
  };
}
