/**
 * Pure analytics aggregation and CSV export formatting helpers.
 */

export function summarizeTimeSeries(registrations = [], activitySeries = []) {
  const totalRegistrations = registrations.reduce(
    (sum, item) => sum + Number(item.registrations || 0),
    0
  );
  const peakActiveUsers = activitySeries.reduce(
    (max, item) => Math.max(max, Number(item.activeUsers || 0)),
    0
  );
  const totalLogins = activitySeries.reduce(
    (sum, item) => sum + Number(item.logins || 0),
    0
  );
  const totalLikes = activitySeries.reduce(
    (sum, item) => sum + Number(item.likes || 0),
    0
  );
  const totalComments = activitySeries.reduce(
    (sum, item) => sum + Number(item.comments || 0),
    0
  );

  return {
    totalRegistrations,
    peakActiveUsers,
    totalLogins,
    totalLikes,
    totalComments,
    totalEngagement: totalLikes + totalComments,
  };
}

export function groupEmployeesByDepartment(employees = []) {
  const map = new Map();

  for (const emp of employees) {
    const dept = String(emp.department || 'General').trim() || 'General';
    const entry = map.get(dept) || { department: dept, total: 0, online: 0 };
    entry.total += 1;
    if (emp.status === 'online') {
      entry.online += 1;
    }
    map.set(dept, entry);
  }

  return Array.from(map.values()).sort((a, b) => b.total - a.total || a.department.localeCompare(b.department));
}

export function buildAnalyticsCsv(registrations = [], activitySeries = []) {
  const byLabel = new Map();

  for (const row of registrations) {
    byLabel.set(row.label, {
      label: row.label,
      registrations: Number(row.registrations || 0),
      activeUsers: 0,
      logins: 0,
      likes: 0,
      comments: 0,
    });
  }

  for (const row of activitySeries) {
    const prev = byLabel.get(row.label) || {
      label: row.label,
      registrations: 0,
      activeUsers: 0,
      logins: 0,
      likes: 0,
      comments: 0,
    };
    prev.activeUsers = Number(row.activeUsers || 0);
    prev.logins = Number(row.logins || 0);
    prev.likes = Number(row.likes || 0);
    prev.comments = Number(row.comments || 0);
    byLabel.set(row.label, prev);
  }

  const header = 'Period,Registrations,ActiveUsers,Logins,Likes,Comments';
  const lines = Array.from(byLabel.values()).map(
    (r) => `"${String(r.label).replace(/"/g, '""')}",${r.registrations},${r.activeUsers},${r.logins},${r.likes},${r.comments}`
  );
  return [header, ...lines].join('\n');
}
