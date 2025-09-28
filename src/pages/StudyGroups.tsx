import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Users, Clock, BookOpen, MapPin } from "lucide-react";
import Navigation from "@/components/ui/navigation";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

interface StudyEvent {
  id: string;
  title: string;
  description: string;
  start_date: string;
  location: string;
  max_participants: number;
  current_participants: number;
  creator_name?: string;
}

const StudyGroups = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [studyEvents, setStudyEvents] = useState<StudyEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStudyEvents();
  }, []);

  const fetchStudyEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('events')
        .select(`
          id,
          title,
          description,
          start_date
        `)
        .eq('event_type', 'gruppo_studio')
        .order('start_date', { ascending: true });

      if (error) throw error;

      const formattedEvents = data?.map(event => ({
        ...event,
        location: 'Location non specificata',
        max_participants: 20,
        current_participants: 1,
        creator_name: 'Organizzatore'
      })) || [];

      setStudyEvents(formattedEvents);
    } catch (error) {
      console.error('Error fetching study events:', error);
      toast.error('Errore nel caricamento dei gruppi di studio');
      // Set empty array on error to avoid further issues
      setStudyEvents([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = studyEvents.filter(event =>
    event.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    event.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('it-IT', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8 pt-24">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold mb-4">Gruppi di Studio</h1>
            <p className="text-muted-foreground text-lg">
              Trova compagni di studio e partecipa a sessioni di gruppo
            </p>
          </div>

          <div className="relative mb-6">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Cerca gruppi di studio per materia o argomento..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Caricamento gruppi di studio...</p>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">Nessun gruppo di studio trovato</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery 
                  ? "Prova a modificare i termini di ricerca" 
                  : "Non ci sono gruppi di studio attivi al momento"
                }
              </p>
              <Button onClick={() => navigate('/crea-evento')}>
                Crea un Gruppo di Studio
              </Button>
            </div>
          ) : (
            <div className="grid gap-6">
              {filteredEvents.map((event) => (
                <Card key={event.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl mb-2">{event.title}</CardTitle>
                        <CardDescription className="text-base">
                          {event.description}
                        </CardDescription>
                      </div>
                      <Badge variant="secondary">
                        <Users className="w-3 h-3 mr-1" />
                        {event.current_participants}/{event.max_participants}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Clock className="w-4 h-4 mr-2" />
                        {formatDate(event.start_date)}
                      </div>
                      {event.location && (
                        <div className="flex items-center text-sm text-muted-foreground">
                          <MapPin className="w-4 h-4 mr-2" />
                          {event.location}
                        </div>
                      )}
                      <div className="flex items-center text-sm text-muted-foreground">
                        <Users className="w-4 h-4 mr-2" />
                        Organizzato da {event.creator_name}
                      </div>
                      <div className="pt-3">
                        <Button 
                          onClick={() => navigate(`/evento/${event.id}`)}
                          className="w-full sm:w-auto"
                        >
                          Visualizza Dettagli
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default StudyGroups;