import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface Conversation {
  conversation_id: string;
  other_user_id: string | null;
  other_user_display_name: string | null;
  other_user_avatar_url: string | null;
  last_message_content: string;
  last_message_sender_id: string | null;
  last_message_created_at: string;
  unread_count: number;
  conversation_type: string;
  title: string | null;
  event_id: string | null;
  is_active: boolean;
}

export const useConversations = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const { data, error } = await supabase.rpc('get_user_conversations');
      if (error) throw error;
      setConversations(data || []);
    } catch (error) {
      console.error('Error fetching conversations:', error);
      setConversations([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const getOrCreateConversation = async (otherUserId: string): Promise<string | null> => {
    try {
      // Use the new upsert function that ensures immediate visibility for both users
      const { data, error } = await supabase.rpc('upsert_direct_conversation', {
        other_user_id: otherUserId
      });
      
      if (error) {
        console.error('Error upserting conversation:', error);
        throw new Error(error.message);
      }
      
      // Immediate refresh to show the conversation
      await fetchConversations();
      
      return data;
    } catch (error) {
      console.error('Error getting/creating conversation:', error);
      // Re-throw so callers can surface the real error
      throw error;
    }
  };

  const getTotalUnreadCount = (): number => {
    if (!user || !conversations) return 0;
    return conversations.reduce((total, conv) => total + conv.unread_count, 0);
  };

  useEffect(() => {
    let mounted = true;
    if (user && mounted) {
      fetchConversations();
    }
    return () => {
      mounted = false;
    };
  }, [user?.id, fetchConversations]);

  // Subscribe to real-time changes for conversations  
  useEffect(() => {
    let mounted = true;
    
    if (!user || !mounted) return;

    console.log('Setting up conversations realtime subscription for user:', user.id);

    // Create unique channel name to prevent conflicts
    const channelName = `conversations_${user.id}_${Date.now()}`;
    const conversationsChannel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'conversations'
        },
        (payload) => {
          console.log('Conversation change:', payload.eventType, payload);
          const conv = payload.new || payload.old as any;
          if (conv && (conv.user1_id === user.id || conv.user2_id === user.id || conv.created_by === user.id)) {
            if (mounted) {
              console.log('Conversation change affects current user, refreshing...');
              setTimeout(() => fetchConversations(), 200);
            }
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages'
        },
        (payload) => {
          console.log('New message received:', payload);
          if (mounted) {
            setTimeout(() => fetchConversations(), 100);
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'message_reads'
        },
        (payload) => {
          console.log('Message read status changed:', payload);
          if (mounted) {
            setTimeout(() => fetchConversations(), 100);
          }
        }
      )
      .subscribe((status) => {
        console.log('Conversations realtime subscription status:', status);
        if (status === 'CHANNEL_ERROR') {
          console.warn('Conversations subscription error, will retry on next mount');
        }
      });

    return () => {
      mounted = false;
      console.log('Cleaning up conversations realtime subscription');
      supabase.removeChannel(conversationsChannel);
    };
  }, [user?.id, fetchConversations]);

  return {
    conversations,
    loading,
    fetchConversations,
    getOrCreateConversation,
    getTotalUnreadCount
  };
};