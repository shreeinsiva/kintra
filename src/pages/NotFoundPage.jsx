import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function NotFoundPage() {
  const { isAuthenticated } = useAuth();

  return (
    <main className="state-screen">
      <section className="card state-card" aria-labelledby="not-found-title">
        <div className="state-card__icon" aria-hidden="true">
          <Compass size={24} />
        </div>
        <h1 id="not-found-title">Page not found</h1>
        <p className="auth-card__subtitle">
          The page you are looking for does not exist or may have moved.
        </p>
        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          className="btn btn--primary"
        >
          {isAuthenticated ? 'Back to Dashboard' : 'Go to Sign in'}
        </Link>
      </section>
    </main>
  );
}
