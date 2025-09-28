import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useConversations } from './useConversations';

export interface Contact {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  full_name?: string | null;
  nickname?: string | null;
  conversation_id: string;
  last_message_at: string;
}

export const useContacts = () => {
  const { user } = useAuth();
  const { conversations } = useConversations();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchContactsDetails = async () => {
    if (!user || !conversations.length) {
      setContacts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Get user IDs from conversations
      const userIds = conversations.map(conv => conv.other_user_id);
      
      // Fetch additional profile details for contacts (RLS will filter sensitive data)
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url, full_name, nickname')
        .in('user_id', userIds);

      if (error) throw error;

      // Combine conversation data with profile details
      const contactsWithDetails: Contact[] = conversations.map(conv => {
        const profile = profiles?.find(p => p.user_id === conv.other_user_id);
        return {
          user_id: conv.other_user_id,
          display_name: profile?.display_name || conv.other_user_display_name,
          avatar_url: profile?.avatar_url || conv.other_user_avatar_url,
          full_name: profile?.full_name,
          nickname: profile?.nickname,
          conversation_id: conv.conversation_id,
          last_message_at: conv.last_message_created_at
        };
      });

      // Sort by last message time (most recent first)
      contactsWithDetails.sort((a, b) => 
        new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime()
      );

      setContacts(contactsWithDetails);
    } catch (error) {
      console.error('Error fetching contacts:', error);
      setContacts([]);
    } finally {
      setLoading(false);
    }
  };

  const removeContact = async (contactUserId: string): Promise<boolean> => {
    try {
      // Find the conversation for this contact
      const contact = contacts.find(c => c.user_id === contactUserId);
      if (!contact) return false;

      // Delete the conversation (this will also delete associated messages due to CASCADE)
      const { error } = await supabase
        .from('conversations')
        .delete()
        .eq('id', contact.conversation_id);

      if (error) throw error;

      // Update local state
      setContacts(prev => prev.filter(c => c.user_id !== contactUserId));
      
      return true;
    } catch (error) {
      console.error('Error removing contact:', error);
      return false;
    }
  };

  useEffect(() => {
    let mounted = true;
    
    if (mounted) {
      fetchContactsDetails();
    }
    
    return () => {
      mounted = false;
    };
  }, [user, conversations]);

  return {
    contacts,
    loading,
    removeContact,
    refetch: fetchContactsDetails
  };
};