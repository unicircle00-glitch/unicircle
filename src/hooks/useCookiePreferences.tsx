import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  accepted_at: string | null;
}

export const useCookiePreferences = () => {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true,
    analytics: false,
    marketing: false,
    accepted_at: null
  });
  const [loading, setLoading] = useState(true);

  // Generate secure session ID for guests with validation
  const getSessionId = () => {
    let sessionId = sessionStorage.getItem('cookie_session_id');
    if (!sessionId) {
      // Create secure session ID with proper format and entropy
      const timestamp = Date.now();
      const randomPart = Math.random().toString(36).substr(2, 12);
      sessionId = `guest_${timestamp}_${randomPart}`;
      sessionStorage.setItem('cookie_session_id', sessionId);
    }
    return sessionId;
  };

  // Validate session ID format for security
  const isValidSessionId = (sessionId: string) => {
    return sessionId && 
           sessionId.startsWith('guest_') && 
           sessionId.length >= 20 && 
           sessionId.length <= 50;
  };

  // Load preferences
  useEffect(() => {
    const loadPreferences = async () => {
      setLoading(true);
      try {
        if (user) {
          // Load from user profile
          const { data: profile } = await supabase
            .from('profiles')
            .select('cookie_preferences')
            .eq('user_id', user.id)
            .single();
          
          if (profile?.cookie_preferences) {
            setPreferences(profile.cookie_preferences as unknown as CookiePreferences);
          }
        } else {
          // Load from localStorage for guests
          const localPrefs = localStorage.getItem('cookie_preferences');
          if (localPrefs) {
            setPreferences(JSON.parse(localPrefs));
          }
        }
      } catch (error) {
        console.error('Error loading cookie preferences:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPreferences();
  }, [user]);

  // Listen for realtime updates (for logged users)
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('profile_changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          const newProfile = payload.new as any;
          if (newProfile.cookie_preferences) {
            setPreferences(newProfile.cookie_preferences);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Save preferences
  const savePreferences = async (newPreferences: Partial<CookiePreferences>) => {
    const updatedPrefs = { 
      ...preferences, 
      ...newPreferences, 
      accepted_at: new Date().toISOString() 
    };

    try {
      if (user) {
        // Save to user profile via RPC
        await supabase.rpc('update_cookie_preferences', {
          preferences_param: updatedPrefs
        });
      } else {
        // Save to localStorage and guest table with validation
        localStorage.setItem('cookie_preferences', JSON.stringify(updatedPrefs));
        
        const sessionId = getSessionId();
        if (!isValidSessionId(sessionId)) {
          throw new Error('Invalid session ID format');
        }
        
        await supabase.from('guest_cookie_preferences').upsert({
          session_id: sessionId,
          preferences: updatedPrefs,
          updated_at: new Date().toISOString()
        });
      }

      setPreferences(updatedPrefs);
      return true;
    } catch (error) {
      console.error('Error saving cookie preferences:', error);
      return false;
    }
  };

  // Check if preferences have been set
  const hasAcceptedCookies = () => {
    return !!preferences.accepted_at;
  };

  return {
    preferences,
    loading,
    savePreferences,
    hasAcceptedCookies
  };
};

export default useCookiePreferences;