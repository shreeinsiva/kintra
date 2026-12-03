/**
 * Pure filtering, sorting, and pagination helpers shared by mock services and UI views.
 */

export function filterEmployees(employees, { search = '', role = 'all', status = 'all', dateFrom = '', dateTo = '' } = {}) {
  const query = String(search || '').trim().toLowerCase();
  const fromMs = dateFrom ? new Date(`${dateFrom}T00:00:00.000Z`).getTime() : null;
  const toMs = dateTo ? new Date(`${dateTo}T23:59:59.999Z`).getTime() : null;

  return employees.filter((emp) => {
    if (query) {
      const haystack = `${emp.name} ${emp.email} ${emp.department || ''} ${emp.title || ''}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (role && role !== 'all' && emp.role !== role) {
      return false;
    }

    if (status && status !== 'all' && emp.status !== status) {
      return false;
    }

    if (fromMs !== null && !Number.isNaN(fromMs)) {
      const createdMs = new Date(emp.createdAt).getTime();
      if (Number.isNaN(createdMs) || createdMs < fromMs) return false;
    }

    if (toMs !== null && !Number.isNaN(toMs)) {
      const createdMs = new Date(emp.createdAt).getTime();
      if (Number.isNaN(createdMs) || createdMs > toMs) return false;
    }

    return true;
  });
}

export function sortEmployees(employees, sortBy = 'name', sortOrder = 'asc') {
  const direction = sortOrder === 'desc' ? -1 : 1;
  const copy = [...employees];

  copy.sort((a, b) => {
    let cmp = 0;

    switch (sortBy) {
      case 'name':
      case 'email':
      case 'role':
      case 'status':
      case 'department':
        cmp = String(a[sortBy] || '').localeCompare(String(b[sortBy] || ''), undefined, {
          sensitivity: 'base',
        });
        break;
      case 'createdAt':
      case 'lastLoginAt': {
        const aTime = a[sortBy] ? new Date(a[sortBy]).getTime() : 0;
        const bTime = b[sortBy] ? new Date(b[sortBy]).getTime() : 0;
        cmp = aTime - bTime;
        break;
      }
      case 'totalLoginSeconds':
        cmp = Number(a.totalLoginSeconds || 0) - Number(b.totalLoginSeconds || 0);
        break;
      default:
        cmp = 0;
    }

    return cmp * direction;
  });

  return copy;
}

export function paginateItems(items, page = 1, limit = 8) {
  const safeLimit = Math.max(1, Number(limit) || 8);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const startIndex = (currentPage - 1) * safeLimit;
  const data = items.slice(startIndex, startIndex + safeLimit);

  return {
    data,
    pagination: {
      page: currentPage,
      limit: safeLimit,
      total,
      totalPages,
      hasPrev: currentPage > 1,
      hasNext: currentPage < totalPages,
    },
  };
}

export function filterTimeSeriesByDateRange(points, startDate = '', endDate = '') {
  if (!startDate && !endDate) return points;

  const startMs = startDate ? new Date(`${startDate}T00:00:00.000Z`).getTime() : null;
  const endMs = endDate ? new Date(`${endDate}T23:59:59.999Z`).getTime() : null;

  return points.filter((point) => {
    if (!point.isoDate) return true;
    const ms = new Date(point.isoDate).getTime();
    if (Number.isNaN(ms)) return true;
    if (startMs !== null && !Number.isNaN(startMs) && ms < startMs) return false;
    if (endMs !== null && !Number.isNaN(endMs) && ms > endMs) return false;
    return true;
  });
}

export function getInitials(name) {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}
