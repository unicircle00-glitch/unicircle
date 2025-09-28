import React from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import { useConversations } from '@/hooks/useConversations';
import { toast } from 'sonner';
import InteractiveButton from './InteractiveButton';

interface InteractiveStartChatButtonProps {
  targetUserId: string;
  targetUserName?: string;
  children: React.ReactNode;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  disabled?: boolean;
}

const InteractiveStartChatButton: React.FC<InteractiveStartChatButtonProps> = ({
  targetUserId,
  targetUserName,
  children,
  variant = "default",
  size = "default",
  className = "",
  disabled = false
}) => {
  const navigate = useNavigate();
  const { getOrCreateConversation } = useConversations();

  const handleStartChat = async () => {
    try {
      const conversationId = await getOrCreateConversation(targetUserId);
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      } else {
        toast.error('Impossibile avviare la conversazione');
      }
    } catch (error) {
      console.error('Error starting chat:', error);
      toast.error('Errore nell\'avviare la conversazione');
    }
  };

  return (
    <InteractiveButton
      onClick={handleStartChat}
      variant={variant}
      size={size}
      className={className}
      disabled={disabled}
      loginPrompt={`Accedi per contattare ${targetUserName || 'questo utente'}`}
    >
      {children}
    </InteractiveButton>
  );
};

export default InteractiveStartChatButton;