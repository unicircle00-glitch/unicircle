import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';

export const useAuthRedirect = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    // Only run when auth loading is complete and user is authenticated
    if (!loading && user) {
      // Check if there's a return path stored
      const returnTo = sessionStorage.getItem('auth_return_to');
      
      // Redirect to return path from any location after successful login
      if (returnTo && returnTo !== location.pathname) {
        sessionStorage.removeItem('auth_return_to');
        navigate(returnTo, { replace: true });
      }
      // Default redirect from auth page if no specific return path
      else if (location.pathname === '/auth' && !returnTo) {
        navigate('/', { replace: true });
      }
    }
  }, [user, loading, navigate, location.pathname]);

  return { user, loading };
};

export default useAuthRedirect;