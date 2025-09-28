import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface FollowedProfile {
  followed_user_id: string;
  display_name: string;
  bio: string | null;
  user_type: 'student' | 'activity' | 'tutor' | 'official';
  activity_name: string | null;
  activity_description: string | null;
  activity_category: string | null;
  address_city: string | null;
  avatar_url: string | null;
  followers_count: number;
  followed_at: string;
  is_verified: boolean;
}

// Legacy interface for backward compatibility
export interface FollowedActivity {
  activity_id: string;
  activity_name: string;
  activity_description: string | null;
  activity_category: string | null;
  address_city: string | null;
  avatar_url: string | null;
  followers_count: number;
  followed_at: string;
}

export const useActivityFollow = (activityUserId?: string) => {
  const { user } = useAuth();
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const checkFollowStatus = async () => {
    if (!user || !activityUserId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Check if user is following this activity
      const { data: followStatus, error: followError } = await supabase
        .rpc('is_following_user', {
          user_id_param: user.id,
          target_user_id_param: activityUserId
        });

      if (followError) throw followError;
      setIsFollowing(followStatus || false);

      // Get followers count
      const { data: count, error: countError } = await supabase
        .rpc('get_user_followers_count', {
          target_user_id_param: activityUserId
        });

      if (countError) throw countError;
      setFollowersCount(count || 0);
      
    } catch (error) {
      console.error('Error checking follow status:', error);
      setIsFollowing(false);
      setFollowersCount(0);
    } finally {
      setLoading(false);
    }
  };

  const toggleFollow = async (): Promise<boolean> => {
    if (!user || !activityUserId || actionLoading) return false;

    setActionLoading(true);
    try {
      if (isFollowing) {
        // Unfollow
        const { error } = await supabase
          .from('user_followers')
          .delete()
          .eq('user_id', user.id)
          .eq('activity_user_id', activityUserId);

        if (error) throw error;
        
        setIsFollowing(false);
        setFollowersCount(prev => Math.max(0, prev - 1));
        return true;
      } else {
        // Follow
        const { error } = await supabase
          .from('user_followers')
          .insert({
            user_id: user.id,
            activity_user_id: activityUserId
          });

        if (error) throw error;
        
        setIsFollowing(true);
        setFollowersCount(prev => prev + 1);
        return true;
      }
    } catch (error) {
      console.error('Error toggling follow:', error);
      return false;
    } finally {
      setActionLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;

    if (mounted && activityUserId) {
      checkFollowStatus();
    }

    return () => {
      mounted = false;
    };
  }, [user, activityUserId]);

  // Subscribe to real-time changes
  useEffect(() => {
    let mounted = true;

    if (!activityUserId || !mounted) return;

    const channel = supabase
      .channel(`user_followers_${activityUserId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_followers',
          filter: `activity_user_id=eq.${activityUserId}`
        },
        () => {
          if (mounted) {
            checkFollowStatus();
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [activityUserId]);

  return {
    isFollowing,
    followersCount,
    loading,
    actionLoading,
    toggleFollow,
    refetch: checkFollowStatus
  };
};

export const useUserFollowedProfiles = () => {
  const { user } = useAuth();
  const [followedProfiles, setFollowedProfiles] = useState<FollowedProfile[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFollowedProfiles = async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const { data, error } = await supabase
        .rpc('get_user_followed_profiles', {
          user_id_param: user.id
        });

      if (error) throw error;
      setFollowedProfiles(data || []);
    } catch (error) {
      console.error('Error fetching followed profiles:', error);
      setFollowedProfiles([]);
    } finally {
      setLoading(false);
    }
  };

  const unfollowProfile = async (profileUserId: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('user_followers')
        .delete()
        .eq('user_id', user.id)
        .eq('activity_user_id', profileUserId);

      if (error) throw error;

      // Update local state
      setFollowedProfiles(prev => 
        prev.filter(profile => profile.followed_user_id !== profileUserId)
      );

      return true;
    } catch (error) {
      console.error('Error unfollowing profile:', error);
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;

    if (mounted) {
      fetchFollowedProfiles();
    }

    return () => {
      mounted = false;
    };
  }, [user]);

  // Subscribe to real-time changes
  useEffect(() => {
    let mounted = true;

    if (!user || !mounted) return;

    const channel = supabase
      .channel(`user_followed_profiles_${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_followers',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          if (mounted) {
            fetchFollowedProfiles();
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [user]);

  return {
    followedProfiles,
    loading,
    unfollowProfile,
    refetch: fetchFollowedProfiles
  };
};

// Legacy hook for backward compatibility
export const useUserFollowedActivities = () => {
  const { followedProfiles, loading, unfollowProfile, refetch } = useUserFollowedProfiles();
  
  // Convert new format to legacy format for activities only
  const followedActivities: FollowedActivity[] = followedProfiles
    .filter(profile => profile.user_type === 'activity')
    .map(profile => ({
      activity_id: profile.followed_user_id,
      activity_name: profile.activity_name || profile.display_name,
      activity_description: profile.activity_description,
      activity_category: profile.activity_category,
      address_city: profile.address_city,
      avatar_url: profile.avatar_url,
      followers_count: profile.followers_count,
      followed_at: profile.followed_at,
    }));

  const unfollowActivity = async (activityUserId: string): Promise<boolean> => {
    return unfollowProfile(activityUserId);
  };

  return {
    followedActivities,
    loading,
    unfollowActivity,
    refetch
  };
};