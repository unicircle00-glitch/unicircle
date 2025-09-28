import React, { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import EventApprovalDashboard from './EventApprovalDashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';

// Componente che mostra la dashboard di approvazione solo per le attività
export const EventsWithApprovalDashboard: React.FC = () => {
  const { user } = useAuth();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUserProfile = async () => {
      if (!user) return;

      try {
        const { data, error } = await supabase
          .from('profiles')
          .select('user_type, roles')
          .eq('user_id', user.id)
          .single();

        if (error) throw error;
        setUserProfile(data);
      } catch (error) {
        console.error('Error fetching user profile:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchUserProfile();
  }, [user]);

  // Verifica se l'utente è un'attività che può ricevere richieste di hosting
  const isActivity = userProfile?.user_type === 'activity';

  if (!user || loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!isActivity) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <CardTitle className="text-lg font-medium mb-2">Richieste Hosting</CardTitle>
          <CardDescription>
            Solo le attività possono ricevere richieste di hosting eventi.
          </CardDescription>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Richieste di Hosting Eventi</CardTitle>
          <CardDescription>
            Gestisci le richieste degli organizzatori che vogliono ospitare eventi presso la tua attività.
          </CardDescription>
        </CardHeader>
      </Card>
      <EventApprovalDashboard />
    </div>
  );
};

export default EventsWithApprovalDashboard;