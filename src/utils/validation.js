/**
 * Pure validation and password strength utilities for Auth & Forms.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(email) {
  const value = String(email || '').trim();
  if (!value) return 'Email address is required.';
  if (!EMAIL_REGEX.test(value)) return 'Enter a valid work email address.';
  return '';
}

export function validateFullName(name) {
  const value = String(name || '').trim();
  if (!value) return 'Full name is required.';
  if (value.length < 2) return 'Full name must be at least 2 characters.';
  if (value.length > 80) return 'Full name must be under 80 characters.';
  return '';
}

/**
 * Computes password strength score (0-4), label, level key, and missing hint.
 */
export function evaluatePasswordStrength(password) {
  const value = String(password || '');
  if (!value) {
    return {
      score: 0,
      level: 'empty',
      label: '',
      checks: {
        length: false,
        uppercase: false,
        lowercase: false,
        number: false,
        symbol: false,
      },
      tip: 'Use at least 8 characters with letters and numbers.',
    };
  }

  const checks = {
    length: value.length >= 8,
    uppercase: /[A-Z]/.test(value),
    lowercase: /[a-z]/.test(value),
    number: /\d/.test(value),
    symbol: /[^A-Za-z0-9]/.test(value),
  };

  let rawPoints = 0;
  if (checks.length) rawPoints += 1;
  if (value.length >= 12) rawPoints += 1;
  if (checks.uppercase && checks.lowercase) rawPoints += 1;
  if (checks.number) rawPoints += 1;
  if (checks.symbol) rawPoints += 1;

  // Map 0..5 points into 1..4 visual bars
  let score = 1;
  if (rawPoints >= 4) score = 4;
  else if (rawPoints >= 3) score = 3;
  else if (rawPoints >= 2) score = 2;
  else score = 1;

  // Never allow "Strong" or "Good" if shorter than 8 characters
  if (!checks.length && score > 1) {
    score = 1;
  }

  const metaByScore = {
    1: { level: 'weak', label: 'Weak' },
    2: { level: 'fair', label: 'Fair' },
    3: { level: 'good', label: 'Good' },
    4: { level: 'strong', label: 'Strong' },
  };

  let tip = 'Great password strength.';
  if (!checks.length) tip = 'Add at least 8 characters.';
  else if (!checks.uppercase || !checks.lowercase) tip = 'Mix uppercase and lowercase letters.';
  else if (!checks.number) tip = 'Include at least one number.';
  else if (!checks.symbol) tip = 'Add a special symbol (!@#$) to make it strong.';
  else if (value.length < 12) tip = 'Use 12+ characters for maximum strength.';

  return {
    score,
    level: metaByScore[score].level,
    label: metaByScore[score].label,
    checks,
    tip,
  };
}

export function validatePassword(password, { requireStrong = false } = {}) {
  const value = String(password || '');
  if (!value) return 'Password is required.';
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (requireStrong) {
    const { checks } = evaluatePasswordStrength(value);
    if (!checks.uppercase || !checks.lowercase || !checks.number) {
      return 'Include uppercase, lowercase, and at least one number.';
    }
  }
  return '';
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword) return 'Please confirm your password.';
  if (password !== confirmPassword) return 'Passwords do not match.';
  return '';
}

export function validateAvatarFile(file) {
  if (!file) return '';
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return 'Profile picture must be a JPG, PNG, WebP, or GIF image.';
  }
  const maxBytes = 5 * 1024 * 1024; // 5 MB
  if (file.size > maxBytes) {
    return 'Profile picture must be smaller than 5 MB.';
  }
  return '';
}

export function validateRegisterForm(values) {
  const errors = {};
  const nameErr = validateFullName(values.name);
  const emailErr = validateEmail(values.email);
  const passwordErr = validatePassword(values.password, { requireStrong: true });
  const confirmErr = validateConfirmPassword(values.password, values.confirmPassword);
  const avatarErr = validateAvatarFile(values.avatarFile);

  if (nameErr) errors.name = nameErr;
  if (emailErr) errors.email = emailErr;
  if (passwordErr) errors.password = passwordErr;
  if (confirmErr) errors.confirmPassword = confirmErr;
  if (avatarErr) errors.avatar = avatarErr;

  return errors;
}

export function validateLoginForm(values) {
  const errors = {};
  const emailErr = validateEmail(values.email);
  if (emailErr) errors.email = emailErr;
  if (!values.password) errors.password = 'Password is required.';
  return errors;
}

/**
 * Strictly constructs the outgoing registration payload.
 * Guarantees confirmPassword is NEVER sent to the backend.
 */
export function buildRegisterPayload(formValues) {
  return {
    name: String(formValues.name || '').trim(),
    email: String(formValues.email || '').trim().toLowerCase(),
    password: String(formValues.password || ''),
  };
}
