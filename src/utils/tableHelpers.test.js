import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterEmployees,
  sortEmployees,
  paginateItems,
  filterTimeSeriesByDateRange,
  getInitials,
} from './tableHelpers.js';

const SAMPLE = [
  {
    id: '1',
    name: 'Elena Vance',
    email: 'elena@kintra.io',
    role: 'Admin',
    department: 'People Ops',
    status: 'online',
    createdAt: '2025-02-14T09:00:00Z',
    lastLoginAt: '2026-11-30T08:00:00Z',
    totalLoginSeconds: 50000,
  },
  {
    id: '2',
    name: 'Marcus Chen',
    email: 'marcus@kintra.io',
    role: 'Manager',
    department: 'Engineering',
    status: 'offline',
    createdAt: '2025-07-01T09:00:00Z',
    lastLoginAt: '2026-11-29T08:00:00Z',
    totalLoginSeconds: 90000,
  },
  {
    id: '3',
    name: 'Amina Okafor',
    email: 'amina@kintra.io',
    role: 'Employee',
    department: 'Design',
    status: 'online',
    createdAt: '2026-01-20T09:00:00Z',
    lastLoginAt: '2026-11-30T09:30:00Z',
    totalLoginSeconds: 20000,
  },
];

test('filterEmployees filters by search, role, status, and registration date range', () => {
  assert.equal(filterEmployees(SAMPLE, { search: 'marcus' }).length, 1);
  assert.equal(filterEmployees(SAMPLE, { role: 'Admin' }).length, 1);
  assert.equal(filterEmployees(SAMPLE, { status: 'online' }).length, 2);
  assert.equal(
    filterEmployees(SAMPLE, { dateFrom: '2025-06-01', dateTo: '2025-12-31' }).length,
    1
  );
  assert.equal(
    filterEmployees(SAMPLE, { search: 'design', status: 'online' })[0].id,
    '3'
  );
});

test('sortEmployees orders correctly by name and numeric totalLoginSeconds', () => {
  const byNameAsc = sortEmployees(SAMPLE, 'name', 'asc');
  assert.deepEqual(
    byNameAsc.map((e) => e.id),
    ['3', '1', '2']
  );

  const byHoursDesc = sortEmployees(SAMPLE, 'totalLoginSeconds', 'desc');
  assert.deepEqual(
    byHoursDesc.map((e) => e.id),
    ['2', '1', '3']
  );
});

test('paginateItems slices accurately and clamps out-of-range page numbers', () => {
  const page1 = paginateItems(SAMPLE, 1, 2);
  assert.equal(page1.data.length, 2);
  assert.equal(page1.pagination.totalPages, 2);
  assert.equal(page1.pagination.hasPrev, false);
  assert.equal(page1.pagination.hasNext, true);

  const clamped = paginateItems(SAMPLE, 99, 2);
  assert.equal(clamped.pagination.page, 2);
  assert.equal(clamped.data.length, 1);
});

test('filterTimeSeriesByDateRange filters points inclusively', () => {
  const series = [
    { label: 'Nov 24', isoDate: '2026-11-24T00:00:00Z', count: 3 },
    { label: 'Nov 27', isoDate: '2026-11-27T00:00:00Z', count: 5 },
    { label: 'Nov 30', isoDate: '2026-11-30T00:00:00Z', count: 8 },
  ];
  const sliced = filterTimeSeriesByDateRange(series, '2026-11-25', '2026-11-29');
  assert.equal(sliced.length, 1);
  assert.equal(sliced[0].label, 'Nov 27');
});

test('getInitials extracts up to two uppercase initials', () => {
  assert.equal(getInitials('Elena Vance'), 'EV');
  assert.equal(getInitials('Single'), 'S');
});
