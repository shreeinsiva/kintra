import test from 'node:test';
import assert from 'node:assert/strict';
import { formatDate, formatRelativeTime } from './formatDate.js';
import {
  formatDurationFromMs,
  formatDurationFromSeconds,
  computeSessionDuration,
} from './formatDuration.js';

test('formatDate formats valid ISO dates and returns em-dash for invalid inputs', () => {
  assert.equal(formatDate(null), '—');
  assert.equal(formatDate('invalid-date'), '—');
  assert.match(formatDate('2026-03-15T12:00:00Z'), /Mar 15, 2026/);
});

test('formatRelativeTime produces deterministic human labels', () => {
  const now = new Date('2026-11-30T12:00:00Z').getTime();
  assert.equal(formatRelativeTime('2026-11-30T11:59:40Z', now), 'Just now');
  assert.equal(formatRelativeTime('2026-11-30T11:45:00Z', now), '15m ago');
  assert.equal(formatRelativeTime('2026-11-30T09:00:00Z', now), '3h ago');
  assert.equal(formatRelativeTime('2026-11-28T12:00:00Z', now), '2d ago');
});

test('formatDurationFromMs and computeSessionDuration calculate strictly from timestamps', () => {
  assert.equal(formatDurationFromMs(null), '—');
  assert.equal(formatDurationFromMs(45_000), '45s');
  assert.equal(formatDurationFromMs(12 * 60_000), '12m');
  assert.equal(formatDurationFromSeconds(5400), '1h 30m');

  assert.equal(
    computeSessionDuration('2026-11-30T08:00:00Z', '2026-11-30T10:15:00Z'),
    '2h 15m'
  );
  assert.equal(computeSessionDuration(null, '2026-11-30T10:15:00Z'), '—');
});
