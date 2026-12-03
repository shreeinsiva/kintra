import { Logo } from './Logo';

export function AuthShowcase({ mode = 'login' }) {
  const isRegister = mode === 'register';

  return (
    <aside className="auth-showcase" aria-label="Kintra workspace overview">
      <div className="auth-showcase__grid" aria-hidden="true" />
      <div className="auth-showcase__glow" aria-hidden="true" />
      <div className="auth-showcase__glow-bottom" aria-hidden="true" />

      <div className="auth-showcase__top">
        <Logo inverse />
      </div>

      <div className="auth-showcase__body">
        <p className="auth-showcase__eyebrow">
          Employee Directory · Workplace Social Network
        </p>

        <h1 className="auth-showcase__title">
          {isRegister
            ? 'Bring every team member into one connected workspace.'
            : 'Welcome back to your team workspace.'}
        </h1>

        <p className="auth-showcase__lead">
          {isRegister
            ? 'Create your Kintra account to explore the directory, track team activity, and collaborate across departments in one calm hub.'
            : 'Sign in to check team activity, manage the employee directory, and stay caught up on announcements across your organization.'}
        </p>

        <div className="auth-preview" aria-hidden="true">
          <div className="auth-preview__header">
            <span>Workspace Snapshot</span>
            <span>People &amp; Feed</span>
          </div>

          <div className="auth-preview__metrics">
            <div className="auth-preview__metric">
              <div className="auth-preview__metric-label">Directory</div>
              <div className="auth-preview__metric-value tabular-nums">128</div>
            </div>
            <div className="auth-preview__metric">
              <div className="auth-preview__metric-label">Departments</div>
              <div className="auth-preview__metric-value tabular-nums">8</div>
            </div>
            <div className="auth-preview__metric">
              <div className="auth-preview__metric-label">Weekly Posts</div>
              <div className="auth-preview__metric-value tabular-nums">64</div>
            </div>
          </div>

          <div className="auth-preview__list">
            <div className="auth-preview__row">
              <div className="auth-preview__person">
                <span className="auth-preview__initials">EV</span>
                <span>Elena Vance</span>
              </div>
              <span className="auth-preview__role">People Operations</span>
            </div>
            <div className="auth-preview__row">
              <div className="auth-preview__person">
                <span className="auth-preview__initials">MC</span>
                <span>Marcus Chen</span>
              </div>
              <span className="auth-preview__role">Engineering</span>
            </div>
            <div className="auth-preview__row">
              <div className="auth-preview__person">
                <span className="auth-preview__initials">PN</span>
                <span>Priya Nair</span>
              </div>
              <span className="auth-preview__role">Product Design</span>
            </div>
          </div>
        </div>
      </div>

      <div className="auth-showcase__footer">
        <span>Kintra Workplace Platform</span>
        <span>Cookie &amp; JWT Ready</span>
      </div>
    </aside>
  );
}
