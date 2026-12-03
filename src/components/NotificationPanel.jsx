import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Heart, MessageCircle, Share2, UserPlus } from 'lucide-react';
import { notificationService } from '../services/notificationService';
import { formatRelativeTime } from '../utils/formatDate';
import { useToast } from '../hooks/useToast';
import { Skeleton } from './Skeleton';

export const NOTIFICATIONS_SYNC_EVENT = 'kintra:notifications-updated';

export function emitNotificationsSync() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_SYNC_EVENT));
  }
}

export function getNotificationIcon(type) {
  switch (type) {
    case 'liked':
      return Heart;
    case 'commented':
      return MessageCircle;
    case 'new_employee':
      return UserPlus;
    case 'shared':
      return Share2;
    default:
      return Bell;
  }
}

export function NotificationPanel() {
  const navigate = useNavigate();
  const toast = useToast();
  const containerRef = useRef(null);

  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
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
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    function handleSync() {
      fetchNotifications();
    }
    window.addEventListener(NOTIFICATIONS_SYNC_EVENT, handleSync);
    return () => window.removeEventListener(NOTIFICATIONS_SYNC_EVENT, handleSync);
  }, [fetchNotifications]);

  useEffect(() => {
    if (!open) return undefined;

    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const visibleItems = useMemo(() => {
    if (filter === 'unread') {
      return items.filter((item) => !item.read);
    }
    return items;
  }, [items, filter]);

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

    try {
      await Promise.all(unread.map((item) => notificationService.markAsRead(item.id)));
      setItems((prev) => prev.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
      emitNotificationsSync();
      toast.success('All caught up', 'All notifications marked as read.');
    } catch (err) {
      toast.error('Update failed', err?.message || 'Unable to mark all notifications read.');
    }
  }

  return (
    <div className="notif-wrapper" ref={containerRef}>
      <button
        type="button"
        className="notif-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
        }
        aria-expanded={open}
        aria-haspopup="dialog"
      >
        <Bell size={18} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notif-trigger__count tabular-nums" aria-hidden="true">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          className="notif-panel"
          role="dialog"
          aria-label="Notifications panel"
        >
          <div className="notif-panel__header">
            <h2 className="notif-panel__title">
              Notifications{unreadCount > 0 ? ` (${unreadCount})` : ''}
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                className="auth-link-btn"
                onClick={handleMarkAllRead}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="notif-panel__filters" role="tablist" aria-label="Filter notifications">
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'all'}
              className={`notif-filter-btn${filter === 'all' ? ' notif-filter-btn--active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All ({items.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={filter === 'unread'}
              className={`notif-filter-btn${filter === 'unread' ? ' notif-filter-btn--active' : ''}`}
              onClick={() => setFilter('unread')}
            >
              Unread ({unreadCount})
            </button>
          </div>

          <div className="notif-panel__list">
            {loading ? (
              <div style={{ padding: '1rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <Skeleton height={16} width="85%" />
                <Skeleton height={14} width="55%" />
                <Skeleton height={16} width="90%" />
              </div>
            ) : error ? (
              <div className="notif-panel__empty">
                <p>{error}</p>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  style={{ marginTop: '0.75rem' }}
                  onClick={fetchNotifications}
                >
                  Retry
                </button>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="notif-panel__empty">
                {filter === 'unread'
                  ? 'You are all caught up — no unread notifications.'
                  : 'No notifications yet. Activity on your posts and new team arrivals will appear here.'}
              </div>
            ) : (
              visibleItems.map((item) => {
                const TypeIcon = getNotificationIcon(item.type);
                return (
                  <div
                    key={item.id}
                    className={`notif-item${item.read ? '' : ' notif-item--unread'}`}
                  >
                    <span className="notif-type-icon notif-type-icon--sm" aria-hidden="true">
                      <TypeIcon size={15} />
                    </span>

                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="notif-item__body">
                        <strong>{item.actorName}</strong> {item.message}
                      </div>
                      <div className="notif-item__time">
                        {formatRelativeTime(item.createdAt)}
                        {item.link && (
                          <>
                            {' · '}
                            <button
                              type="button"
                              className="auth-link-btn"
                              style={{ fontSize: '0.76rem' }}
                              onClick={() => {
                                handleMarkRead(item);
                                setOpen(false);
                                navigate(item.link);
                              }}
                            >
                              View
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {!item.read && (
                      <button
                        type="button"
                        className="btn btn--ghost btn--icon"
                        onClick={() => handleMarkRead(item)}
                        aria-label={`Mark notification from ${item.actorName} as read`}
                        title="Mark as read"
                      >
                        <Check size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="notif-panel__footer">
            <button
              type="button"
              className="auth-link-btn"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
            >
              View all notifications
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
