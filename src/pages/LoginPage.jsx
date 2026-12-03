import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Info, Lock, Mail, X } from 'lucide-react';
import { AuthShowcase } from '../components/AuthShowcase';
import { DemoBadge } from '../components/DemoBadge';
import { Logo } from '../components/Logo';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { DEMO_CREDENTIALS } from '../mocks/mockData';
import { validateEmail, validateLoginForm } from '../utils/validation';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isMockMode, authError } = useAuth();
  const toast = useToast();

  const prefilledEmail = location.state?.registeredEmail || '';
  const redirectPath = location.state?.from?.pathname || '/dashboard';

  const [values, setValues] = useState({
    email: prefilledEmail,
    password: '',
    rememberMe: true,
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(authError || '');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState(prefilledEmail);
  const [resetNotice, setResetNotice] = useState('');

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    const nextValue = type === 'checkbox' ? checked : value;
    const nextValues = { ...values, [name]: nextValue };
    setValues(nextValues);
    setServerError('');

    if (touched[name]) {
      const nextErrors = validateLoginForm(nextValues);
      setErrors((prev) => ({ ...prev, [name]: nextErrors[name] || '' }));
    }
  }

  function handleBlur(event) {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const nextErrors = validateLoginForm(values);
    setErrors((prev) => ({ ...prev, [name]: nextErrors[name] || '' }));
  }

  function handleFillDemo() {
    setValues((prev) => ({
      ...prev,
      email: DEMO_CREDENTIALS.email,
      password: DEMO_CREDENTIALS.password,
    }));
    setErrors({});
    setServerError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const formErrors = validateLoginForm(values);
    setTouched({ email: true, password: true });
    setErrors(formErrors);

    if (Object.keys(formErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await login({
        email: values.email,
        password: values.password,
        rememberMe: values.rememberMe,
      });

      const firstName = (result?.user?.name || 'there').split(' ')[0];
      toast.success(`Welcome back, ${firstName}`, 'You are now signed in to Kintra.');
      navigate(redirectPath, { replace: true });
    } catch (err) {
      setServerError(
        err?.message || 'Invalid email or password. Please verify your credentials.'
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleForgotSubmit(event) {
    event.preventDefault();
    const emailErr = validateEmail(resetEmail);
    if (emailErr) {
      setResetNotice(emailErr);
      return;
    }
    if (isMockMode) {
      setResetNotice(
        `Demo mode: Password recovery requires a backend endpoint (e.g. POST /api/auth/forgot-password). Use ${DEMO_CREDENTIALS.email} / ${DEMO_CREDENTIALS.password} to sign in.`
      );
    } else {
      setResetNotice(
        'Needs backend endpoint: connect POST /api/auth/forgot-password to send password reset emails.'
      );
    }
  }

  return (
    <div className="auth-page">
      <AuthShowcase mode="login" />

      <main className="auth-main">
        <header className="auth-topbar">
          <div className="auth-topbar__mobile-logo">
            <Logo />
          </div>
          <div className="auth-topbar__right">
            <DemoBadge />
            <ThemeToggle />
          </div>
        </header>

        <div className="auth-form-container">
          <section className="auth-card" aria-labelledby="login-heading">
            <div className="auth-card__header">
              <h1 id="login-heading" className="auth-card__title">
                Sign in to Kintra
              </h1>
              <p className="auth-card__subtitle">
                Enter your work credentials to access your team workspace.
              </p>
            </div>

            {serverError && (
              <div className="alert alert--danger" role="alert">
                <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            {isMockMode && (
              <div className="auth-demo-box">
                <div className="auth-demo-box__info">
                  <strong>Demo account</strong>
                  <div className="auth-demo-box__creds">
                    {DEMO_CREDENTIALS.email} / {DEMO_CREDENTIALS.password}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn--secondary btn--sm"
                  onClick={handleFillDemo}
                  disabled={isSubmitting}
                >
                  Use demo credentials
                </button>
              </div>
            )}

            <form className="form-stack" onSubmit={handleSubmit} noValidate>
              {/* Email */}
              <div className="field">
                <label htmlFor="login-email" className="field__label">
                  Work email
                </label>
                <div className="field__input-wrap">
                  <span className="field__icon-left" aria-hidden="true">
                    <Mail size={17} />
                  </span>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    className="field__input field__input--with-left-icon"
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'login-email-error' : undefined}
                    required
                  />
                </div>
                {errors.email && (
                  <p id="login-email-error" className="field__error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="field">
                <div className="field__header">
                  <label htmlFor="login-password" className="field__label">
                    Password
                  </label>
                  <button
                    type="button"
                    className="auth-link-btn"
                    onClick={() => {
                      setResetEmail(values.email);
                      setResetNotice('');
                      setForgotOpen(true);
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="field__input-wrap">
                  <span className="field__icon-left" aria-hidden="true">
                    <Lock size={17} />
                  </span>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="field__input field__input--with-left-icon field__input--with-right-action"
                    value={values.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'login-password-error' : undefined}
                    required
                  />
                  <button
                    type="button"
                    className="field__toggle-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    disabled={isSubmitting}
                  >
                    {showPassword ? (
                      <EyeOff size={17} aria-hidden="true" />
                    ) : (
                      <Eye size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p id="login-password-error" className="field__error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.password}</span>
                  </p>
                )}
              </div>

              {/* Remember Me */}
              <div className="auth-row-between">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    checked={values.rememberMe}
                    onChange={handleChange}
                    disabled={isSubmitting}
                  />
                  <span>Remember me on this device</span>
                </label>
              </div>

              <button
                type="submit"
                className="btn btn--primary btn--full"
                disabled={isSubmitting}
              >
                {isSubmitting && <span className="spinner" aria-hidden="true" />}
                <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
              </button>
            </form>

            <p className="auth-card__footer">
              New to Kintra? <Link to="/register">Create an account</Link>
            </p>
          </section>
        </div>
      </main>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="modal-backdrop"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setForgotOpen(false);
            }
          }}
        >
          <div
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="forgot-dialog-title"
          >
            <div className="modal-card__header">
              <h2 id="forgot-dialog-title" className="modal-card__title">
                Reset your password
              </h2>
              <button
                type="button"
                className="btn btn--ghost btn--icon"
                onClick={() => setForgotOpen(false)}
                aria-label="Close password reset dialog"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <p className="modal-card__body">
              Enter your work email below. Password reset emails will be dispatched once the
              backend recovery endpoint is connected.
            </p>

            {resetNotice && (
              <div className="alert alert--info" role="status">
                <Info size={18} className="alert__icon" aria-hidden="true" />
                <span>{resetNotice}</span>
              </div>
            )}

            <form className="form-stack" onSubmit={handleForgotSubmit} noValidate>
              <div className="field">
                <label htmlFor="reset-email" className="field__label">
                  Work email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  className="field__input"
                  placeholder="name@company.com"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  required
                />
              </div>

              <div className="modal-card__actions">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setForgotOpen(false)}
                >
                  Close
                </button>
                <button type="submit" className="btn btn--primary">
                  Check recovery status
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
