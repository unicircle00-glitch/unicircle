import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface GroupChatParticipant {
  id: string;
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  joined_at: string;
  is_muted: boolean;
  muted_until: string | null;
  muted_by: string | null;
}

export interface GroupChat {
  id: string;
  event_id: string;
  title: string;
  description: string | null;
  is_active: boolean;
  created_by: string;
  created_at: string;
  participants: GroupChatParticipant[];
}

export interface ChatModerator {
  id: string;
  conversation_id: string;
  user_id: string;
  can_delete_messages: boolean;
  can_mute_users: boolean;
  can_remove_users: boolean;
}

export const useGroupChat = (eventId?: string) => {
  const { user } = useAuth();
  const [groupChat, setGroupChat] = useState<GroupChat | null>(null);
  const [participants, setParticipants] = useState<GroupChatParticipant[]>([]);
  const [moderators, setModerators] = useState<ChatModerator[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModerator, setIsModerator] = useState(false);

  const fetchGroupChat = async () => {
    if (!user || !eventId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // Fetch group chat for event
      const { data: chat, error: chatError } = await supabase
        .from('conversations')
        .select(`
          id,
          event_id,
          title,
          description,
          is_active,
          created_by,
          created_at
        `)
        .eq('event_id', eventId)
        .eq('conversation_type', 'group')
        .maybeSingle();

      if (chatError) throw chatError;

      if (chat) {
        setGroupChat(chat as GroupChat);

        // Fetch participants
        const { data: participantsData, error: participantsError } = await supabase
          .from('group_chat_participants')
          .select(`
            id,
            user_id,
            joined_at,
            is_muted,
            muted_until,
            muted_by,
            profiles!group_chat_participants_user_id_fkey(
              display_name,
              avatar_url
            )
          `)
          .eq('conversation_id', chat.id);

        if (participantsError) throw participantsError;

        // Transform participants data
        const transformedParticipants: GroupChatParticipant[] = participantsData?.map(p => ({
          id: p.id,
          user_id: p.user_id,
          display_name: (p.profiles as any)?.display_name || null,
          avatar_url: (p.profiles as any)?.avatar_url || null,
          joined_at: p.joined_at,
          is_muted: p.is_muted,
          muted_until: p.muted_until,
          muted_by: p.muted_by
        })) || [];

        const uniqueByUser = Object.values(
          (transformedParticipants || []).reduce((acc, p) => {
            if (!acc[p.user_id]) acc[p.user_id] = p;
            return acc;
          }, {} as Record<string, GroupChatParticipant>)
        );

        setParticipants(uniqueByUser as GroupChatParticipant[]);

        // Fetch moderators
        const { data: moderatorsData, error: moderatorsError } = await supabase
          .from('chat_moderators')
          .select('*')
          .eq('conversation_id', chat.id);

        if (moderatorsError) throw moderatorsError;

        setModerators(moderatorsData || []);

        // Check if current user is moderator
        const userIsModerator = moderatorsData?.some(m => m.user_id === user.id) || false;
        setIsModerator(userIsModerator);
      } else {
        setGroupChat(null);
        setParticipants([]);
        setModerators([]);
        setIsModerator(false);
      }
    } catch (error) {
      console.error('Error fetching group chat:', error);
      setGroupChat(null);
      setParticipants([]);
      setModerators([]);
      setIsModerator(false);
    } finally {
      setLoading(false);
    }
  };

  const createGroupChat = async (): Promise<string | null> => {
    if (!user || !eventId) return null;

    try {
      const { data, error } = await supabase.rpc('create_event_group_chat', {
        event_id_param: eventId
      });

      if (error) throw error;

      // Refresh data
      await fetchGroupChat();

      return data;
    } catch (error) {
      console.error('Error creating group chat:', error);
      return null;
    }
  };

  const muteParticipant = async (participantUserId: string, duration?: number): Promise<boolean> => {
    if (!user || !groupChat || !isModerator) return false;

    try {
      const muteUntil = duration ? new Date(Date.now() + duration * 60 * 1000).toISOString() : null;

      const { error } = await supabase
        .from('group_chat_participants')
        .update({
          is_muted: true,
          muted_until: muteUntil,
          muted_by: user.id
        })
        .eq('conversation_id', groupChat.id)
        .eq('user_id', participantUserId);

      if (error) throw error;

      // Refresh participants
      await fetchGroupChat();
      return true;
    } catch (error) {
      console.error('Error muting participant:', error);
      return false;
    }
  };

  const unmuteParticipant = async (participantUserId: string): Promise<boolean> => {
    if (!user || !groupChat || !isModerator) return false;

    try {
      const { error } = await supabase
        .from('group_chat_participants')
        .update({
          is_muted: false,
          muted_until: null,
          muted_by: null
        })
        .eq('conversation_id', groupChat.id)
        .eq('user_id', participantUserId);

      if (error) throw error;

      // Refresh participants
      await fetchGroupChat();
      return true;
    } catch (error) {
      console.error('Error unmuting participant:', error);
      return false;
    }
  };

  const removeParticipant = async (participantUserId: string): Promise<boolean> => {
    if (!user || !groupChat || !isModerator) return false;

    try {
      const { error } = await supabase
        .from('group_chat_participants')
        .delete()
        .eq('conversation_id', groupChat.id)
        .eq('user_id', participantUserId);

      if (error) throw error;

      // Refresh participants
      await fetchGroupChat();
      return true;
    } catch (error) {
      console.error('Error removing participant:', error);
      return false;
    }
  };

  const deleteMessage = async (messageId: string): Promise<boolean> => {
    if (!user || !isModerator) return false;

    try {
      const { error } = await supabase
        .from('messages')
        .update({
          is_deleted: true,
          deleted_at: new Date().toISOString(),
          deleted_by: user.id
        })
        .eq('id', messageId);

      if (error) throw error;

      return true;
    } catch (error) {
      console.error('Error deleting message:', error);
      return false;
    }
  };

  const disableGroupChat = async (): Promise<boolean> => {
    if (!user || !groupChat || !isModerator) return false;

    try {
      const { error } = await supabase
        .from('conversations')
        .update({ is_active: false })
        .eq('id', groupChat.id);

      if (error) throw error;

      // Refresh data
      await fetchGroupChat();
      return true;
    } catch (error) {
      console.error('Error disabling group chat:', error);
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;

    if (mounted && eventId) {
      fetchGroupChat();
    }

    return () => {
      mounted = false;
    };
  }, [user, eventId]);

  // Subscribe to real-time changes for participants and moderators
  useEffect(() => {
    if (!user || !groupChat?.id) return;

    let mounted = true;

    const channel = supabase
      .channel(`group_chat_realtime_${groupChat.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public', 
          table: 'group_chat_participants',
          filter: `conversation_id=eq.${groupChat.id}`
        },
        (payload) => {
          console.log('Real-time participant change:', payload);
          if (mounted) {
            fetchGroupChat();
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_moderators',
          filter: `conversation_id=eq.${groupChat.id}`
        },
        (payload) => {
          console.log('Real-time moderator change:', payload);
          if (mounted) {
            fetchGroupChat();
          }
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [user, groupChat?.id]);

  return {
    groupChat,
    participants,
    moderators,
    loading,
    isModerator,
    createGroupChat,
    muteParticipant,
    unmuteParticipant,
    removeParticipant,
    deleteMessage,
    disableGroupChat,
    refetch: fetchGroupChat
  };
};