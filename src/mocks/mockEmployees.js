import { ApiError } from '../services/api';
import { simulateDelay } from './mockAuth';
import { getMockUsersSnapshot } from './mockDashboard';
import { MOCK_RECENT_ACTIVITY } from './mockData';
import { filterEmployees, paginateItems, sortEmployees } from '../utils/tableHelpers';

function sanitizeEmployee(user) {
  const { password: _omitted, ...safe } = user;
  return safe;
}

export async function mockGetEmployees({
  search = '',
  role = 'all',
  status = 'all',
  dateFrom = '',
  dateTo = '',
  sortBy = 'name',
  sortOrder = 'asc',
  page = 1,
  limit = 8,
} = {}) {
  await simulateDelay(300);

  const users = getMockUsersSnapshot().map(sanitizeEmployee);
  const filtered = filterEmployees(users, { search, role, status, dateFrom, dateTo });
  const sorted = sortEmployees(filtered, sortBy, sortOrder);
  const result = paginateItems(sorted, page, limit);

  return {
    employees: result.data,
    pagination: result.pagination,
  };
}

export async function mockGetEmployeeById(id) {
  await simulateDelay(220);

  const users = getMockUsersSnapshot();
  const found = users.find((u) => u.id === id);
  if (!found) {
    throw new ApiError('Employee record not found.', { status: 404, code: 'NOT_FOUND' });
  }

  return {
    employee: sanitizeEmployee(found),
  };
}

export async function mockGetEmployeeActivity(id) {
  await simulateDelay(240);

  const users = getMockUsersSnapshot();
  const found = users.find((u) => u.id === id);
  if (!found) {
    throw new ApiError('Employee record not found.', { status: 404, code: 'NOT_FOUND' });
  }

  const matchedEvents = MOCK_RECENT_ACTIVITY.filter((a) => a.actorId === id);
  const synthesizedHistory = [
    ...(found.lastLoginAt
      ? [
          {
            id: `hist_login_${id}`,
            type: 'login',
            actorName: found.name,
            message: 'signed in to Kintra Web Workspace.',
            createdAt: found.lastLoginAt,
          },
        ]
      : []),
    ...matchedEvents,
    {
      id: `hist_joined_${id}`,
      type: 'registration',
      actorName: found.name,
      message: `joined the ${found.department || 'General'} department.`,
      createdAt: found.createdAt,
    },
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  return {
    employeeId: id,
    activities: synthesizedHistory,
  };
}
