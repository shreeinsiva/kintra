import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ConfirmDialog } from './ConfirmDialog';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

export function AppLayout() {
  const { logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  async function handleConfirmLogout() {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.info('Signed out', 'You have been signed out of Kintra.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error('Sign out failed', err?.message || 'Unable to sign out right now.');
    } finally {
      setIsLoggingOut(false);
      setLogoutDialogOpen(false);
    }
  }

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onRequestLogout={() => setLogoutDialogOpen(true)}
      />

      <div className="app-main">
        <Navbar onOpenSidebar={() => setSidebarOpen(true)} />
        <main className="app-content">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        open={logoutDialogOpen}
        title="Sign out of Kintra?"
        description="Your active session will end and you will be redirected to the login screen."
        confirmLabel="Sign out"
        cancelLabel="Stay signed in"
        variant="danger"
        isSubmitting={isLoggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutDialogOpen(false)}
      />
    </div>
  );
}
