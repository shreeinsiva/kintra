import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  Check,
  Eye,
  EyeOff,
  Info,
  Lock,
  LogOut,
  Moon,
  Palette,
  Sun,
  User,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PasswordStrength } from '../components/PasswordStrength';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { useToast } from '../hooks/useToast';
import { authService } from '../services/authService';

const PREFS_KEY = 'kintra_notif_prefs_v1';

const DEFAULT_PREFS = {
  likes: true,
  comments: true,
  newEmployees: true,
  shares: true,
  weeklyDigest: false,
};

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

const SECTIONS = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'password', label: 'Password', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'session', label: 'Session & Logout', icon: LogOut },
];

function loadNotificationPrefs() {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function SettingsPage() {
  const navigate = useNavigate();
  const { user, updateLocalUser, logout, isMockMode } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();

  const [activeSection, setActiveSection] = useState('profile');

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    title: user?.title || '',
    department: user?.department || 'General',
    bio: user?.bio || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');

  // Password form state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');

  // Notification preferences state
  const [prefs, setPrefs] = useState(() => loadNotificationPrefs());

  // Logout dialog state
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      title: user?.title || '',
      department: user?.department || 'General',
      bio: user?.bio || '',
    });
  }, [user]);

  async function handleSaveProfile(event) {
    event.preventDefault();
    setProfileError('');

    if (profileForm.name.trim().length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }

    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profileForm);
      if (res?.user) {
        updateLocalUser(res.user);
      } else {
        updateLocalUser({
          name: profileForm.name.trim(),
          title: profileForm.title.trim(),
          department: profileForm.department.trim(),
          bio: profileForm.bio.trim(),
        });
      }
      toast.success('Profile saved', 'Your workspace profile details were updated.');
    } catch (err) {
      setProfileError(err?.message || 'Unable to update profile.');
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    setPasswordError('');

    if (!passwordForm.currentPassword) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New password and confirmation do not match.');
      return;
    }

    setSavingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password changed', 'Use your new password the next time you sign in.');
    } catch (err) {
      setPasswordError(err?.message || 'Unable to update password.');
    } finally {
      setSavingPassword(false);
    }
  }

  function handleTogglePref(key) {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    toast.info('Preference saved', 'Notification settings updated on this browser.');
  }

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutDialogOpen(false);
      toast.info('Signed out', 'You have been logged out of Kintra.');
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">
            Manage your profile information, password security, notification preferences, and display theme.
          </p>
        </div>
      </div>

      <div className="settings-layout">
        {/* Settings Section Navigation */}
        <nav className="card settings-nav" aria-label="Settings sections">
          {SECTIONS.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.id;
            return (
              <button
                key={section.id}
                type="button"
                className={`sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
                onClick={() => setActiveSection(section.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <Icon size={17} aria-hidden="true" />
                <span>{section.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Settings Panel */}
        <div style={{ minWidth: 0 }}>
          {activeSection === 'profile' && (
            <section className="card settings-section" aria-label="Profile settings">
              <div className="settings-section__header">
                <h2 className="section-heading">Profile information</h2>
                <p className="section-sub">
                  Update how your name, title, department, and bio appear across Kintra.
                </p>
              </div>

              {!isMockMode && (
                <div className="alert alert--info" role="status">
                  <Info size={17} className="alert__icon" aria-hidden="true" />
                  <span>
                    Live mode sends profile edits to <code>PATCH /api/auth/me</code>. Add that route in Express to persist updates to MongoDB.
                  </span>
                </div>
              )}

              {profileError && (
                <div className="alert alert--danger" role="alert">
                  <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                  <span>{profileError}</span>
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="form-stack">
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="settings-name" className="field__label">
                      Full name
                    </label>
                    <input
                      id="settings-name"
                      type="text"
                      className="input"
                      value={profileForm.name}
                      onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                      required
                      disabled={savingProfile}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="settings-title" className="field__label">
                      Job title
                    </label>
                    <input
                      id="settings-title"
                      type="text"
                      className="input"
                      value={profileForm.title}
                      onChange={(e) => setProfileForm((p) => ({ ...p, title: e.target.value }))}
                      disabled={savingProfile}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="settings-dept" className="field__label">
                      Department
                    </label>
                    <select
                      id="settings-dept"
                      className="select"
                      value={profileForm.department}
                      onChange={(e) => setProfileForm((p) => ({ ...p, department: e.target.value }))}
                      disabled={savingProfile}
                    >
                      {DEPARTMENTS.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="field">
                    <label htmlFor="settings-email" className="field__label">
                      Work email
                    </label>
                    <input
                      id="settings-email"
                      type="email"
                      className="input"
                      value={user?.email || ''}
                      disabled
                      readOnly
                    />
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="settings-bio" className="field__label">
                    Bio
                  </label>
                  <textarea
                    id="settings-bio"
                    className="composer-textarea"
                    rows={3}
                    maxLength={280}
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                    disabled={savingProfile}
                  />
                  <span className="field__hint tabular-nums">{profileForm.bio.length}/280 characters</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn--primary" disabled={savingProfile}>
                    <Check size={16} aria-hidden="true" />
                    <span>{savingProfile ? 'Saving...' : 'Save profile'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {activeSection === 'password' && (
            <section className="card settings-section" aria-label="Change password">
              <div className="settings-section__header">
                <h2 className="section-heading">Change password</h2>
                <p className="section-sub">
                  Choose a strong password with at least 8 characters, mixed case, and a number or symbol.
                </p>
              </div>

              {!isMockMode && (
                <div className="alert alert--info" role="status">
                  <Info size={17} className="alert__icon" aria-hidden="true" />
                  <span>
                    Live mode calls <code>PATCH /api/auth/password</code> with <code>{'{ currentPassword, newPassword }'}</code>.
                  </span>
                </div>
              )}

              {passwordError && (
                <div className="alert alert--danger" role="alert">
                  <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                  <span>{passwordError}</span>
                </div>
              )}

              <form onSubmit={handleChangePassword} className="form-stack">
                <div className="field">
                  <label htmlFor="current-password" className="field__label">
                    Current password
                  </label>
                  <div className="input-wrapper">
                    <input
                      id="current-password"
                      type={showCurrent ? 'text' : 'password'}
                      className="input input--with-action"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm((p) => ({ ...p, currentPassword: e.target.value }))
                      }
                      autoComplete="current-password"
                      required
                      disabled={savingPassword}
                    />
                    <button
                      type="button"
                      className="input-action"
                      onClick={() => setShowCurrent((v) => !v)}
                      aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
                    >
                      {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="new-password" className="field__label">
                    New password
                  </label>
                  <div className="input-wrapper">
                    <input
                      id="new-password"
                      type={showNew ? 'text' : 'password'}
                      className="input input--with-action"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                      }
                      autoComplete="new-password"
                      required
                      disabled={savingPassword}
                    />
                    <button
                      type="button"
                      className="input-action"
                      onClick={() => setShowNew((v) => !v)}
                      aria-label={showNew ? 'Hide new password' : 'Show new password'}
                    >
                      {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  <PasswordStrength password={passwordForm.newPassword} />
                </div>

                <div className="field">
                  <label htmlFor="confirm-new-password" className="field__label">
                    Confirm new password
                  </label>
                  <div className="input-wrapper">
                    <input
                      id="confirm-new-password"
                      type={showConfirm ? 'text' : 'password'}
                      className="input input--with-action"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm((p) => ({ ...p, confirmPassword: e.target.value }))
                      }
                      autoComplete="new-password"
                      required
                      disabled={savingPassword}
                    />
                    <button
                      type="button"
                      className="input-action"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn--primary" disabled={savingPassword}>
                    <Lock size={15} aria-hidden="true" />
                    <span>{savingPassword ? 'Updating...' : 'Update password'}</span>
                  </button>
                </div>
              </form>
            </section>
          )}

          {activeSection === 'notifications' && (
            <section className="card settings-section" aria-label="Notification preferences">
              <div className="settings-section__header">
                <h2 className="section-heading">Notification preferences</h2>
                <p className="section-sub">
                  Choose which workspace events show alerts in your notification inbox.
                </p>
              </div>

              <div className="alert alert--info" role="status">
                <Info size={17} className="alert__icon" aria-hidden="true" />
                <span>
                  Preferences are stored in this browser until you add a user-preferences endpoint on your Express backend.
                </span>
              </div>

              <div>
                {[
                  {
                    key: 'likes',
                    title: 'Post likes',
                    desc: 'Notify me when a teammate likes one of my posts.',
                  },
                  {
                    key: 'comments',
                    title: 'Post comments',
                    desc: 'Notify me when someone comments on my updates or replies to a thread.',
                  },
                  {
                    key: 'newEmployees',
                    title: 'New employee arrivals',
                    desc: 'Notify me when a new colleague completes Kintra onboarding.',
                  },
                  {
                    key: 'shares',
                    title: 'Post shares',
                    desc: 'Notify me when my posts are shared across teams.',
                  },
                  {
                    key: 'weeklyDigest',
                    title: 'Weekly activity digest',
                    desc: 'Receive a weekly summary of workspace engagement and active team metrics.',
                  },
                ].map((item) => (
                  <div key={item.key} className="toggle-row">
                    <div>
                      <div className="toggle-row__title">{item.title}</div>
                      <div className="toggle-row__desc">{item.desc}</div>
                    </div>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={Boolean(prefs[item.key])}
                        onChange={() => handleTogglePref(item.key)}
                        aria-label={item.title}
                      />
                      <span className="switch__track" />
                    </label>
                  </div>
                ))}
              </div>
            </section>
          )}

          {activeSection === 'appearance' && (
            <section className="card settings-section" aria-label="Appearance settings">
              <div className="settings-section__header">
                <h2 className="section-heading">Appearance</h2>
                <p className="section-sub">
                  Switch between clean Light mode and low-glare Dark mode across every Kintra screen.
                </p>
              </div>

              <div className="theme-cards" role="radiogroup" aria-label="Theme preference">
                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === 'light'}
                  className={`theme-choice${theme === 'light' ? ' theme-choice--active' : ''}`}
                  onClick={() => {
                    setTheme('light');
                    toast.info('Theme updated', 'Switched to Light theme.');
                  }}
                >
                  <div className="theme-choice__title">
                    <Sun size={18} aria-hidden="true" />
                    <span>Light mode</span>
                  </div>
                  <p className="theme-choice__desc">
                    Crisp white surfaces, cool slate borders, and high-contrast indigo accents for daytime focus.
                  </p>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={theme === 'dark'}
                  className={`theme-choice${theme === 'dark' ? ' theme-choice--active' : ''}`}
                  onClick={() => {
                    setTheme('dark');
                    toast.info('Theme updated', 'Switched to Dark theme.');
                  }}
                >
                  <div className="theme-choice__title">
                    <Moon size={18} aria-hidden="true" />
                    <span>Dark mode</span>
                  </div>
                  <p className="theme-choice__desc">
                    Deep navy surfaces with balanced slate contrast engineered for low-light sessions.
                  </p>
                </button>
              </div>
            </section>
          )}

          {activeSection === 'session' && (
            <section className="card settings-section" aria-label="Session and logout">
              <div className="settings-section__header">
                <h2 className="section-heading">Session &amp; Logout</h2>
                <p className="section-sub">
                  Review your signed-in account and safely end your current Kintra session.
                </p>
              </div>

              <div className="profile-meta-list">
                <div className="profile-meta-row">
                  <User size={16} aria-hidden="true" />
                  <span>
                    Signed in as <strong>{user?.name}</strong> ({user?.email})
                  </span>
                </div>
                <div className="profile-meta-row">
                  <Info size={16} aria-hidden="true" />
                  <span>
                    Data mode: <strong>{isMockMode ? 'Demo mode (local mock services)' : 'Live Express API'}</strong>
                  </span>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => setLogoutDialogOpen(true)}
                >
                  <LogOut size={16} aria-hidden="true" />
                  <span>Log out of Kintra</span>
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign out of Kintra?"
        description="You will need to sign in again to access your employee dashboard, analytics, and social feed."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        variant="danger"
        isSubmitting={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}
