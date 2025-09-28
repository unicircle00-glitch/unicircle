import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Hook to sync profile image updates across the application in real-time
 * Ensures images update immediately in: header/avatar, profile pages, cards, chat, events
 */
export const useProfileImageSync = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user?.id) return;

    console.log('🔄 Setting up comprehensive profile image sync for user:', user.id);

    // Subscribe to profile updates for current user
    const currentUserChannel = supabase
      .channel('profile-image-sync-current')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          console.log('🖼️ Current user profile image updated:', payload);
          
          // Force refresh all profile-related queries
          queryClient.invalidateQueries({ queryKey: ['profiles'] });
          queryClient.invalidateQueries({ queryKey: ['profile', user.id] });
          queryClient.invalidateQueries({ queryKey: ['current-profile'] });
          
          // Invalidate queries that show avatars in lists
          queryClient.invalidateQueries({ queryKey: ['activities'] });
          queryClient.invalidateQueries({ queryKey: ['tutors'] });
          queryClient.invalidateQueries({ queryKey: ['network'] });
          queryClient.invalidateQueries({ queryKey: ['official-profiles'] });
          
          // Chat and conversations
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
          queryClient.invalidateQueries({ queryKey: ['messages'] });
          queryClient.invalidateQueries({ queryKey: ['group-chat'] });
          
          // Events where user appears as organizer or participant
          queryClient.invalidateQueries({ queryKey: ['events'] });
          queryClient.invalidateQueries({ queryKey: ['my-events'] });
          queryClient.invalidateQueries({ queryKey: ['event-participants'] });
          
          // Friendships and contacts
          queryClient.invalidateQueries({ queryKey: ['friendships'] });
          queryClient.invalidateQueries({ queryKey: ['contacts'] });
        }
      )
      .subscribe();

    // Subscribe to profile updates for all users to catch changes in conversations/events
    const allUsersChannel = supabase
      .channel('profile-image-sync-all')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          console.log('🖼️ Any user profile image updated:', payload?.new?.user_id);
          
          // Only invalidate queries that might show other users' avatars
          queryClient.invalidateQueries({ queryKey: ['conversations'] });
          queryClient.invalidateQueries({ queryKey: ['messages'] });
          queryClient.invalidateQueries({ queryKey: ['group-chat'] });
          queryClient.invalidateQueries({ queryKey: ['event-participants'] });
          queryClient.invalidateQueries({ queryKey: ['activities'] });
          queryClient.invalidateQueries({ queryKey: ['tutors'] });
          queryClient.invalidateQueries({ queryKey: ['network'] });
          queryClient.invalidateQueries({ queryKey: ['friendships'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(currentUserChannel);
      supabase.removeChannel(allUsersChannel);
    };
  }, [user?.id, queryClient]);
};