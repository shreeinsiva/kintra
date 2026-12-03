import { evaluatePasswordStrength } from '../utils/validation';

export function PasswordStrength({ password }) {
  const result = evaluatePasswordStrength(password);
  if (!password) return null;

  const segments = [1, 2, 3, 4];

  return (
    <div className="strength-meter" aria-live="polite">
      <div className="strength-meter__bars" aria-hidden="true">
        {segments.map((step) => {
          const isFilled = step <= result.score;
          return (
            <span
              key={step}
              className={`strength-meter__bar${isFilled ? ` strength-meter__bar--${result.level}` : ''}`}
            />
          );
        })}
      </div>
      <div className="strength-meter__meta">
        <span className={`strength-meter__label strength-meter__label--${result.level}`}>
          Password strength: {result.label}
        </span>
        <span className="strength-meter__tips">{result.tip}</span>
      </div>
    </div>
  );
}
