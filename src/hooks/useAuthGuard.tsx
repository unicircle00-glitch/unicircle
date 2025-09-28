import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

interface UseAuthGuardOptions {
  redirectTo?: string;
  requireAuth?: boolean;
  onRedirect?: () => void;
}

export const useAuthGuard = ({ 
  redirectTo = '/auth', 
  requireAuth = true,
  onRedirect 
}: UseAuthGuardOptions = {}) => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (!loading && requireAuth && !user) {
      // Save current path for redirect after login
      const returnPath = location.pathname + location.search;
      sessionStorage.setItem('auth_return_to', returnPath);
      
      // Call optional callback
      if (onRedirect) {
        onRedirect();
      }
      
      // Redirect to auth page
      navigate(redirectTo, { replace: true });
    }
  }, [user, loading, requireAuth, navigate, redirectTo, location, onRedirect]);

  return { 
    user, 
    loading, 
    isAuthenticated: !!user,
    shouldShowContent: loading || !requireAuth || !!user
  };
};

export const useAuthRedirectHandler = () => {
  const navigate = useNavigate();
  
  const redirectToAuth = (returnTo?: string) => {
    if (returnTo) {
      sessionStorage.setItem('auth_return_to', returnTo);
    }
    navigate('/auth');
  };

  const redirectToProfile = (userId: string) => {
    const profilePath = `/profilo-utente/${userId}`;
    sessionStorage.setItem('auth_return_to', profilePath);
    navigate('/auth');
  };

  const redirectToEvent = (eventId: string) => {
    const eventPath = `/evento/${eventId}`;
    sessionStorage.setItem('auth_return_to', eventPath);
    navigate('/auth');
  };

  return {
    redirectToAuth,
    redirectToProfile,
    redirectToEvent
  };
};

export default useAuthGuard;