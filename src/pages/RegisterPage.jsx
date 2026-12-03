import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Trash2,
  User,
} from 'lucide-react';
import { AuthShowcase } from '../components/AuthShowcase';
import { DemoBadge } from '../components/DemoBadge';
import { Logo } from '../components/Logo';
import { PasswordStrength } from '../components/PasswordStrength';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import {
  validateAvatarFile,
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validatePassword,
  validateRegisterForm,
} from '../utils/validation';

export function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const toast = useToast();
  const fileInputRef = useRef(null);

  const [values, setValues] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  function validateField(field, nextValues) {
    switch (field) {
      case 'name':
        return validateFullName(nextValues.name);
      case 'email':
        return validateEmail(nextValues.email);
      case 'password':
        return validatePassword(nextValues.password, { requireStrong: true });
      case 'confirmPassword':
        return validateConfirmPassword(nextValues.password, nextValues.confirmPassword);
      default:
        return '';
    }
  }

  function handleChange(event) {
    const { name, value } = event.target;
    const nextValues = { ...values, [name]: value };
    setValues(nextValues);
    setServerError('');

    if (touched[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: validateField(name, nextValues),
        ...(name === 'password' && touched.confirmPassword
          ? {
              confirmPassword: validateConfirmPassword(
                nextValues.password,
                nextValues.confirmPassword
              ),
            }
          : {}),
      }));
    }
  }

  function handleBlur(event) {
    const { name } = event.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({
      ...prev,
      [name]: validateField(name, values),
    }));
  }

  function handleAvatarSelect(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    const validationError = validateAvatarFile(file);
    if (validationError) {
      setErrors((prev) => ({ ...prev, avatar: validationError }));
      event.target.value = '';
      return;
    }

    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }

    setErrors((prev) => ({ ...prev, avatar: '' }));
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  function handleAvatarRemove() {
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarFile(null);
    setAvatarPreview('');
    setErrors((prev) => ({ ...prev, avatar: '' }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const formErrors = validateRegisterForm({ ...values, avatarFile });
    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    setErrors(formErrors);

    if (Object.keys(formErrors).length > 0) {
      return;
    }

    setIsSubmitting(true);
    try {
      // authService.register strictly sends ONLY { name, email, password } (plus optional avatar file)
      await register({
        name: values.name,
        email: values.email,
        password: values.password,
        avatarFile,
      });

      toast.success('Account created', 'Your profile is ready. Please sign in to continue.');
      navigate('/login', {
        replace: true,
        state: { registeredEmail: values.email.trim().toLowerCase() },
      });
    } catch (err) {
      setServerError(err?.message || 'Unable to create your account right now.');
      if (err?.fieldErrors) {
        setErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <AuthShowcase mode="register" />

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
          <section className="auth-card" aria-labelledby="register-heading">
            <div className="auth-card__header">
              <h1 id="register-heading" className="auth-card__title">
                Create your account
              </h1>
              <p className="auth-card__subtitle">
                Join your organization on Kintra to connect with teammates.
              </p>
            </div>

            {serverError && (
              <div className="alert alert--danger" role="alert">
                <AlertCircle size={18} className="alert__icon" aria-hidden="true" />
                <span>{serverError}</span>
              </div>
            )}

            <form className="form-stack" onSubmit={handleSubmit} noValidate>
              {/* Optional Profile Picture */}
              <div className="field">
                <span className="field__label">
                  Profile picture <span className="field__optional">(optional)</span>
                </span>
                <div className="avatar-upload">
                  <div className="avatar-upload__preview">
                    {avatarPreview ? (
                      <img src={avatarPreview} alt="Selected profile preview" />
                    ) : (
                      <Camera size={22} aria-hidden="true" />
                    )}
                  </div>
                  <div className="avatar-upload__body">
                    <div className="avatar-upload__actions">
                      <input
                        ref={fileInputRef}
                        id="register-avatar"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="avatar-upload__file-input"
                        onChange={handleAvatarSelect}
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={isSubmitting}
                      >
                        {avatarPreview ? 'Change photo' : 'Upload photo'}
                      </button>
                      {avatarPreview && (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          onClick={handleAvatarRemove}
                          disabled={isSubmitting}
                        >
                          <Trash2 size={14} aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>
                    <span className="field__hint">JPG, PNG, or WebP up to 5 MB.</span>
                  </div>
                </div>
                {errors.avatar && (
                  <p className="field__error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.avatar}</span>
                  </p>
                )}
              </div>

              {/* Full Name */}
              <div className="field">
                <label htmlFor="register-name" className="field__label">
                  Full name
                </label>
                <div className="field__input-wrap">
                  <span className="field__icon-left" aria-hidden="true">
                    <User size={17} />
                  </span>
                  <input
                    id="register-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Jordan Alvarez"
                    className="field__input field__input--with-left-icon"
                    value={values.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? 'register-name-error' : undefined}
                    required
                  />
                </div>
                {errors.name && (
                  <p id="register-name-error" className="field__error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.name}</span>
                  </p>
                )}
              </div>

              {/* Email */}
              <div className="field">
                <label htmlFor="register-email" className="field__label">
                  Work email
                </label>
                <div className="field__input-wrap">
                  <span className="field__icon-left" aria-hidden="true">
                    <Mail size={17} />
                  </span>
                  <input
                    id="register-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="jordan@company.com"
                    className="field__input field__input--with-left-icon"
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'register-email-error' : undefined}
                    required
                  />
                </div>
                {errors.email && (
                  <p id="register-email-error" className="field__error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>

              {/* Password */}
              <div className="field">
                <label htmlFor="register-password" className="field__label">
                  Password
                </label>
                <div className="field__input-wrap">
                  <span className="field__icon-left" aria-hidden="true">
                    <Lock size={17} />
                  </span>
                  <input
                    id="register-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    className="field__input field__input--with-left-icon field__input--with-right-action"
                    value={values.password}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={errors.password ? 'register-password-error' : undefined}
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
                <PasswordStrength password={values.password} />
                {errors.password && (
                  <p id="register-password-error" className="field__error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.password}</span>
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div className="field">
                <label htmlFor="register-confirm-password" className="field__label">
                  Confirm password
                </label>
                <div className="field__input-wrap">
                  <span className="field__icon-left" aria-hidden="true">
                    <Lock size={17} />
                  </span>
                  <input
                    id="register-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    className="field__input field__input--with-left-icon field__input--with-right-action"
                    value={values.confirmPassword}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    disabled={isSubmitting}
                    aria-invalid={Boolean(errors.confirmPassword)}
                    aria-describedby={
                      errors.confirmPassword ? 'register-confirm-error' : undefined
                    }
                    required
                  />
                  <button
                    type="button"
                    className="field__toggle-btn"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                    }
                    disabled={isSubmitting}
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} aria-hidden="true" />
                    ) : (
                      <Eye size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p id="register-confirm-error" className="field__error" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{errors.confirmPassword}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                className="btn btn--primary btn--full"
                disabled={isSubmitting}
              >
                {isSubmitting && <span className="spinner" aria-hidden="true" />}
                <span>{isSubmitting ? 'Creating account...' : 'Create account'}</span>
              </button>
            </form>

            <p className="auth-card__footer">
              Already have an account? <Link to="/login">Sign in</Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
