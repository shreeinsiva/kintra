import { formatRelativeTime } from '../utils/formatDate';
import { getInitials } from '../utils/tableHelpers';
import { Skeleton } from './Skeleton';

export function ActivityList({ items = [], loading = false, emptyMessage = 'No recent activity yet.' }) {
  if (loading) {
    return (
      <div className="activity-list" aria-busy="true">
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="activity-row">
            <Skeleton width={34} height={34} circle />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <Skeleton width="88%" height={14} />
              <Skeleton width="42%" height={12} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="empty-state">
        <p className="empty-state__title">No activity recorded</p>
        <p className="empty-state__desc">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="activity-list">
      {items.map((item) => (
        <div key={item.id} className="activity-row">
          <div className="activity-row__avatar" aria-hidden="true">
            {getInitials(item.actorName)}
          </div>
          <div className="activity-row__content">
            <p className="activity-row__text">
              <span className="activity-row__actor">{item.actorName}</span> {item.message}
            </p>
            <div className="activity-row__meta">
              {item.actorDepartment && (
                <>
                  <span>{item.actorDepartment}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span>{formatRelativeTime(item.createdAt)}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
