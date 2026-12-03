import { ApiError } from '../services/api';
import { INITIAL_MOCK_USERS } from './mockData';

const USERS_KEY = 'kintra_mock_users_v1';
const SESSION_KEY = 'kintra_mock_session_v1';

export function simulateDelay(ms = 340) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readStoredUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) {
      localStorage.setItem(USERS_KEY, JSON.stringify(INITIAL_MOCK_USERS));
      return [...INITIAL_MOCK_USERS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...INITIAL_MOCK_USERS];
  } catch {
    return [...INITIAL_MOCK_USERS];
  }
}

function writeStoredUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota errors
  }
}

function readSessionStorage() {
  try {
    const persistent = localStorage.getItem(SESSION_KEY);
    if (persistent) return JSON.parse(persistent);
    const temporary = sessionStorage.getItem(SESSION_KEY);
    if (temporary) return JSON.parse(temporary);
    return null;
  } catch {
    return null;
  }
}

function writeSessionStorage(session, rememberMe) {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (!session) return;
    const serialized = JSON.stringify(session);
    if (rememberMe) {
      localStorage.setItem(SESSION_KEY, serialized);
    } else {
      sessionStorage.setItem(SESSION_KEY, serialized);
    }
  } catch {
    // Ignore storage errors
  }
}

