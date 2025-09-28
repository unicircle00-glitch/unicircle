import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, userData: any) => Promise<{ error: any }>;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  resetPasswordForEmail: (email: string) => Promise<{ error: any }>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    
    // DIAGNOSTICA per onAuthStateChange
    console.log('🔄 Setup onAuthStateChange listener');
    
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('🔔 Auth state change:', event, 'session:', !!session, 'pathname:', window.location.pathname);
        
        if (mounted) {
          setSession(session);
          setUser(session?.user ?? null);
          setLoading(false);
          
          // Special handling for password recovery
          if (event === 'PASSWORD_RECOVERY' && session?.user) {
            console.log('🔑 PASSWORD_RECOVERY event detected');
            return; // Don't redirect during password recovery
          }
          
          // Handle auto redirect after regular login - but NOT during password reset flow
          if (event === 'SIGNED_IN' && session?.user && window.location.pathname !== '/reset-password') {
            console.log('👤 SIGNED_IN event - checking for redirect');
            const returnTo = sessionStorage.getItem('auth_return_to');
            if (returnTo && window.location.pathname === '/auth') {
              console.log('🔄 Redirecting to:', returnTo);
              sessionStorage.removeItem('auth_return_to');
              setTimeout(() => {
                window.location.href = returnTo;
              }, 100);
            }
            // Se non siamo sulla pagina auth e non c'è returnTo, evita redirect automatici
            // durante il flusso di reset password
          } else if (event === 'SIGNED_IN' && session?.user && window.location.pathname === '/reset-password') {
            console.log('🔑 SIGNED_IN durante reset password - non fare redirect');
          }
        }
      }
    );

    // THEN check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('📊 Initial session check:', !!session);
      if (mounted) {
        setSession(session);
        setUser(session?.user ?? null);
        setLoading(false);
      }
    });

    return () => {
      console.log('🧹 Cleanup auth listeners');
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signUp = async (email: string, password: string, userData: any) => {
    const redirectUrl = `https://unicircle.it/verify`;
    
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: redirectUrl,
        data: userData
      }
    });
    return { error };
  };

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    return { error };
  };

  const resetPasswordForEmail = async (email: string) => {
    console.log('🔧 resetPasswordForEmail called with:', email);
    
    // First, sign out to ensure no existing session interferes
    try {
      await supabase.auth.signOut();
      console.log('🚪 Signed out before password reset to ensure fresh token');
    } catch (signOutError) {
      console.log('⚠️ Sign out error (may be expected):', signOutError);
    }
    
    const redirectTo = 'https://unicircle.it/reset-password';
    console.log('📍 Redirect URL:', redirectTo);
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: redirectTo
    });
    
    console.log('📧 Reset email result:', error?.message || 'success');
    
    if (!error) {
      console.log('✅ Email sent successfully to:', email);
      console.log('🔗 Check your email and click the link to be redirected to:', redirectTo);
    }
    
    return { error };
  };

  const signOut = async () => {
    try {
      console.log('🚪 Starting signOut process');
      
      // Clear state first
      setUser(null);
      setSession(null);
      
      // Then sign out from Supabase
      const { error } = await supabase.auth.signOut();
      
      if (error) {
        console.error('❌ SignOut error:', error);
        // Even if there's an error, we've cleared the state
        // This handles cases where the session is already invalid
      } else {
        console.log('✅ SignOut successful');
      }
      
      // Clear any stored auth return path
      sessionStorage.removeItem('auth_return_to');
      
    } catch (error) {
      console.error('❌ SignOut failed:', error);
      // Clear state anyway to prevent stuck authentication state
      setUser(null);
      setSession(null);
      sessionStorage.removeItem('auth_return_to');
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      loading,
      signUp,
      signIn,
      signOut,
      resetPasswordForEmail
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};