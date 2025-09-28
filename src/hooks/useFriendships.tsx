import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: 'pending' | 'accepted' | 'rejected' | 'blocked';
  created_at: string;
  updated_at: string;
  accepted_at?: string;
  other_user: {
    user_id: string;
    display_name: string;
    nickname?: string;
    full_name?: string;
    avatar_url?: string;
  };
  is_requester: boolean;
}

export interface FriendshipStatus {
  status?: 'pending' | 'accepted' | 'rejected' | 'blocked';
  friendship_id?: string;
  is_requester?: boolean;
}

export const useFriendships = () => {
  const { user } = useAuth();
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFriendships = async () => {
    if (!user) {
      setFriendships([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Get all friendships where user is involved
      const { data: friendshipData, error } = await supabase
        .from('friendships')
        .select(`
          id,
          requester_id,
          addressee_id,
          status,
          created_at,
          updated_at,
          accepted_at
        `)
        .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`)
        .order('updated_at', { ascending: false });

      if (error) throw error;

      if (!friendshipData || friendshipData.length === 0) {
        setFriendships([]);
        setLoading(false);
        return;
      }

      // Get other users' profiles
      const otherUserIds = friendshipData.map(f => 
        f.requester_id === user.id ? f.addressee_id : f.requester_id
      );

      // Fetch profile data for friends (RLS will filter sensitive data)
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, display_name, nickname, full_name, avatar_url')
        .in('user_id', otherUserIds);

      if (profilesError) throw profilesError;

      // Combine friendship and profile data
      const friendshipsWithProfiles: Friendship[] = friendshipData.map(friendship => {
        const isRequester = friendship.requester_id === user.id;
        const otherUserId = isRequester ? friendship.addressee_id : friendship.requester_id;
        const otherUserProfile = profiles?.find(p => p.user_id === otherUserId);

        return {
          id: friendship.id,
          requester_id: friendship.requester_id,
          addressee_id: friendship.addressee_id,
          status: friendship.status as 'pending' | 'accepted' | 'rejected' | 'blocked',
          created_at: friendship.created_at,
          updated_at: friendship.updated_at,
          accepted_at: friendship.accepted_at,
          other_user: {
            user_id: otherUserId,
            display_name: otherUserProfile?.display_name || 'Utente',
            nickname: otherUserProfile?.nickname,
            full_name: otherUserProfile?.full_name,
            avatar_url: otherUserProfile?.avatar_url
          },
          is_requester: isRequester
        };
      });

      setFriendships(friendshipsWithProfiles);
    } catch (error) {
      console.error('Error fetching friendships:', error);
      setFriendships([]);
    } finally {
      setLoading(false);
    }
  };

  // Real-time subscription for friendships
  useEffect(() => {
    if (!user) return;

    fetchFriendships();

    const channel = supabase
      .channel('friendships-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'friendships',
          filter: `or(requester_id.eq.${user.id},addressee_id.eq.${user.id})`
        },
        (payload) => {
          console.log('Friendship change:', payload);
          fetchFriendships();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  // Send friendship request
  const sendFriendshipRequest = async (addresseeUserId: string) => {
    if (!user) return { success: false, message: 'Non autenticato' };

    try {
      const { data, error } = await supabase.rpc('send_friendship_request', {
        addressee_user_id: addresseeUserId
      });

      if (error) throw error;

      // Type guard for the response
      if (data && typeof data === 'object' && 'success' in data && 'message' in data) {
        const result = data as { success: boolean; message: string; friendship_id?: string };
        
        if (result.success) {
          fetchFriendships(); // Refresh the list
        }
        
        return result;
      }

      return { success: false, message: 'Errore nella risposta del server' };
    } catch (error: any) {
      console.error('Error sending friendship request:', error);
      const isDuplicate = error?.code === '23505' || (typeof error?.message === 'string' && error.message.toLowerCase().includes('duplicate key'));
      return { success: false, message: isDuplicate ? 'Richiesta già esistente' : 'Errore durante l\'invio della richiesta' };
    }
  };

  // Respond to friendship request
  const respondToFriendshipRequest = async (friendshipId: string, response: 'accepted' | 'rejected') => {
    if (!user) return { success: false, message: 'Non autenticato' };

    try {
      const { data, error } = await supabase.rpc('respond_to_friendship_request', {
        friendship_id_param: friendshipId,
        response: response
      });

      if (error) throw error;

      // Type guard for the response
      if (data && typeof data === 'object' && 'success' in data && 'message' in data) {
        const result = data as { success: boolean; message: string };
        
        if (result.success) {
          fetchFriendships(); // Refresh the list
        }
        
        return result;
      }

      return { success: false, message: 'Errore nella risposta del server' };
    } catch (error) {
      console.error('Error responding to friendship request:', error);
      return { success: false, message: 'Errore durante la risposta alla richiesta' };
    }
  };

  // Remove friendship
  const removeFriendship = async (friendshipId: string) => {
    if (!user) return { success: false, message: 'Non autenticato' };

    try {
      const { data, error } = await supabase.rpc('remove_friendship', {
        friendship_id_param: friendshipId
      });

      if (error) throw error;

      // Type guard for the response
      if (data && typeof data === 'object' && 'success' in data && 'message' in data) {
        const result = data as { success: boolean; message: string };
        
        if (result.success) {
          fetchFriendships(); // Refresh the list
        }
        
        return result;
      }

      return { success: false, message: 'Errore nella risposta del server' };
    } catch (error) {
      console.error('Error removing friendship:', error);
      return { success: false, message: 'Errore durante la rimozione dell\'amicizia' };
    }
  };

  // Get friendship status with another user
  const getFriendshipStatus = async (otherUserId: string): Promise<FriendshipStatus> => {
    if (!user) return {};

    try {
      const { data, error } = await supabase.rpc('get_friendship_status', {
        other_user_id: otherUserId
      });

      if (error) throw error;

      if (data && data.length > 0) {
        return {
          status: data[0].status as 'pending' | 'accepted' | 'rejected' | 'blocked',
          friendship_id: data[0].friendship_id,
          is_requester: data[0].is_requester
        };
      }

      return {};
    } catch (error) {
      console.error('Error getting friendship status:', error);
      return {};
    }
  };

  // Helper functions to filter friendships
  const getFriends = () => friendships.filter(f => f.status === 'accepted');
  const getSentRequests = () => friendships.filter(f => f.status === 'pending' && f.is_requester);
  const getReceivedRequests = () => friendships.filter(f => f.status === 'pending' && !f.is_requester);

  return {
    friendships,
    loading,
    sendFriendshipRequest,
    respondToFriendshipRequest,
    removeFriendship,
    getFriendshipStatus,
    getFriends,
    getSentRequests,
    getReceivedRequests,
    refetch: fetchFriendships
  };
};