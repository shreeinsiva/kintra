import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Briefcase,
  Building2,
  Calendar,
  Camera,
  Check,
  Clock,
  Mail,
  Pencil,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { PostCard } from '../components/PostCard';
import { Skeleton } from '../components/Skeleton';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { authService } from '../services/authService';
import { postService } from '../services/postService';
import { formatDate } from '../utils/formatDate';
import { formatDurationFromSeconds } from '../utils/formatDuration';
import { getInitials } from '../utils/tableHelpers';

const SAVED_STORAGE_KEY = 'kintra_saved_posts_v1';

function readSavedPostIds() {
  try {
    const raw = localStorage.getItem(SAVED_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const DEPARTMENTS = [
  'Engineering',
  'Product Design',
  'People Operations',
  'Operations',
  'Analytics',
  'Marketing',
  'Customer Success',
  'General',
];

export function ProfilePage() {
  const { user, updateLocalUser, isMockMode } = useAuth();
  const toast = useToast();
  const avatarInputRef = useRef(null);

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    name: user?.name || '',
    title: user?.title || '',
    department: user?.department || 'General',
    bio: user?.bio || '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl || '');
  const [removeAvatar, setRemoveAvatar] = useState(false);

  // Recent posts by current user
  const [posts, setPosts] = useState([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState('');
  const [savedIds, setSavedIds] = useState(() => readSavedPostIds());

  useEffect(() => {
    setForm({
      name: user?.name || '',
      title: user?.title || '',
      department: user?.department || 'General',
      bio: user?.bio || '',
    });
    setAvatarPreview(user?.avatarUrl || '');
    setAvatarFile(null);
    setRemoveAvatar(false);
  }, [user]);

  const loadMyPosts = useCallback(async () => {
    setPostsLoading(true);
    setPostsError('');
    try {
      const res = await postService.getPosts({ filter: 'mine', page: 1, limit: 20 });
      setPosts(res?.posts || []);
    } catch (err) {
      setPostsError(err?.message || 'Unable to load your recent posts.');
    } finally {
      setPostsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMyPosts();
  }, [loadMyPosts]);

  // Compute live post count and likes received from loaded posts when available
  const profileStats = useMemo(() => {
    const livePostsCount = postsLoading ? Number(user?.postsCount ?? 0) : posts.length;
    const liveLikesFromPosts = posts.reduce((sum, p) => sum + Number(p.likesCount || 0), 0);
    const likesReceived =
      !postsLoading && posts.length > 0
        ? Math.max(liveLikesFromPosts, Number(user?.likesReceived ?? 0))
        : Number(user?.likesReceived ?? 0);

    return {
      postsCount: livePostsCount,
      likesReceived,
      totalLogin: formatDurationFromSeconds(user?.totalLoginSeconds || 0),
    };
  }, [posts, postsLoading, user?.postsCount, user?.likesReceived, user?.totalLoginSeconds]);

  function handleAvatarSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.warning('Invalid image', 'Choose a PNG, JPG, or WebP image file.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      toast.warning('Image too large', 'Profile photo must be smaller than 3 MB.');
      return;
    }
    setAvatarFile(file);
    setRemoveAvatar(false);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleRemoveAvatar() {
    setAvatarFile(null);
    setAvatarPreview('');
    setRemoveAvatar(true);
    if (avatarInputRef.current) {
      avatarInputRef.current.value = '';
    }
  }

  function handleCancelEdit() {
    setForm({
      name: user?.name || '',
      title: user?.title || '',
      department: user?.department || 'General',
      bio: user?.bio || '',
    });
    setAvatarFile(null);
    setAvatarPreview(user?.avatarUrl || '');
    setRemoveAvatar(false);
    setFormError('');
    setIsEditing(false);
  }

  async function handleSaveProfile(event) {
    event.preventDefault();
    setFormError('');
    if (form.name.trim().length < 2) {
      setFormError('Full name must be at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await authService.updateProfile({
        name: form.name,
        title: form.title,
        department: form.department,
        bio: form.bio,
        avatarFile,
        removeAvatar,
      });
      if (res?.user) {
        updateLocalUser(res.user);
      } else {
        updateLocalUser({
          name: form.name.trim(),
          title: form.title.trim(),
          department: form.department.trim(),
          bio: form.bio.trim(),
          avatarUrl: removeAvatar ? '' : avatarPreview,
        });
      }
      setIsEditing(false);
      toast.success('Profile updated', 'Your profile details have been saved.');
    } catch (err) {
      setFormError(err?.message || 'Unable to save profile changes.');
    } finally {
      setSaving(false);
    }
  }

  function handleToggleSave(postId) {
    const exists = savedIds.includes(postId);
    const next = exists ? savedIds.filter((id) => id !== postId) : [...savedIds, postId];
    setSavedIds(next);
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    toast.info(exists ? 'Removed from saved' : 'Post saved');
  }

  function handlePostUpdated(updatedPost) {
    setPosts((prev) => prev.map((p) => (p.id === updatedPost.id ? updatedPost : p)));
  }

  function handlePostDeleted(postId) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  }

  return (
    <div className="dashboard-page">
      {/* Header Banner Card */}
      <section className="card profile-banner-card" aria-label="Employee profile overview">
        <div className="profile-banner" aria-hidden="true">
          <div className="profile-banner__grid" />
        </div>

        <div className="profile-header-body">
          <div className="profile-header-top">
            <div className="profile-avatar-wrap">
              <div className="profile-avatar-lg" aria-hidden="true">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="" />
                ) : (
                  getInitials(user?.name)
                )}
              </div>

              {isEditing && (
                <div className="profile-avatar-actions">
                  <input
                    ref={avatarInputRef}
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    id="profile-avatar-input"
                    onChange={handleAvatarSelect}
                  />
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => avatarInputRef.current?.click()}
                  >
                    <Camera size={14} aria-hidden="true" />
                    <span>Upload photo</span>
                  </button>
                  {avatarPreview && (
                    <button
                      type="button"
                      className="btn btn--ghost btn--sm"
                      onClick={handleRemoveAvatar}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              {isEditing ? (
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={handleCancelEdit}
                  disabled={saving}
                >
                  <X size={15} aria-hidden="true" />
                  <span>Cancel</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => setIsEditing(true)}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    <span>Edit profile</span>
                  </button>
                  <Link to="/settings" className="btn btn--secondary btn--sm">
                    Account settings
                  </Link>
                </>
              )}
            </div>
          </div>

          <div>
            <h1 className="page-title" style={{ marginBottom: '0.2rem' }}>
              {user?.name || 'Employee'}
            </h1>
            <p className="page-subtitle">
              {[user?.title, user?.department].filter(Boolean).join(' · ') || 'Kintra Workspace Member'}
            </p>
          </div>
        </div>
      </section>

      {/* Main Profile Grid */}
      <div className="profile-layout">
        {/* Left Column: About & Stats */}
        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <section className="card" style={{ padding: '1.4rem', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
            <div>
              <h2 className="section-heading">About</h2>
              <p className="feed-profile-card__bio" style={{ marginTop: '0.45rem' }}>
                {user?.bio || 'Add a short bio so teammates know what you work on and how to collaborate with you.'}
              </p>
            </div>

            <div className="profile-meta-list">
              <div className="profile-meta-row">
                <Mail size={16} aria-hidden="true" />
                <span>{user?.email || '—'}</span>
              </div>
              <div className="profile-meta-row">
                <Shield size={16} aria-hidden="true" />
                <span>Role: {user?.role || 'Employee'}</span>
              </div>
              <div className="profile-meta-row">
                <Building2 size={16} aria-hidden="true" />
                <span>Department: {user?.department || 'General'}</span>
              </div>
              {user?.title && (
                <div className="profile-meta-row">
                  <Briefcase size={16} aria-hidden="true" />
                  <span>{user.title}</span>
                </div>
              )}
              <div className="profile-meta-row">
                <Calendar size={16} aria-hidden="true" />
                <span>Joined {formatDate(user?.createdAt)}</span>
              </div>
              <div className="profile-meta-row">
                <Clock size={16} aria-hidden="true" />
                <span>Total time logged: {profileStats.totalLogin}</span>
              </div>
            </div>

            <div className="profile-stats-row">
              <div>
                <div className="profile-stat-box__value tabular-nums">{profileStats.postsCount}</div>
                <div className="profile-stat-box__label">Posts</div>
              </div>
              <div>
                <div className="profile-stat-box__value tabular-nums">{profileStats.likesReceived}</div>
                <div className="profile-stat-box__label">Likes received</div>
              </div>
              <div>
                <div className="profile-stat-box__value tabular-nums">{profileStats.totalLogin}</div>
                <div className="profile-stat-box__label">Session time</div>
              </div>
            </div>
          </section>
        </aside>

        {/* Right Column: Edit Form (when editing) + Recent Posts */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', minWidth: 0 }}>
          {isEditing && (
            <section className="card settings-section" aria-label="Edit profile form">
              <div className="settings-section__header">
                <h2 className="section-heading">Edit profile details</h2>
                <p className="section-sub">
                  {isMockMode
                    ? 'Changes are saved to your local demo workspace immediately.'
                    : 'Updates are sent via PATCH /api/auth/me.'}
                </p>
              </div>

              {formError && (
                <div className="alert alert--danger" role="alert">
                  <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                  <span>{formError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="form-stack">
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="profile-name" className="field__label">
                      Full name
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      className="input"
                      value={form.name}
                      onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                      required
                      disabled={saving}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="profile-title" className="field__label">
                      Job title
                    </label>
                    <input
                      id="profile-title"
                      type="text"
                      className="input"
                      placeholder="e.g. Senior Frontend Engineer"
                      value={form.title}
                      onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                      disabled={saving}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="profile-department" className="field__label">
                      Department
                    </label>
                    <select
                      id="profile-department"
                      className="select"
                      value={form.department}
                      onChange={(e) => setForm((prev) => ({ ...prev, department: e.target.value }))}
                      disabled={saving}
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="profile-email-readonly" className="field__label">
                      Work email
                    </label>
                    <input
                      id="profile-email-readonly"
                      type="email"
                      className="input"
                      value={user?.email || ''}
                      disabled
                      readOnly
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="profile-bio" className="field__label">
                    Bio
                  </label>
                  <textarea
                    id="profile-bio"
                    className="composer-textarea"
                    rows={3}
                    maxLength={280}
                    placeholder="Share a short overview of your focus areas..."
                    value={form.bio}
                    onChange={(e) => setForm((prev) => ({ ...prev, bio: e.target.value }))}
                    disabled={saving}
                  />
                  <span className="field__hint tabular-nums">{form.bio.length}/280 characters</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                  <button
                    type="button"
                    className="btn btn--secondary"
                    onClick={handleCancelEdit}
                    disabled={saving}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn--primary" disabled={saving}>
                    <Check size={16} aria-hidden="true" />
                    <span>{saving ? 'Saving...' : 'Save profile'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Recent Posts Section */}
          <section aria-label="Your recent posts" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="section-toolbar">
              <div>
                <h2 className="section-heading">Recent posts</h2>
                <p className="section-sub">Updates you have shared in the workplace social feed.</p>
              </div>
              <Link to="/feed" className="btn btn--secondary btn--sm">
                Create new post
              </Link>
            </div>

            {postsLoading ? (
              <div className="card" style={{ padding: '1.35rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <Skeleton width="35%" height={18} />
                <Skeleton width="100%" height={14} />
                <Skeleton width="78%" height={14} />
              </div>
            ) : postsError ? (
              <div className="card" style={{ padding: '1.35rem' }}>
                <div className="alert alert--danger" role="alert">
                  <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                  <div style={{ flex: 1 }}>
                    <div>{postsError}</div>
                    <button
                      type="button"
                      className="btn btn--secondary btn--sm"
                      style={{ marginTop: '0.65rem' }}
                      onClick={loadMyPosts}
                    >
                      Retry
                    </button>
                  </div>
                </div>
              </div>
            ) : posts.length === 0 ? (
              <div className="card empty-state">
                <p className="empty-state__title">No posts published yet</p>
                <p className="empty-state__desc">
                  Share a milestone, announcement, or team update in the Social Feed to see it here.
                </p>
                <Link to="/feed" className="btn btn--primary btn--sm">
                  Go to Social Feed
                </Link>
              </div>
            ) : (
              posts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isSaved={savedIds.includes(post.id)}
                  onToggleSave={handleToggleSave}
                  onPostUpdated={handlePostUpdated}
                  onPostDeleted={handlePostDeleted}
                />
              ))
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
