import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Bell, Check, CheckCheck, RefreshCw } from 'lucide-react';
import {
  emitNotificationsSync,
  getNotificationIcon,
} from '../components/NotificationPanel';
import { Skeleton } from '../components/Skeleton';
import { useToast } from '../hooks/useToast';
import { notificationService } from '../services/notificationService';
import { formatRelativeTime } from '../utils/formatDate';

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
  { key: 'liked', label: 'Likes' },
  { key: 'commented', label: 'Comments' },
  { key: 'new_employee', label: 'New teammates' },
  { key: 'shared', label: 'Shares' },
];

export function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await notificationService.getNotifications();
      const list = data?.notifications || [];
      setItems(list);
      setUnreadCount(
        typeof data?.unreadCount === 'number'
          ? data.unreadCount
          : list.filter((n) => !n.read).length
      );
    } catch (err) {
      setError(err?.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const filteredItems = useMemo(() => {
    if (activeTab === 'all') return items;
    if (activeTab === 'unread') return items.filter((item) => !item.read);
    return items.filter((item) => item.type === activeTab);
  }, [items, activeTab]);

  async function handleMarkRead(notification) {
    if (notification.read) return;
    try {
      const data = await notificationService.markAsRead(notification.id);
      setItems((prev) =>
        prev.map((item) => (item.id === notification.id ? { ...item, read: true } : item))
      );
      setUnreadCount(
        typeof data?.unreadCount === 'number'
          ? data.unreadCount
          : Math.max(0, unreadCount - 1)
      );
      emitNotificationsSync();
    } catch (err) {
      toast.error('Could not update notification', err?.message || 'Please try again.');
    }
  }

  async function handleMarkAllRead() {
    const unread = items.filter((n) => !n.read);
    if (unread.length === 0) return;

    setMarkingAll(true);
    try {
      await Promise.all(unread.map((item) => notificationService.markAsRead(item.id)));
      setItems((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
      emitNotificationsSync();
      toast.success('All caught up', 'Marked all notifications as read.');
    } catch (err) {
      toast.error('Update failed', err?.message || 'Unable to mark all notifications read.');
    } finally {
      setMarkingAll(false);
    }
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            Stay up to date on post likes, comments, shares, and new teammates joining Kintra.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--secondary btn--sm"
            onClick={loadNotifications}
            disabled={loading}
          >
            <RefreshCw size={15} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={handleMarkAllRead}
            disabled={unreadCount === 0 || markingAll}
          >
            <CheckCheck size={15} aria-hidden="true" />
            <span>
              {markingAll ? 'Updating...' : `Mark all read${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
            </span>
          </button>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="notif-tabs" role="tablist" aria-label="Notification categories">
        {FILTER_TABS.map((tab) => {
          const count =
            tab.key === 'all'
              ? items.length
              : tab.key === 'unread'
                ? unreadCount
                : items.filter((item) => item.type === tab.key).length;

          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              className={`notif-tab${activeTab === tab.key ? ' notif-tab--active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="notif-tab__count tabular-nums">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      <section className="card" aria-label="Notifications list">
        {loading ? (
          <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                <Skeleton width={36} height={36} radius={10} />
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  <Skeleton width="65%" height={14} />
                  <Skeleton width="28%" height={12} />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div style={{ padding: '1.35rem' }}>
            <div className="alert alert--danger" role="alert">
              <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
              <div style={{ flex: 1 }}>
                <div>{error}</div>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ marginTop: '0.65rem' }}
                  onClick={loadNotifications}
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="empty-state">
            <Bell size={28} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
            <p className="empty-state__title">No notifications in this view</p>
            <p className="empty-state__desc">
              {activeTab === 'unread'
                ? 'You have read all of your notifications.'
                : 'Activity matching this category will appear here automatically.'}
            </p>
            {activeTab !== 'all' && (
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setActiveTab('all')}
              >
                Show all notifications
              </button>
            )}
          </div>
        ) : (
          <div className="notif-inbox-list">
            {filteredItems.map((item) => {
              const TypeIcon = getNotificationIcon(item.type);
              return (
                <article
                  key={item.id}
                  className={`notif-inbox-row${item.read ? '' : ' notif-inbox-row--unread'}`}
                >
                  <div className="notif-inbox-left">
                    <span className="notif-type-icon" aria-hidden="true">
                      <TypeIcon size={17} />
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div className="notif-item__body">
                        <strong>{item.actorName}</strong> {item.message}
                      </div>
                      <div className="notif-item__time">
                        {formatRelativeTime(item.createdAt)}
                        {!item.read && ' · Unread'}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
                    {item.link && (
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => {
                          handleMarkRead(item);
                          navigate(item.link);
                        }}
                      >
                        Open
                      </button>
                    )}
                    {!item.read && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => handleMarkRead(item)}
                        aria-label={`Mark notification from ${item.actorName} as read`}
                      >
                        <Check size={14} aria-hidden="true" />
                        <span>Mark read</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
