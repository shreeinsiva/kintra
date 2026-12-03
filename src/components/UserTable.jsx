import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  RotateCcw,
  Search,
} from 'lucide-react';
import { formatDate, formatRelativeTime } from '../utils/formatDate';
import { formatDurationFromSeconds } from '../utils/formatDuration';
import { getInitials } from '../utils/tableHelpers';
import { Skeleton } from './Skeleton';

const SORTABLE_COLUMNS = [
  { key: 'name', label: 'Employee' },
  { key: 'email', label: 'Email' },
  { key: 'role', label: 'Role' },
  { key: 'createdAt', label: 'Registered' },
  { key: 'status', label: 'Status' },
  { key: 'lastLoginAt', label: 'Last login' },
  { key: 'totalLoginSeconds', label: 'Total login time', numeric: true },
];

export function UserTable({
  employees = [],
  pagination,
  filters,
  onFilterChange,
  onResetFilters,
  onSortChange,
  onPageChange,
  onLimitChange,
  onViewEmployee,
  onCopyEmail,
  loading = false,
  error = '',
  onRetry,
}) {
  const hasActiveFilters = Boolean(
    filters.search ||
      filters.role !== 'all' ||
      filters.status !== 'all' ||
      filters.dateFrom ||
      filters.dateTo
  );

  function renderSortIcon(columnKey) {
    if (filters.sortBy !== columnKey) {
      return <ArrowUpDown size={13} aria-hidden="true" />;
    }
    return filters.sortOrder === 'asc' ? (
      <ArrowUp size={13} aria-hidden="true" />
    ) : (
      <ArrowDown size={13} aria-hidden="true" />
    );
  }

  return (
    <section className="panel-card" aria-label="Employee directory table">
      {/* Filter & Search Toolbar */}
      <div className="table-toolbar">
        <div className="table-toolbar__filters">
          <div className="table-search">
            <span className="table-search__icon" aria-hidden="true">
              <Search size={15} />
            </span>
            <input
              type="search"
              className="table-search__input"
              placeholder="Search name, email, or department..."
              aria-label="Filter employees by search term"
              value={filters.search}
              onChange={(e) => onFilterChange('search', e.target.value)}
            />
          </div>

          <select
            className="filter-select"
            aria-label="Filter by role"
            value={filters.role}
            onChange={(e) => onFilterChange('role', e.target.value)}
          >
            <option value="all">All roles</option>
            <option value="Admin">Admin</option>
            <option value="Manager">Manager</option>
            <option value="Employee">Employee</option>
          </select>

          <select
            className="filter-select"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onFilterChange('status', e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="online">Online</option>
            <option value="offline">Offline</option>
          </select>

          <div className="date-range-group">
            <input
              type="date"
              className="date-input"
              aria-label="Registered from date"
              title="Registered from date"
              value={filters.dateFrom}
              onChange={(e) => onFilterChange('dateFrom', e.target.value)}
            />
            <span className="date-sep" aria-hidden="true">
              to
            </span>
            <input
              type="date"
              className="date-input"
              aria-label="Registered to date"
              title="Registered to date"
              value={filters.dateTo}
              onChange={(e) => onFilterChange('dateTo', e.target.value)}
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={onResetFilters}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Content / States */}
      {error ? (
        <div className="panel-card__body">
          <div className="alert alert--danger" role="alert">
            <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
            <div style={{ flex: 1 }}>
              <div>{error}</div>
              {onRetry && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ marginTop: '0.65rem' }}
                  onClick={onRetry}
                >
                  Retry
                </button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                {SORTABLE_COLUMNS.map((col) => {
                  const isSorted = filters.sortBy === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={col.numeric ? 'data-table__numeric' : undefined}
                      aria-sort={
                        isSorted
                          ? filters.sortOrder === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                    >
                      <button
                        type="button"
                        className={`sort-btn${isSorted ? ' sort-btn--active' : ''}`}
                        onClick={() => onSortChange(col.key)}
                      >
                        <span>{col.label}</span>
                        {renderSortIcon(col.key)}
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="data-table__numeric">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                Array.from({ length: filters.limit || 8 }).map((_, idx) => (
                  <tr key={idx} aria-busy="true">
                    <td>
                      <div className="person-cell">
                        <Skeleton width={34} height={34} circle />
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, width: 120 }}>
                          <Skeleton height={13} width="85%" />
                          <Skeleton height={11} width="60%" />
                        </div>
                      </div>
                    </td>
                    <td><Skeleton height={13} width={150} /></td>
                    <td><Skeleton height={13} width={68} /></td>
                    <td><Skeleton height={13} width={88} /></td>
                    <td><Skeleton height={13} width={56} /></td>
                    <td><Skeleton height={13} width={72} /></td>
                    <td className="data-table__numeric"><Skeleton height={13} width={62} /></td>
                    <td className="data-table__numeric"><Skeleton height={28} width={84} /></td>
                  </tr>
                ))
              ) : employees.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <p className="empty-state__title">No matching employees</p>
                      <p className="empty-state__desc">
                        {hasActiveFilters
                          ? 'No team members matched your current search or filters.'
                          : 'Employee records will appear here once accounts are registered.'}
                      </p>
                      {hasActiveFilters && (
                        <button
                          type="button"
                          className="btn btn--secondary btn--sm"
                          onClick={onResetFilters}
                        >
                          Reset all filters
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                employees.map((emp) => {
                  const isOnline = emp.status === 'online';
                  return (
                    <tr key={emp.id}>
                      <td>
                        <div className="person-cell">
                          <span className="person-cell__avatar">
                            {emp.avatarUrl ? (
                              <img src={emp.avatarUrl} alt={`${emp.name} avatar`} />
                            ) : (
                              getInitials(emp.name)
                            )}
                          </span>
                          <div>
                            <div className="person-cell__name">{emp.name}</div>
                            <div className="person-cell__sub">{emp.department || 'General'}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-secondary)' }}>{emp.email}</td>
                      <td>{emp.role}</td>
                      <td className="tabular-nums" style={{ whiteSpace: 'nowrap' }}>
                        {formatDate(emp.createdAt)}
                      </td>
                      <td>
                        <span
                          className={`status-text ${
                            isOnline ? 'status-text--online' : 'status-text--offline'
                          }`}
                        >
                          {isOnline ? 'Online' : 'Offline'}
                        </span>
                      </td>
                      <td className="tabular-nums" style={{ whiteSpace: 'nowrap', color: 'var(--text-secondary)' }}>
                        {formatRelativeTime(emp.lastLoginAt)}
                      </td>
                      <td className="data-table__numeric mono">
                        {formatDurationFromSeconds(emp.totalLoginSeconds)}
                      </td>
                      <td className="data-table__numeric">
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            onClick={() => onViewEmployee(emp)}
                            aria-label={`View activity for ${emp.name}`}
                          >
                            <Eye size={14} aria-hidden="true" />
                            <span>View</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn--ghost btn--icon"
                            onClick={() => onCopyEmail(emp)}
                            aria-label={`Copy email for ${emp.name}`}
                            title="Copy email"
                          >
                            <Copy size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Footer */}
      {pagination && !error && (
        <div className="pagination-bar">
          <div className="tabular-nums">
            Showing{' '}
            <strong>
              {pagination.total === 0
                ? 0
                : (pagination.page - 1) * pagination.limit + 1}
              –
              {Math.min(pagination.page * pagination.limit, pagination.total)}
            </strong>{' '}
            of <strong>{pagination.total}</strong> employees
          </div>

          <div className="pagination-bar__controls">
            <label htmlFor="table-page-size" className="sr-only">
              Rows per page
            </label>
            <select
              id="table-page-size"
              className="filter-select"
              value={pagination.limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              aria-label="Rows per page"
            >
              <option value={8}>8 / page</option>
              <option value={12}>12 / page</option>
              <option value={25}>25 / page</option>
            </select>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={!pagination.hasPrev || loading}
              onClick={() => onPageChange(pagination.page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft size={15} aria-hidden="true" />
              <span>Prev</span>
            </button>

            <span className="tabular-nums" style={{ padding: '0 0.35rem', fontWeight: 600 }}>
              Page {pagination.page} of {pagination.totalPages}
            </span>

            <button
              type="button"
              className="btn btn--secondary btn--sm"
              disabled={!pagination.hasNext || loading}
              onClick={() => onPageChange(pagination.page + 1)}
              aria-label="Next page"
            >
              <span>Next</span>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
