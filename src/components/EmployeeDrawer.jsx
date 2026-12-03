import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Mail, X } from 'lucide-react';
import { employeeService } from '../services/employeeService';
import { formatDate, formatDateTime } from '../utils/formatDate';
import { formatDurationFromSeconds } from '../utils/formatDuration';
import { getInitials } from '../utils/tableHelpers';
import { ActivityList } from './ActivityList';
import { Skeleton } from './Skeleton';

export function EmployeeDrawer({ employeeId, onClose, onCopyEmail }) {
  const [employee, setEmployee] = useState(null);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadEmployee = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    setError('');
    try {
      const [detailRes, activityRes] = await Promise.all([
        employeeService.getEmployeeById(employeeId),
        employeeService.getEmployeeActivity(employeeId),
      ]);
      setEmployee(detailRes?.employee || detailRes || null);
      setActivities(activityRes?.activities || []);
    } catch (err) {
      setError(err?.message || 'Unable to load employee profile.');
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    loadEmployee();
  }, [loadEmployee]);

  useEffect(() => {
    if (!employeeId) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose?.();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [employeeId, onClose]);

  if (!employeeId) return null;

  return (
    <div
      className="drawer-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose?.();
        }
      }}
    >
      <aside
        className="drawer-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-drawer-title"
      >
        <div className="drawer-panel__header">
          <h2 id="employee-drawer-title" className="section-heading">
            Employee Details
          </h2>
          <button
            type="button"
            className="btn btn--ghost btn--icon"
            onClick={onClose}
            aria-label="Close employee details"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-panel__body">
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                <Skeleton width={56} height={56} circle />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <Skeleton width="60%" height={18} />
                  <Skeleton width="45%" height={14} />
                </div>
              </div>
              <Skeleton width="100%" height={78} />
              <Skeleton width="100%" height={120} />
            </div>
          ) : error ? (
            <div className="alert alert--danger" role="alert">
              <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
              <div>
                <div>{error}</div>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ marginTop: '0.65rem' }}
                  onClick={loadEmployee}
                >
                  Retry
                </button>
              </div>
            </div>
          ) : employee ? (
            <>
              <div className="drawer-profile">
                <span className="drawer-profile__avatar">
                  {employee.avatarUrl ? (
                    <img src={employee.avatarUrl} alt={`${employee.name} avatar`} />
                  ) : (
                    getInitials(employee.name)
                  )}
                </span>
                <div style={{ minWidth: 0 }}>
                  <h3 style={{ fontSize: '1.15rem' }}>{employee.name}</h3>
                  <p className="section-sub">
                    {employee.title || employee.role} · {employee.department || 'General'}
                  </p>
                  <div style={{ marginTop: '0.35rem' }}>
                    <span
                      className={`status-text ${
                        employee.status === 'online'
                          ? 'status-text--online'
                          : 'status-text--offline'
                      }`}
                    >
                      {employee.status === 'online' ? 'Online now' : 'Offline'}
                    </span>
                  </div>
                </div>
              </div>

              {employee.bio && (
                <p style={{ fontSize: '0.885rem', color: 'var(--text-secondary)' }}>
                  {employee.bio}
                </p>
              )}

              <div>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => onCopyEmail?.(employee)}
                >
                  <Mail size={14} aria-hidden="true" />
                  <span>Copy {employee.email}</span>
                </button>
              </div>

              <div className="drawer-meta-grid">
                <div>
                  <div className="drawer-meta-item__label">Role</div>
                  <div className="drawer-meta-item__value">{employee.role}</div>
                </div>
                <div>
                  <div className="drawer-meta-item__label">Joined</div>
                  <div className="drawer-meta-item__value tabular-nums">
                    {formatDate(employee.createdAt)}
                  </div>
                </div>
                <div>
                  <div className="drawer-meta-item__label">Last login</div>
                  <div className="drawer-meta-item__value tabular-nums">
                    {formatDateTime(employee.lastLoginAt)}
                  </div>
                </div>
                <div>
                  <div className="drawer-meta-item__label">Total login time</div>
                  <div className="drawer-meta-item__value mono">
                    {formatDurationFromSeconds(employee.totalLoginSeconds)}
                  </div>
                </div>
              </div>

              <div>
                <h3 className="section-heading" style={{ fontSize: '0.95rem', marginBottom: '0.6rem' }}>
                  Recent Activity
                </h3>
                <div className="card" style={{ overflow: 'hidden' }}>
                  <ActivityList
                    items={activities}
                    emptyMessage="No recorded activity for this employee yet."
                  />
                </div>
              </div>
            </>
          ) : null}
        </div>
      </aside>
    </div>
  );
}
