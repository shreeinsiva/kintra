import api, { ApiError, USE_MOCK, setAuthToken, clearAuthToken } from './api';
import { ENDPOINTS } from './endpoints';
import {
  mockChangePassword,
  mockGetMe,
  mockLogin,
  mockLogout,
  mockRegister,
  mockUpdateProfile,
} from '../mocks/mockAuth';
import { buildRegisterPayload } from '../utils/validation';

/**
 * Auth Service — identical API in both mock mode (VITE_USE_MOCK=true)
 * and real backend mode (VITE_USE_MOCK=false).
 */
export const authService = {
  /**
   * Registers a new employee account.
   * Sends ONLY { name, email, password } (never confirmPassword).
   * When an optional avatarFile is selected, sends multipart/form-data containing
   * name, email, password, and avatar.
   */
  async register({ name, email, password, avatarFile = null }) {
    const cleanPayload = buildRegisterPayload({ name, email, password });

    if (USE_MOCK) {
      return mockRegister({ ...cleanPayload, avatarFile });
    }

    if (avatarFile) {
      const formData = new FormData();
      formData.append('name', cleanPayload.name);
      formData.append('email', cleanPayload.email);
      formData.append('password', cleanPayload.password);
      formData.append('avatar', avatarFile);

      const { data } = await api.post(ENDPOINTS.AUTH.REGISTER, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return data;
    }

    const { data } = await api.post(ENDPOINTS.AUTH.REGISTER, cleanPayload);
    return data;
  },

  /**
   * Authenticates an employee and starts a session.
   */
  async login({ email, password, rememberMe = true }) {
    const credentials = {
      email: String(email || '').trim().toLowerCase(),
      password: String(password || ''),
      rememberMe: Boolean(rememberMe),
    };

    if (USE_MOCK) {
      return mockLogin(credentials);
    }

    const { data } = await api.post(ENDPOINTS.AUTH.LOGIN, credentials);
    if (data?.token) {
      setAuthToken(data.token);
    }
    return data;
  },

  /**
   * Ends the current authenticated session.
   */
  async logout() {
    if (USE_MOCK) {
      return mockLogout();
    }

    try {
      const { data } = await api.post(ENDPOINTS.AUTH.LOGOUT);
      return data;
    } finally {
      clearAuthToken();
    }
  },

  /**
   * Fetches the currently authenticated employee from session cookie / JWT.
   */
  async getMe() {
    if (USE_MOCK) {
      return mockGetMe();
    }

    const { data } = await api.get(ENDPOINTS.AUTH.ME);
    return data;
  },

  /**
   * Updates the authenticated user's profile fields (and optional avatar).
   * In real mode, translates a missing 404/405 endpoint into a clear backend-required message.
   */
  async updateProfile({ name, title, department, bio, avatarFile = null, removeAvatar = false }) {
    if (USE_MOCK) {
      return mockUpdateProfile({ name, title, department, bio, avatarFile, removeAvatar });
    }

    try {
      if (avatarFile) {
        const formData = new FormData();
        formData.append('name', String(name || '').trim());
        formData.append('title', String(title || '').trim());
        formData.append('department', String(department || '').trim());
        formData.append('bio', String(bio || '').trim());
        formData.append('avatar', avatarFile);

        const { data } = await api.patch(ENDPOINTS.AUTH.UPDATE_PROFILE, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        return data;
      }

      const { data } = await api.patch(ENDPOINTS.AUTH.UPDATE_PROFILE, {
        name: String(name || '').trim(),
        title: String(title || '').trim(),
        department: String(department || '').trim(),
        bio: String(bio || '').trim(),
        removeAvatar: Boolean(removeAvatar),
      });
      return data;
    } catch (err) {
      if (err?.status === 404 || err?.status === 405) {
        throw new ApiError(
          `Needs backend endpoint: implement PATCH ${ENDPOINTS.AUTH.UPDATE_PROFILE} on your Express API to persist profile edits.`,
          { status: err.status, code: 'NEEDS_BACKEND' }
        );
      }
      throw err;
    }
  },

  /**
   * Changes the authenticated user's password.
   * Sends ONLY { currentPassword, newPassword } (never confirmPassword).
   */
  async changePassword({ currentPassword, newPassword }) {
    if (USE_MOCK) {
      return mockChangePassword({ currentPassword, newPassword });
    }

    try {
      const { data } = await api.patch(ENDPOINTS.AUTH.CHANGE_PASSWORD, {
        currentPassword: String(currentPassword || ''),
        newPassword: String(newPassword || ''),
      });
      return data;
    } catch (err) {
      if (err?.status === 404 || err?.status === 405) {
        throw new ApiError(
          `Needs backend endpoint: implement PATCH ${ENDPOINTS.AUTH.CHANGE_PASSWORD} on your Express API to support password changes.`,
          { status: err.status, code: 'NEEDS_BACKEND' }
        );
      }
      throw err;
    }
  },
};

