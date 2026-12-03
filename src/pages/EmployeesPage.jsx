import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { EmployeeDrawer } from '../components/EmployeeDrawer';
import { UserTable } from '../components/UserTable';
import { useToast } from '../hooks/useToast';
import { employeeService } from '../services/employeeService';

const DEFAULT_FILTERS = {
  search: '',
  role: 'all',
  status: 'all',
  dateFrom: '',
  dateTo: '',
  sortBy: 'name',
  sortOrder: 'asc',
  page: 1,
  limit: 8,
};

export function EmployeesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const urlSearch = searchParams.get('search') || '';

  const [filters, setFilters] = useState({
    ...DEFAULT_FILTERS,
    search: urlSearch,
  });
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);
  const [employees, setEmployees] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

  // Sync if Navbar search updates URL query
  useEffect(() => {
    const incoming = searchParams.get('search') || '';
    setFilters((prev) => (prev.search === incoming ? prev : { ...prev, search: incoming, page: 1 }));
    setDebouncedSearch(incoming);
  }, [searchParams]);

  // Debounce search input changes
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(filters.search);
    }, 220);
    return () => clearTimeout(timer);
  }, [filters.search]);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await employeeService.getEmployees({
        search: debouncedSearch,
        role: filters.role,
        status: filters.status,
        dateFrom: filters.dateFrom,
        dateTo: filters.dateTo,
        sortBy: filters.sortBy,
        sortOrder: filters.sortOrder,
        page: filters.page,
        limit: filters.limit,
      });
      setEmployees(data?.employees || []);
      setPagination(data?.pagination || null);
    } catch (err) {
      setError(err?.message || 'Unable to load the employee directory.');
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    filters.role,
    filters.status,
    filters.dateFrom,
    filters.dateTo,
    filters.sortBy,
    filters.sortOrder,
    filters.page,
    filters.limit,
  ]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  function handleFilterChange(key, value) {
    setFilters((prev) => ({
      ...prev,
      [key]: value,
      page: 1,
    }));

    if (key === 'search') {
      if (value.trim()) {
        setSearchParams({ search: value }, { replace: true });
      } else {
        setSearchParams({}, { replace: true });
      }
    }
  }

  function handleResetFilters() {
    setFilters({ ...DEFAULT_FILTERS });
    setDebouncedSearch('');
    setSearchParams({}, { replace: true });
  }

  function handleSortChange(columnKey) {
    setFilters((prev) => {
      const isSame = prev.sortBy === columnKey;
      return {
        ...prev,
        sortBy: columnKey,
        sortOrder: isSame && prev.sortOrder === 'asc' ? 'desc' : 'asc',
        page: 1,
      };
    });
  }

  async function handleCopyEmail(employee) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(employee.email);
      }
      toast.success('Email copied', `${employee.email} copied to clipboard.`);
    } catch {
      toast.info('Employee email', employee.email);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Employees</h1>
          <p className="page-header__subtitle">
            Browse directory profiles, filter by role or status, and inspect individual login history.
          </p>
        </div>

        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={fetchEmployees}
            disabled={loading}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Refresh list</span>
          </button>
        </div>
      </div>

      <UserTable
        employees={employees}
        pagination={pagination}
        filters={filters}
        onFilterChange={handleFilterChange}
        onResetFilters={handleResetFilters}
        onSortChange={handleSortChange}
        onPageChange={(nextPage) => setFilters((prev) => ({ ...prev, page: nextPage }))}
        onLimitChange={(nextLimit) =>
          setFilters((prev) => ({ ...prev, limit: nextLimit, page: 1 }))
        }
        onViewEmployee={(emp) => setSelectedEmployeeId(emp.id)}
        onCopyEmail={handleCopyEmail}
        loading={loading}
        error={error}
        onRetry={fetchEmployees}
      />

      <EmployeeDrawer
        employeeId={selectedEmployeeId}
        onClose={() => setSelectedEmployeeId(null)}
        onCopyEmail={handleCopyEmail}
      />
    </>
  );
}
