import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export const useRealtimeProfileUpdates = (onProfileUpdate?: () => void) => {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Listen for changes to profiles table that might affect privacy settings
    const channel = supabase
      .channel('profile-privacy-updates')
      .on(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'profiles'
        },
        (payload) => {
          const updatedProfile = payload.new as any;
          
          // Check if privacy_settings were updated
          if (updatedProfile.privacy_settings) {
            console.log('Profile privacy settings updated:', updatedProfile.user_id);
            
            // Trigger callback to refresh data
            if (onProfileUpdate) {
              onProfileUpdate();
            }
            
            // Emit custom event for other components to listen
            const event = new CustomEvent('profilePrivacyUpdated', {
              detail: {
                userId: updatedProfile.user_id,
                privacySettings: updatedProfile.privacy_settings
              }
            });
            window.dispatchEvent(event);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, onProfileUpdate]);

  // Hook to listen for global privacy updates
  useEffect(() => {
    const handlePrivacyUpdate = (event: CustomEvent) => {
      console.log('Privacy settings updated globally:', event.detail);
      // This can be used by components to refresh their data
    };

    window.addEventListener('profilePrivacyUpdated', handlePrivacyUpdate as EventListener);

    return () => {
      window.removeEventListener('profilePrivacyUpdated', handlePrivacyUpdate as EventListener);
    };
  }, []);
};