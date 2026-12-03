import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Search } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getInitials } from '../utils/tableHelpers';
import { DemoBadge } from './DemoBadge';
import { Logo } from './Logo';
import { NotificationPanel } from './NotificationPanel';
import { ThemeToggle } from './ThemeToggle';

export function Navbar({ onOpenSidebar }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  function handleSearchSubmit(event) {
    event.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      navigate('/employees');
      return;
    }
    navigate(`/employees?search=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="navbar">
      <div className="navbar__left">
        <button
          type="button"
          className="btn btn--ghost btn--icon navbar__menu-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={20} aria-hidden="true" />
        </button>

        <div className="navbar__mobile-logo">
          <Link to="/dashboard" aria-label="Kintra Dashboard">
            <Logo />
          </Link>
        </div>

        <form
          className="navbar__search"
          role="search"
          aria-label="Search employees"
          onSubmit={handleSearchSubmit}
        >
          <span className="navbar__search-icon" aria-hidden="true">
            <Search size={16} />
          </span>
          <input
            type="search"
            className="navbar__search-input"
            placeholder="Search employees by name, email, or team..."
            aria-label="Search employees by name, email, or team"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </form>
      </div>

      <div className="navbar__right">
        <DemoBadge />
        <NotificationPanel />
        <ThemeToggle compact />

        <Link to="/profile" className="navbar__profile" aria-label={`Open profile for ${user?.name || 'current user'}`}>
          <span className="navbar__avatar">
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt={`${user.name} avatar`} />
            ) : (
              getInitials(user?.name)
            )}
          </span>
          <span className="navbar__user-meta">
            <span className="navbar__user-name">{user?.name || 'Team Member'}</span>
            <span className="navbar__user-role">{user?.role || 'Employee'}</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
