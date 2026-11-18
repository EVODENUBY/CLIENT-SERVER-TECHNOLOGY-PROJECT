import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import type { Role } from '../../types/api';
import { PageLoader } from '../../components/ui/Feedback';

export function RequireAuth({ children, role }: { children: ReactNode; role?: Role }) {
  const { status, user } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <PageLoader label="Checking your session..." />;

  if (status === 'guest') {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (role && user?.role !== role) {
    return <Navigate to={user?.role === 'ADMIN' ? '/admin' : '/resident'} replace />;
  }

  return <>{children}</>;
}

export function RedirectIfAuthenticated({ children }: { children: ReactNode }) {
  const { status, user } = useAuth();

  if (status === 'loading') return <PageLoader label="Checking your session..." />;

  if (status === 'authenticated') {
    return <Navigate to={user?.role === 'ADMIN' ? '/admin' : '/resident'} replace />;
  }

  return <>{children}</>;
}
