import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Bookmark,
  Clock,
  Hash,
  Layers,
  User,
  Users,
  X,
} from 'lucide-react';
import { CreatePost } from '../components/CreatePost';
import { PostCard } from '../components/PostCard';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { dashboardService } from '../services/dashboardService';
import { employeeService } from '../services/employeeService';
import { postService } from '../services/postService';
import { extractTrendingTopics } from '../utils/feedHelpers';
import { getInitials } from '../utils/tableHelpers';

const SAVED_STORAGE_KEY = 'kintra_saved_posts_v1';
const CONNECTED_STORAGE_KEY = 'kintra_connected_colleagues_v1';
const PAGE_LIMIT = 4;

function readIdList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function SocialFeedPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Feed filter & pagination state
  const [filter, setFilter] = useState('all'); // 'all' | 'mine' | 'recent' | 'saved'
  const [activeTopic, setActiveTopic] = useState('');
  const [posts, setPosts] = useState([]);
  const [allPostsMeta, setAllPostsMeta] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');

  // Saved posts & colleague connections (client-side persisted until backend endpoints exist)
  const [savedIds, setSavedIds] = useState(() => readIdList(SAVED_STORAGE_KEY));
  const [connectedIds, setConnectedIds] = useState(() => readIdList(CONNECTED_STORAGE_KEY));
  const savedIdsRef = useRef(savedIds);
  savedIdsRef.current = savedIds;

  // Right rail state
  const [onlineEmployees, setOnlineEmployees] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [railLoading, setRailLoading] = useState(true);

  const loadFeed = useCallback(
    async ({ page = 1, append = false } = {}) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      try {
        const res = await postService.getPosts({
          filter,
          topic: activeTopic,
          savedIds: savedIdsRef.current,
          page,
          limit: PAGE_LIMIT,
        });
        const incoming = res?.posts || [];
        setPosts((prev) => (append ? [...prev, ...incoming] : incoming));
        setPagination(res?.pagination || null);
        if (Array.isArray(res?.allPostsMeta)) {
          setAllPostsMeta(res.allPostsMeta);
        } else if (!append) {
          setAllPostsMeta(incoming);
        }
      } catch (err) {
        setError(err?.message || 'Unable to load the workplace social feed.');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [filter, activeTopic]
  );

  useEffect(() => {
    loadFeed({ page: 1, append: false });
  }, [loadFeed]);

  // Load right rail data (online employees + colleague suggestions)
  useEffect(() => {
    let active = true;
    async function loadRails() {
      setRailLoading(true);
      try {
        const [sessionsRes, employeesRes] = await Promise.all([
          dashboardService.getSessions({ status: 'online' }),
          employeeService.getEmployees({ limit: 25, page: 1 }),
        ]);

        if (!active) return;

        const online = (sessionsRes?.sessions || []).filter((s) => s.userId !== user?.id);
        setOnlineEmployees(online.slice(0, 6));

        const others = (employeesRes?.employees || []).filter(
          (emp) => emp.id !== user?.id && emp.department !== user?.department
        );
        setSuggestions(others.slice(0, 4));
      } catch {
        // Non-blocking side rail fallback
      } finally {
        if (active) setRailLoading(false);
      }
    }
    loadRails();
    return () => {
      active = false;
    };
  }, [user?.id, user?.department]);

  const trendingTopics = useMemo(
    () => extractTrendingTopics(allPostsMeta.length > 0 ? allPostsMeta : posts, 5),
    [allPostsMeta, posts]
  );

  async function handleCreatePost(payload) {
    const res = await postService.createPost(payload);
    const created = res?.post;
    if (created) {
      setPosts((prev) => [created, ...prev]);
      setAllPostsMeta((prev) => [created, ...prev]);
      if (filter === 'saved') {
        setFilter('all');
      }
    } else {
      loadFeed({ page: 1, append: false });
    }
    toast.success('Post published', 'Your update is now live in the workplace feed.');
  }

  function handlePostUpdated(updatedPost) {
    setPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
  }

  function handlePostDeleted(postId) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setAllPostsMeta((prev) => prev.filter((p) => p.id !== postId));
  }

  function handleToggleSave(postId) {
    const exists = savedIds.includes(postId);
    const next = exists ? savedIds.filter((id) => id !== postId) : [...savedIds, postId];
    setSavedIds(next);
    savedIdsRef.current = next;

    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }

    // If currently viewing Saved filter and unsaving, remove immediately without flashing skeletons
    if (exists && filter === 'saved') {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    }

    toast.info(
      exists ? 'Removed from saved' : 'Post saved',
      exists ? '' : 'Find it anytime under Saved posts.'
    );
  }

  function handleToggleConnect(emp) {
    const exists = connectedIds.includes(emp.id);
    const next = exists ? connectedIds.filter((id) => id !== emp.id) : [...connectedIds, emp.id];
    setConnectedIds(next);

    try {
      localStorage.setItem(CONNECTED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }

    toast.success(
      exists ? 'Connection removed' : `Connected with ${emp.name}`,
      exists ? '' : `${emp.department} · ${emp.title || emp.role}`
    );
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Social Feed</h1>
          <p className="page-header__subtitle">
            Share announcements, project wins, and team updates across Kintra.
          </p>
        </div>
      </div>

      <div className="feed-grid">
        {/* LEFT COLUMN: Profile Summary + Shortcuts */}
        <aside className="feed-rail feed-rail--left" aria-label="Profile summary and shortcuts">
          <section className="card profile-mini">
            <div className="profile-mini__banner" aria-hidden="true" />
            <div className="profile-mini__body">
              <span className="profile-mini__avatar">
                {user?.avatarUrl ? (
                  <img src={user.avatarUrl} alt={`${user.name} avatar`} />
                ) : (
                  getInitials(user?.name)
                )}
              </span>

              <div>
                <Link to="/profile" className="profile-mini__name">
                  {user?.name || 'Team Member'}
                </Link>
                <div className="profile-mini__meta">
                  {user?.title || user?.role || 'Employee'} · {user?.department || 'General'}
                </div>
              </div>

              <div className="profile-mini__stats tabular-nums">
                <div>
                  <div className="profile-mini__stat-value">{user?.postsCount ?? 18}</div>
                  <div className="profile-mini__stat-label">Posts</div>
                </div>
                <div>
                  <div className="profile-mini__stat-value">{user?.likesReceived ?? 146}</div>
                  <div className="profile-mini__stat-label">Likes received</div>
                </div>
              </div>
            </div>
          </section>

          <section className="card rail-card" aria-label="Feed shortcuts">
            <h2 className="rail-card__title">Shortcuts</h2>
            <div className="shortcut-list">
              <button
                type="button"
                className={`shortcut-btn${filter === 'all' && !activeTopic ? ' shortcut-btn--active' : ''}`}
                onClick={() => {
                  setFilter('all');
                  setActiveTopic('');
                }}
              >
                <span className="shortcut-btn__left">
                  <Layers size={16} aria-hidden="true" />
                  <span>All updates</span>
                </span>
              </button>

              <button
                type="button"
                className={`shortcut-btn${filter === 'mine' ? ' shortcut-btn--active' : ''}`}
                onClick={() => setFilter('mine')}
              >
                <span className="shortcut-btn__left">
                  <User size={16} aria-hidden="true" />
                  <span>My posts</span>
                </span>
              </button>

              <button
                type="button"
                className={`shortcut-btn${filter === 'saved' ? ' shortcut-btn--active' : ''}`}
                onClick={() => setFilter('saved')}
              >
                <span className="shortcut-btn__left">
                  <Bookmark size={16} aria-hidden="true" />
                  <span>Saved posts</span>
                </span>
                <span className="shortcut-btn__count tabular-nums">{savedIds.length}</span>
              </button>

              <Link to="/employees" className="shortcut-btn">
                <span className="shortcut-btn__left">
                  <Users size={16} aria-hidden="true" />
                  <span>Directory</span>
                </span>
              </Link>

              <Link to="/analytics" className="shortcut-btn">
                <span className="shortcut-btn__left">
                  <BarChart3 size={16} aria-hidden="true" />
                  <span>Analytics</span>
                </span>
              </Link>
            </div>
          </section>
        </aside>

        {/* CENTER COLUMN: Create Post + Filter Tabs + Posts Stream */}
        <section className="feed-main" aria-label="Workplace feed stream">
          <CreatePost onCreatePost={handleCreatePost} />

          {/* Filter Tabs */}
          <div className="feed-filter-bar">
            <div className="segmented" role="group" aria-label="Filter feed posts">
              {[
                { key: 'all', label: 'All' },
                { key: 'mine', label: 'My Posts' },
                { key: 'recent', label: 'Recent' },
                { key: 'saved', label: `Saved (${savedIds.length})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  className={`segmented__btn${filter === tab.key ? ' segmented__btn--active' : ''}`}
                  onClick={() => setFilter(tab.key)}
                  aria-pressed={filter === tab.key}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeTopic && (
              <div className="feed-active-topic">
                <span>
                  Topic: <strong>{activeTopic}</strong>
                </span>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => setActiveTopic('')}
                  aria-label="Clear topic filter"
                >
                  <X size={14} aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>
            )}
          </div>

          {/* Posts List / States */}
          {error ? (
            <div className="card" style={{ padding: '1.35rem' }}>
              <div className="alert alert--danger" role="alert">
                <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                <div>
                  <div>{error}</div>
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    style={{ marginTop: '0.65rem' }}
                    onClick={() => loadFeed({ page: 1, append: false })}
                  >
                    Retry loading feed
                  </button>
                </div>
              </div>
            </div>
          ) : loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }} aria-busy="true">
              {[1, 2, 3].map((idx) => (
                <div key={idx} className="card post-card">
                  <div className="post-card__author">
                    <Skeleton width={36} height={36} circle />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: 180 }}>
                      <Skeleton height={14} width="75%" />
                      <Skeleton height={11} width="55%" />
                    </div>
                  </div>
                  <Skeleton height={14} width="95%" />
                  <Skeleton height={14} width="80%" />
                  <Skeleton height={180} width="100%" />
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="card empty-state">
              <p className="empty-state__title">No posts to display</p>
              <p className="empty-state__desc">
                {filter === 'saved'
                  ? 'You have not saved any posts yet. Click Save on any post to bookmark it here.'
                  : filter === 'mine'
                    ? 'You have not published any posts yet. Share an update using the composer above.'
                    : activeTopic
                      ? `No posts found under "${activeTopic}".`
                      : 'Be the first to share a team update above.'}
              </p>
              {(filter !== 'all' || activeTopic) && (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={() => {
                    setFilter('all');
                    setActiveTopic('');
                  }}
                >
                  Show all posts
                </button>
              )}
            </div>
          ) : (
            <>
              {posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isSaved={savedIds.includes(post.id)}
                  onToggleSave={handleToggleSave}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostDeleted}
                  onTopicClick={(topic) => setActiveTopic(topic)}
                />
              ))}

              {/* Load More Pagination */}
              <div className="feed-load-more">
                {pagination?.hasNext ? (
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={() =>
                      loadFeed({ page: pagination.page + 1, append: true })
                    }
                    disabled={loadingMore}
                  >
                    {loadingMore && <span className="spinner" aria-hidden="true" />}
                    <span>{loadingMore ? 'Loading more...' : 'Load more posts'}</span>
                  </button>
                ) : (
                  <span className="field__hint">
                    <Clock size={13} style={{ verticalAlign: '-2px', marginRight: 5 }} aria-hidden="true" />
                    You are caught up on all {pagination?.total ?? posts.length} posts.
                  </span>
                )}
              </div>
            </>
          )}
        </section>

        {/* RIGHT COLUMN: Online Employees + Trending Topics + Suggestions */}
        <aside className="feed-rail feed-rail--right" aria-label="Online teammates and trending topics">
          {/* Online Employees */}
          <section className="card rail-card">
            <h2 className="rail-card__title">Online now</h2>
            {railLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <Skeleton height={32} />
                <Skeleton height={32} />
                <Skeleton height={32} />
              </div>
            ) : onlineEmployees.length === 0 ? (
              <p className="field__hint">No other teammates online right now.</p>
            ) : (
              <div className="rail-person-list">
                {onlineEmployees.map((emp) => (
                  <div key={emp.id} className="rail-person">
                    <div className="rail-person__info">
                      <span
                        className="person-cell__avatar"
                        style={{ width: 32, height: 32, fontSize: '0.72rem' }}
                        aria-hidden="true"
                      >
                        {emp.avatarUrl ? <img src={emp.avatarUrl} alt="" /> : getInitials(emp.name)}
                      </span>
                      <div style={{ minWidth: 0 }}>
                        <div className="rail-person__name">{emp.name}</div>
                        <div className="rail-person__sub">{emp.department}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      style={{ minHeight: 30, padding: '0.2rem 0.55rem', fontSize: '0.76rem' }}
                      onClick={() => navigate(`/employees?search=${encodeURIComponent(emp.name)}`)}
                    >
                      View
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Trending Topics */}
          <section className="card rail-card">
            <h2 className="rail-card__title">Trending topics</h2>
            {trendingTopics.length === 0 ? (
              <p className="field__hint">Topics appear here as teammates post updates.</p>
            ) : (
              <div className="trending-list">
                {trendingTopics.map((item) => (
                  <button
                    key={item.topic}
                    type="button"
                    className={`trending-item${activeTopic === item.topic ? ' trending-item--active' : ''}`}
                    onClick={() =>
                      setActiveTopic((prev) => (prev === item.topic ? '' : item.topic))
                    }
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Hash size={14} aria-hidden="true" style={{ color: 'var(--color-indigo)' }} />
                      <span className="trending-item__name">{item.topic}</span>
                    </span>
                    <span className="trending-item__meta tabular-nums">
                      {item.postsCount} {item.postsCount === 1 ? 'post' : 'posts'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Colleague Suggestions */}
          <section className="card rail-card">
            <h2 className="rail-card__title">People you may work with</h2>
            {railLoading ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                <Skeleton height={34} />
                <Skeleton height={34} />
              </div>
            ) : suggestions.length === 0 ? (
              <p className="field__hint">No new suggestions right now.</p>
            ) : (
              <div className="rail-person-list">
                {suggestions.map((emp) => {
                  const connected = connectedIds.includes(emp.id);
                  return (
                    <div key={emp.id} className="rail-person">
                      <div className="rail-person__info">
                        <span
                          className="person-cell__avatar"
                          style={{ width: 32, height: 32, fontSize: '0.72rem' }}
                          aria-hidden="true"
                        >
                          {getInitials(emp.name)}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div className="rail-person__name">{emp.name}</div>
                          <div className="rail-person__sub">{emp.department}</div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className={`btn ${connected ? 'btn--ghost' : 'btn--secondary'} btn--sm`}
                        style={{ minHeight: 30, padding: '0.2rem 0.6rem', fontSize: '0.76rem' }}
                        onClick={() => handleToggleConnect(emp)}
                      >
                        {connected ? 'Connected' : 'Connect'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
