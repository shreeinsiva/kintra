import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateEmail,
  validateFullName,
  evaluatePasswordStrength,
  validateRegisterForm,
  validateLoginForm,
  buildRegisterPayload,
} from './validation.js';

test('validateEmail accepts valid work emails and rejects malformed ones', () => {
  assert.equal(validateEmail('elena.vance@kintra.io'), '');
  assert.notEqual(validateEmail(''), '');
  assert.notEqual(validateEmail('not-an-email'), '');
  assert.notEqual(validateEmail('name@domain'), '');
});

test('validateFullName enforces non-empty minimum length', () => {
  assert.equal(validateFullName('Elena Vance'), '');
  assert.notEqual(validateFullName('   '), '');
  assert.notEqual(validateFullName('A'), '');
});

test('evaluatePasswordStrength progresses from weak to strong', () => {
  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('abc123').level, 'weak');
  assert.equal(evaluatePasswordStrength('password12').level, 'fair');
  assert.equal(evaluatePasswordStrength('Password12').level, 'good');
  assert.equal(evaluatePasswordStrength('StrongPass12!').level, 'strong');
});

test('validateRegisterForm catches mismatched passwords and missing fields', () => {
  const emptyErrors = validateRegisterForm({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  assert.ok(emptyErrors.name);
  assert.ok(emptyErrors.email);
  assert.ok(emptyErrors.password);
  assert.ok(emptyErrors.confirmPassword);

  const mismatchErrors = validateRegisterForm({
    name: 'Elena Vance',
    email: 'elena@kintra.io',
    password: 'Password123!',
    confirmPassword: 'Password123?',
  });
  assert.equal(mismatchErrors.name, undefined);
  assert.equal(mismatchErrors.email, undefined);
  assert.equal(mismatchErrors.password, undefined);
  assert.equal(mismatchErrors.confirmPassword, 'Passwords do not match.');
});

test('buildRegisterPayload sends ONLY {name, email, password} and never confirmPassword', () => {
  const payload = buildRegisterPayload({
    name: '  Elena Vance  ',
    email: '  Elena.Vance@Kintra.io ',
    password: 'Password123!',
    confirmPassword: 'Password123!',
    avatarFile: { name: 'photo.png' },
  });

  assert.deepEqual(payload, {
    name: 'Elena Vance',
    email: 'elena.vance@kintra.io',
    password: 'Password123!',
  });
  assert.equal('confirmPassword' in payload, false);
  assert.equal(Object.keys(payload).length, 3);
});

test('validateLoginForm requires valid email and non-empty password', () => {
  const errors = validateLoginForm({ email: 'bad', password: '' });
  assert.ok(errors.email);
  assert.ok(errors.password);

  const ok = validateLoginForm({ email: 'user@kintra.io', password: 'secret' });
  assert.deepEqual(ok, {});
});
