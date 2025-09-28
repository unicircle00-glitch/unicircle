import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useConversations } from './useConversations';
import { toast } from '@/hooks/use-toast';

export interface SendMessageOptions {
  recipientUserId: string;
  content: string;
  messageType?: 'text' | 'link';
  linkUrl?: string;
  linkTitle?: string;
}

export const useMessaging = () => {
  const { user } = useAuth();
  const { getOrCreateConversation, fetchConversations } = useConversations();
  const [sending, setSending] = useState(false);

  const sendDirectMessage = async (options: SendMessageOptions): Promise<{ success: boolean; conversationId?: string; error?: string }> => {
    if (!user) {
      return { success: false, error: 'Utente non autenticato' };
    }

    if (!options.content.trim()) {
      return { success: false, error: 'Il messaggio non può essere vuoto' };
    }

    if (user.id === options.recipientUserId) {
      return { success: false, error: 'Non puoi inviare messaggi a te stesso' };
    }

    setSending(true);

    try {
      // Step 1: Get or create the conversation
      console.log('Creating/getting conversation with user:', options.recipientUserId);
      const conversationId = await getOrCreateConversation(options.recipientUserId);
      
      if (!conversationId) {
        throw new Error('Impossibile creare la conversazione');
      }

      console.log('Conversation ID:', conversationId);

      // Step 2: Send the message
      const messageData: any = {
        conversation_id: conversationId,
        sender_id: user.id,
        content: options.content.trim(),
        message_type: options.messageType || 'text'
      };

      if (options.messageType === 'link') {
        messageData.link_url = options.linkUrl;
        messageData.link_title = options.linkTitle;
      }

      const { error: messageError } = await supabase
        .from('messages')
        .insert(messageData);

      if (messageError) throw messageError;

      console.log('Message sent successfully');

      // Step 3: Immediate refresh for sender to see the chat
      // The upsert function ensures both users see it, trigger real-time for recipient
      await fetchConversations();

      return { success: true, conversationId };

    } catch (error: any) {
      console.error('Error sending message:', error);
      
      let errorMessage = 'Errore nell\'invio del messaggio';
      
      if (error.message?.includes('blocked')) {
        errorMessage = 'Non puoi inviare messaggi a questo utente';
      } else if (error.message?.includes('yourself')) {
        errorMessage = 'Non puoi inviare messaggi a te stesso';
      }

      return { success: false, error: errorMessage };
    } finally {
      setSending(false);
    }
  };

  const startConversationWithUser = async (recipientUserId: string): Promise<string | null> => {
    try {
      // Just create the conversation without sending a message
      const conversationId = await getOrCreateConversation(recipientUserId);
      return conversationId;
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast({
        title: "Errore",
        description: "Impossibile avviare la conversazione",
        variant: "destructive"
      });
      return null;
    }
  };

  return {
    sendDirectMessage,
    startConversationWithUser,
    sending
  };
};