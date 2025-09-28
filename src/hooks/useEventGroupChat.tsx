import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from "@/hooks/use-toast";

interface EventGroupChatInfo {
  conversationId: string | null;
  hasGroupChat: boolean;
  organizerWantsGroupChat: boolean;
  canCreateChat: boolean;
}

export const useEventGroupChat = (eventId: string) => {
  const { user } = useAuth();
  const [chatInfo, setChatInfo] = useState<EventGroupChatInfo>({
    conversationId: null,
    hasGroupChat: false,
    organizerWantsGroupChat: false,
    canCreateChat: false
  });
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchChatInfo = async () => {
    if (!user || !eventId) {
      setLoading(false);
      return;
    }

    try {
      // Check if event exists and if organizer wants group chat
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .select('enable_group_chat, user_id')
        .eq('id', eventId)
        .single();

      if (eventError) throw eventError;

      const canCreateChat = user.id === eventData.user_id; // Only organizer can create

      // Check if group chat already exists
      const { data: conversationData, error: conversationError } = await supabase
        .from('conversations')
        .select('id')
        .eq('event_id', eventId)
        .eq('conversation_type', 'group')
        .maybeSingle();

      if (conversationError) {
        console.error('Conversation fetch error:', conversationError);
      }

      setChatInfo({
        conversationId: conversationData?.id || null,
        hasGroupChat: !!conversationData?.id,
        organizerWantsGroupChat: eventData.enable_group_chat,
        canCreateChat
      });
    } catch (error) {
      console.error('Error fetching chat info:', error);
      setChatInfo({
        conversationId: null,
        hasGroupChat: false,
        organizerWantsGroupChat: false,
        canCreateChat: false
      });
    } finally {
      setLoading(false);
    }
  };

  const createGroupChat = async (): Promise<boolean> => {
    if (!user || !eventId) return false;

    setCreating(true);
    try {
      const { data: newConversationId, error } = await supabase.rpc('create_event_group_chat', {
        event_id_param: eventId
      });

      if (error) throw error;

      // Aggiornamento ottimistico per riflettere subito lo stato
      if (newConversationId) {
        setChatInfo((prev) => ({
          ...prev,
          conversationId: newConversationId as string,
          hasGroupChat: true
        }));
      }

      toast({
        title: "Successo",
        description: "Chat di gruppo creata con successo!"
      });

      // Aggiorno anche dallo stato server per sicurezza
      await fetchChatInfo();
      return true;
    } catch (error) {
      console.error('Error creating group chat:', error);
      toast({
        title: "Errore",
        description: "Impossibile creare la chat di gruppo",
        variant: "destructive"
      });
      return false;
    } finally {
      setCreating(false);
    }
  };

  const toggleChatVisibility = async (hide: boolean): Promise<boolean> => {
    if (!chatInfo.conversationId) return false;

    try {
      const { error } = await supabase.rpc('toggle_chat_visibility', {
        conversation_id_param: chatInfo.conversationId,
        hide_chat: hide
      });

      if (error) throw error;

      toast({
        title: "Successo",
        description: hide ? "Chat nascosta dalla tua lista" : "Chat ripristinata nella tua lista"
      });

      return true;
    } catch (error) {
      console.error('Error toggling chat visibility:', error);
      toast({
        title: "Errore",
        description: "Impossibile modificare la visibilità della chat",
        variant: "destructive"
      });
      return false;
    }
  };

  useEffect(() => {
    fetchChatInfo();
  }, [user, eventId]);

  return {
    ...chatInfo,
    loading,
    creating,
    createGroupChat,
    toggleChatVisibility,
    refetch: fetchChatInfo
  };
};