import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useMessaging } from '@/hooks/useMessaging';
import { MessageCircle, Send } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface QuickMessageDialogProps {
  targetUserId: string;
  targetUserName: string;
  targetUserAvatar?: string;
  triggerButton?: React.ReactNode;
  variant?: "default" | "outline" | "ghost" | "link" | "destructive" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
}

export const QuickMessageDialog = ({ 
  targetUserId, 
  targetUserName,
  targetUserAvatar,
  triggerButton,
  variant = "outline",
  size = "sm"
}: QuickMessageDialogProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { sendDirectMessage, sending } = useMessaging();
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);

  const handleSendMessage = async () => {
    if (!user) {
      navigate('/auth');
      return;
    }

    if (!message.trim()) return;

    try {
      const result = await sendDirectMessage({
        recipientUserId: targetUserId,
        content: message.trim()
      });

      if (result.success && result.conversationId) {
        setOpen(false);
        setMessage('');
        navigate(`/chat/${result.conversationId}`);
      }
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  // Don't render if trying to message yourself
  if (user?.id === targetUserId) {
    return null;
  }

  const defaultTrigger = (
    <Button variant={variant} size={size}>
      <MessageCircle className="w-4 h-4 mr-2" />
      Invia messaggio
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {triggerButton || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Invia messaggio a {targetUserName}</DialogTitle>
          <DialogDescription>
            Scrivi un messaggio per iniziare una conversazione
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <Textarea
            placeholder={`Scrivi il tuo messaggio a ${targetUserName}...`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            className="min-h-[100px]"
          />
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={sending}
          >
            Annulla
          </Button>
          <Button
            onClick={handleSendMessage}
            disabled={!message.trim() || sending}
          >
            {sending ? (
              'Invio...'
            ) : (
              <>
                <Send className="w-4 h-4 mr-2" />
                Invia messaggio
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};