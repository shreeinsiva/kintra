import axios from 'axios';

/**
 * Environment flags.
 * - VITE_USE_MOCK defaults to true when unset so the frontend works immediately in Demo mode.
 * - Set VITE_USE_MOCK=false in .env to talk directly to your Express backend.
 */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

/**
 * Optional JWT token storage key (kept ready if you switch from HttpOnly cookies to Bearer JWT).
 * To switch to JWT:
 *   1. Set AUTH_STRATEGY = 'jwt' below
 *   2. Store the returned accessToken via setAuthToken(token) in authService.login
 *   3. Clear it via clearAuthToken() in authService.logout
 */
export const AUTH_STRATEGY = 'cookie'; // 'cookie' | 'jwt'
const JWT_STORAGE_KEY = 'kintra_access_token';

export function getAuthToken() {
  if (AUTH_STRATEGY !== 'jwt') return null;
  try {
    return localStorage.getItem(JWT_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  if (AUTH_STRATEGY !== 'jwt' || !token) return;
  try {
    localStorage.setItem(JWT_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota errors
  }
}

export function clearAuthToken() {
  try {
    localStorage.removeItem(JWT_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Global 401 event channel so AuthContext can react to expired sessions cleanly.
 */
export const UNAUTHORIZED_EVENT = 'kintra:unauthorized';

export function emitUnauthorized(detail = {}) {
  window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail }));
}

/**
 * Standardized API error object returned from all services (both mock and real).
 */
export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', fieldErrors = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function normalizeApiError(error) {
  if (error instanceof ApiError) {
    return error;
  }

  if (axios.isAxiosError(error)) {
    const status = error.response?.status || 0;
    const data = error.response?.data;
    const message =
      data?.message ||
      data?.error ||
      (status === 0
        ? `Unable to reach the backend at ${API_BASE_URL}. Ensure your Express server is running or enable VITE_USE_MOCK=true.`
        : status === 401
          ? 'Your session has expired. Please sign in again.'
          : status === 403
            ? 'You do not have permission to perform this action.'
            : status === 404
              ? 'Requested endpoint was not found on the backend.'
              : 'Something went wrong while communicating with the server.');

    return new ApiError(message, {
      status,
      code: data?.code || (status === 0 ? 'NETWORK_ERROR' : `HTTP_${status}`),
      fieldErrors: data?.errors || data?.fieldErrors || null,
    });
  }

  return new ApiError(error?.message || 'An unexpected error occurred.');
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Sends HttpOnly auth cookies by default
  timeout: 15000,
  headers: {
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    const requestUrl = error.config?.url || '';
    const isAuthCheck =
      requestUrl.includes('/api/auth/login') ||
      requestUrl.includes('/api/auth/register') ||
      requestUrl.includes('/api/auth/me');

    if (normalized.status === 401 && !isAuthCheck) {
      clearAuthToken();
      emitUnauthorized({ message: normalized.message, url: requestUrl });
    }

    return Promise.reject(normalized);
  }
);

export default api;
