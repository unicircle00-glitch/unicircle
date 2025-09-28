import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import Navigation from '@/components/ui/navigation';
import Footer from '@/components/Footer';
import GroupChatWindow from '@/components/GroupChatWindow';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

const GroupChat = () => {
  const { conversationId } = useParams<{ conversationId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [eventId, setEventId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch event ID from conversation
  useEffect(() => {
    const fetchEventId = async () => {
      if (!conversationId) return;

      try {
        const { data, error } = await supabase
          .from('conversations')
          .select('event_id')
          .eq('id', conversationId)
          .eq('conversation_type', 'group')
          .maybeSingle();

        if (error) {
          console.error('Error fetching event ID:', error);
        }
        if (data?.event_id) {
          setEventId(data.event_id);
        }
      } catch (error) {
        console.error('Error fetching event ID:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchEventId();
  }, [conversationId]);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
    }
  }, [user, navigate]);

  if (!user || !conversationId) {
    return null;
  }

  return (
    <div className="min-h-screen">
      <Navigation />
      
      <main className="pt-20 pb-16">
        <div className="max-w-4xl mx-auto px-4">
          {/* Header */}
          <div className="flex items-center gap-4 mb-6">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/conversazioni')}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Torna alle chat
            </Button>
          </div>

          {/* Chat Window */}
          <div className="h-[600px]">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Caricamento chat di gruppo...</p>
              </div>
            ) : eventId ? (
              <GroupChatWindow 
                conversationId={conversationId} 
                eventId={eventId} 
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">Chat di gruppo non trovata</p>
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default GroupChat;