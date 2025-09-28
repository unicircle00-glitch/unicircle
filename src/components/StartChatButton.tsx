import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useMessaging } from '@/hooks/useMessaging';
import { MessageCircle, Send } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface StartChatButtonProps {
  targetUserId: string;
  targetUserName?: string;
  variant?: "default" | "outline" | "ghost" | "link" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  children?: React.ReactNode;
  className?: string;
  initialMessage?: string;
}

export const StartChatButton = ({ 
  targetUserId, 
  targetUserName,
  variant = "outline",
  size = "sm",
  children,
  className,
  initialMessage
}: StartChatButtonProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { startConversationWithUser, sending } = useMessaging();
  const [isStarting, setIsStarting] = useState(false);

  const handleStartChat = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (user.id === targetUserId) {
      return; // Can't chat with yourself
    }

    setIsStarting(true);

    try {
      const conversationId = await startConversationWithUser(targetUserId);
      
      if (conversationId) {
        navigate(`/chat/${conversationId}`);
      }
    } catch (error) {
      console.error('Error starting chat:', error);
    } finally {
      setIsStarting(false);
    }
  };

  // Don't render if trying to chat with yourself
  if (user?.id === targetUserId) {
    return null;
  }

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleStartChat}
      disabled={sending || isStarting}
      className={className}
    >
      {children || (
        <>
          <MessageCircle className="w-4 h-4 mr-2" />
          {isStarting ? 'Avviando...' : `Contatta${targetUserName ? ` ${targetUserName}` : ''}`}
        </>
      )}
    </Button>
  );
};