/**
 * Centralized API endpoint definitions.
 * Every service imports paths from here so changing backend routes requires one edit.
 */

export const ENDPOINTS = {
  AUTH: {
    REGISTER: '/api/auth/register',
    LOGIN: '/api/auth/login',
    LOGOUT: '/api/auth/logout',
    ME: '/api/auth/me',
    UPDATE_PROFILE: '/api/auth/me',
    CHANGE_PASSWORD: '/api/auth/password',
  },
  DASHBOARD: {
    STATS: '/api/dashboard/stats',
    REGISTRATIONS: '/api/dashboard/registrations',
    ACTIVITY: '/api/dashboard/activity',
    SESSIONS: '/api/dashboard/sessions',
  },
  EMPLOYEES: {
    LIST: '/api/employees',
    DETAIL: (id) => `/api/employees/${id}`,
    ACTIVITY: (id) => `/api/employees/${id}/activity`,
  },
  POSTS: {
    LIST: '/api/posts',
    CREATE: '/api/posts',
    DETAIL: (id) => `/api/posts/${id}`,
    LIKE: (id) => `/api/posts/${id}/like`,
    COMMENTS: (id) => `/api/posts/${id}/comments`,
  },
  COMMENTS: {
    DETAIL: (id) => `/api/comments/${id}`,
  },
  NOTIFICATIONS: {
    LIST: '/api/notifications',
    MARK_READ: (id) => `/api/notifications/${id}/read`,
  },
};