function sanitizeUser(user) {
  if (!user) return null;
  const { password: _omitted, ...safeUser } = user;
  return safeUser;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve) => {
    if (!file || typeof FileReader === 'undefined') {
      resolve('');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export async function mockRegister({ name, email, password, avatarFile = null }) {
  await simulateDelay(450);

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const users = readStoredUsers();

  const existing = users.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (existing) {
    throw new ApiError('An account with this email already exists.', {
      status: 409,
      code: 'EMAIL_TAKEN',
      fieldErrors: { email: 'This email is already registered.' },
    });
  }

  const avatarUrl = avatarFile ? await readFileAsDataUrl(avatarFile) : '';
  const nowIso = new Date().toISOString();

  const newUser = {
    id: `emp_${Date.now()}`,
    name: String(name || '').trim(),
    email: normalizedEmail,
    password: String(password || ''),
    role: 'Employee',
    department: 'General',
    title: 'Team Member',
    bio: '',
    avatarUrl,
    status: 'offline',
    createdAt: nowIso,
    lastLoginAt: null,
    lastActiveAt: null,
    totalLoginSeconds: 0,
  };

  writeStoredUsers([newUser, ...users]);

  return {
    message: 'Account created successfully.',
    user: sanitizeUser(newUser),
  };
}

export async function mockLogin({ email, password, rememberMe = true }) {
  await simulateDelay(420);

  const normalizedEmail = String(email || '').trim().toLowerCase();
  const users = readStoredUsers();
  const matchIndex = users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);

  if (matchIndex === -1 || users[matchIndex].password !== password) {
    throw new ApiError('Invalid email or password. Please check your credentials and try again.', {
      status: 401,
      code: 'INVALID_CREDENTIALS',
    });
  }

  const nowIso = new Date().toISOString();
  const updatedUser = {
    ...users[matchIndex],
    status: 'online',
    lastLoginAt: nowIso,
    lastActiveAt: nowIso,
  };

  users[matchIndex] = updatedUser;
  writeStoredUsers(users);
  writeSessionStorage({ userId: updatedUser.id, loginAt: nowIso }, rememberMe);

  return {
    message: 'Signed in successfully.',
    user: sanitizeUser(updatedUser),
  };
}

export async function mockLogout() {
  await simulateDelay(220);

  const session = readSessionStorage();
  if (session?.userId) {
    const users = readStoredUsers();
    const idx = users.findIndex((u) => u.id === session.userId);
    if (idx !== -1) {
      users[idx] = {
        ...users[idx],
        status: 'offline',
        lastActiveAt: new Date().toISOString(),
      };
      writeStoredUsers(users);
    }
  }

  writeSessionStorage(null, true);
  return { message: 'Signed out successfully.' };
}

export async function mockGetMe() {
  await simulateDelay(200);

  const session = readSessionStorage();
  if (!session?.userId) {
    throw new ApiError('Not authenticated.', {
      status: 401,
      code: 'UNAUTHENTICATED',
    });
  }

  const users = readStoredUsers();
  const found = users.find((u) => u.id === session.userId);
  if (!found) {
    writeSessionStorage(null, true);
    throw new ApiError('Session user not found.', {
      status: 401,
      code: 'UNAUTHENTICATED',
    });
  }

  return {
    user: sanitizeUser(found),
  };
}

export async function mockUpdateProfile({
  name,
  title,
  department,
  bio,
  avatarFile = null,
  removeAvatar = false,
}) {
  await simulateDelay(320);

  const session = readSessionStorage();
  if (!session?.userId) {
    throw new ApiError('Not authenticated.', {
      status: 401,
      code: 'UNAUTHENTICATED',
    });
  }

  const users = readStoredUsers();
  const idx = users.findIndex((u) => u.id === session.userId);
  if (idx === -1) {
    throw new ApiError('User account not found.', {
      status: 404,
      code: 'USER_NOT_FOUND',
    });
  }

  const current = users[idx];
  let nextAvatarUrl = current.avatarUrl || '';
  if (removeAvatar) {
    nextAvatarUrl = '';
  } else if (avatarFile) {
    nextAvatarUrl = await readFileAsDataUrl(avatarFile);
  }

  const trimmedName = typeof name === 'string' ? name.trim() : current.name;
  if (!trimmedName || trimmedName.length < 2) {
    throw new ApiError('Full name must be at least 2 characters.', {
      status: 400,
      code: 'VALIDATION_ERROR',
      fieldErrors: { name: 'Full name must be at least 2 characters.' },
    });
  }

  const updated = {
    ...current,
    name: trimmedName,
    title: typeof title === 'string' ? title.trim() : current.title,
    department: typeof department === 'string' ? department.trim() || 'General' : current.department,
    bio: typeof bio === 'string' ? bio.trim() : current.bio,
    avatarUrl: nextAvatarUrl,
  };

  users[idx] = updated;
  writeStoredUsers(users);

  return {
    message: 'Profile updated successfully.',
    user: sanitizeUser(updated),
  };
}

export async function mockChangePassword({ currentPassword, newPassword }) {
  await simulateDelay(380);

  const session = readSessionStorage();
  if (!session?.userId) {
    throw new ApiError('Not authenticated.', {
      status: 401,
      code: 'UNAUTHENTICATED',
    });
  }

  const users = readStoredUsers();
  const idx = users.findIndex((u) => u.id === session.userId);
  if (idx === -1) {
    throw new ApiError('User account not found.', {
      status: 404,
      code: 'USER_NOT_FOUND',
    });
  }

  if (users[idx].password !== String(currentPassword || '')) {
    throw new ApiError('Current password is incorrect.', {
      status: 400,
      code: 'INVALID_CURRENT_PASSWORD',
      fieldErrors: { currentPassword: 'Your current password does not match.' },
    });
  }

  if (String(newPassword || '').length < 8) {
    throw new ApiError('New password must be at least 8 characters.', {
      status: 400,
      code: 'WEAK_PASSWORD',
      fieldErrors: { newPassword: 'New password must be at least 8 characters.' },
    });
  }

  if (String(newPassword) === String(currentPassword)) {
    throw new ApiError('New password must differ from your current password.', {
      status: 400,
      code: 'SAME_PASSWORD',
      fieldErrors: { newPassword: 'Choose a password you are not currently using.' },
    });
  }

  users[idx] = {
    ...users[idx],
    password: String(newPassword),
  };
  writeStoredUsers(users);

  return {
    message: 'Password updated successfully.',
  };
}

