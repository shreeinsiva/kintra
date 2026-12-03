import test from 'node:test';
import assert from 'node:assert/strict';
import {
  summarizeTimeSeries,
  groupEmployeesByDepartment,
  buildAnalyticsCsv,
} from './analyticsHelpers.js';

test('summarizeTimeSeries computes accurate totals and peak active users', () => {
  const regs = [
    { label: 'Nov 29', registrations: 4 },
    { label: 'Nov 30', registrations: 7 },
  ];
  const act = [
    { label: 'Nov 29', activeUsers: 64, logins: 95, likes: 152, comments: 44 },
    { label: 'Nov 30', activeUsers: 91, logins: 148, likes: 224, comments: 72 },
  ];

  const summary = summarizeTimeSeries(regs, act);
  assert.equal(summary.totalRegistrations, 11);
  assert.equal(summary.peakActiveUsers, 91);
  assert.equal(summary.totalLogins, 243);
  assert.equal(summary.totalEngagement, 492);
});

test('groupEmployeesByDepartment counts total and online employees per department', () => {
  const list = [
    { department: 'Engineering', status: 'online' },
    { department: 'Engineering', status: 'offline' },
    { department: 'Design', status: 'online' },
  ];
  const grouped = groupEmployeesByDepartment(list);
  assert.equal(grouped[0].department, 'Engineering');
  assert.equal(grouped[0].total, 2);
  assert.equal(grouped[0].online, 1);
  assert.equal(grouped[1].department, 'Design');
  assert.equal(grouped[1].total, 1);
});

test('buildAnalyticsCsv merges registrations and activity into valid CSV rows', () => {
  const csv = buildAnalyticsCsv(
    [{ label: 'Nov 30', registrations: 7 }],
    [{ label: 'Nov 30', activeUsers: 91, logins: 148, likes: 224, comments: 72 }]
  );
  const lines = csv.split('\n');
  assert.equal(lines[0], 'Period,Registrations,ActiveUsers,Logins,Likes,Comments');
  assert.equal(lines[1], '"Nov 30",7,91,148,224,72');
});
