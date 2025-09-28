import { useState, useEffect } from 'react';
import { useConversations } from './useConversations';
import { useNotifications } from './useNotifications';

export const useTotalUnreadCount = () => {
  const { conversations } = useConversations();
  const { unreadCount: notificationCount } = useNotifications();
  const [totalConversationUnread, setTotalConversationUnread] = useState(0);

  useEffect(() => {
    const total = conversations.reduce((sum, conv) => sum + conv.unread_count, 0);
    setTotalConversationUnread(total);
  }, [conversations]);

  return {
    conversationUnreadCount: totalConversationUnread,
    notificationUnreadCount: notificationCount,
    totalUnreadCount: totalConversationUnread + notificationCount
  };
};