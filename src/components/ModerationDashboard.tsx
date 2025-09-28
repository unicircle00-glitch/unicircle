import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { AlertTriangle, Image, MessageSquare, Calendar, User, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { it } from 'date-fns/locale';
import { ModerationTest } from './ModerationTest';

interface ModerationLog {
  id: string;
  content_type: string;
  content_context: string;
  content?: string;
  image_url?: string;
  user_id: string;
  moderation_result: any;
  is_blocked: boolean;
  block_reason?: string;
  created_at: string;
  updated_at: string;
}

const contextIcons = {
  event: Calendar,
  profile_bio: User,
  activity_description: Activity,
  chat_message: MessageSquare,
  official_announcement: AlertTriangle,
  profile_image: Image,
  event_image: Calendar,
  activity_logo: Activity,
  announcement_image: AlertTriangle,
};

const contextLabels = {
  event: 'Evento',
  profile_bio: 'Bio Profilo',
  activity_description: 'Descrizione Attività',
  chat_message: 'Messaggio Chat',
  official_announcement: 'Comunicazione Ufficiale',
  profile_image: 'Immagine Profilo',
  event_image: 'Immagine Evento',
  activity_logo: 'Logo Attività',
  announcement_image: 'Immagine Comunicazione',
};

export function ModerationDashboard() {
  const { user } = useAuth();
  const [logs, setLogs] = useState<ModerationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'blocked'>('all');

  useEffect(() => {
    fetchModerationLogs();
  }, [user]);

  const fetchModerationLogs = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('moderation_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) {
        console.error('Error fetching moderation logs:', error);
        return;
      }

      setLogs(data || []);
    } catch (error) {
      console.error('Error fetching logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = logs.filter(log => 
    filter === 'all' || (filter === 'blocked' && log.is_blocked)
  );

  const textLogs = filteredLogs.filter(log => log.content_type === 'text');
  const imageLogs = filteredLogs.filter(log => log.content_type === 'image');
  const blockedCount = logs.filter(log => log.is_blocked).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Caricamento log di moderazione...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Dashboard Moderazione</h1>
        <div className="flex items-center gap-4">
          <Badge variant="secondary">
            Totale controlli: {logs.length}
          </Badge>
          <Badge variant="destructive">
            Contenuti bloccati: {blockedCount}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <MessageSquare className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-bold">{textLogs.length}</p>
                <p className="text-sm text-muted-foreground">Controlli Testo</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <Image className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-bold">{imageLogs.length}</p>
                <p className="text-sm text-muted-foreground">Controlli Immagini</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-8 w-8 text-red-500" />
              <div>
                <p className="text-2xl font-bold">{blockedCount}</p>
                <p className="text-sm text-muted-foreground">Contenuti Bloccati</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList>
          <TabsTrigger value="all">Tutti i Log</TabsTrigger>
          <TabsTrigger value="text">Solo Testo</TabsTrigger>
          <TabsTrigger value="images">Solo Immagini</TabsTrigger>
          <TabsTrigger value="blocked">Solo Bloccati</TabsTrigger>
          <TabsTrigger value="test">Test Moderazione</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <LogList logs={filteredLogs} />
        </TabsContent>

        <TabsContent value="text">
          <LogList logs={textLogs} />
        </TabsContent>

        <TabsContent value="images">
          <LogList logs={imageLogs} />
        </TabsContent>

        <TabsContent value="blocked">
          <LogList logs={logs.filter(log => log.is_blocked)} />
        </TabsContent>

        <TabsContent value="test">
          <ModerationTest />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function LogList({ logs }: { logs: ModerationLog[] }) {
  return (
    <ScrollArea className="h-[600px]">
      <div className="space-y-4">
        {logs.length === 0 ? (
          <Card>
            <CardContent className="p-6">
              <p className="text-center text-muted-foreground">
                Nessun log di moderazione trovato.
              </p>
            </CardContent>
          </Card>
        ) : (
          logs.map((log) => {
            const IconComponent = contextIcons[log.content_context as keyof typeof contextIcons] || AlertTriangle;
            const contextLabel = contextLabels[log.content_context as keyof typeof contextLabels] || log.content_context;

            return (
              <Card key={log.id} className={log.is_blocked ? 'border-red-200 bg-red-50' : ''}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <IconComponent className="h-5 w-5" />
                      <div>
                        <CardTitle className="text-sm font-medium">
                          {contextLabel}
                        </CardTitle>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(log.created_at), 'dd/MM/yyyy HH:mm', { locale: it })}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={log.content_type === 'text' ? 'default' : 'secondary'}>
                        {log.content_type === 'text' ? 'Testo' : 'Immagine'}
                      </Badge>
                      <Badge variant={log.is_blocked ? 'destructive' : 'outline'}>
                        {log.is_blocked ? 'Bloccato' : 'Approvato'}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {log.content_type === 'text' && log.content && (
                    <div className="mb-3">
                      <p className="text-sm font-medium mb-1">Contenuto:</p>
                      <p className="text-sm bg-gray-100 p-2 rounded truncate">
                        {log.content.length > 200 ? 
                          `${log.content.substring(0, 200)}...` : 
                          log.content
                        }
                      </p>
                    </div>
                  )}
                  
                  {log.content_type === 'image' && log.image_url && (
                    <div className="mb-3">
                      <p className="text-sm font-medium mb-1">Immagine:</p>
                      <img 
                        src={log.image_url} 
                        alt="Contenuto moderato"
                        className="w-32 h-32 object-cover rounded border"
                      />
                    </div>
                  )}

                  {log.is_blocked && log.block_reason && (
                    <div className="bg-red-100 p-2 rounded">
                      <p className="text-sm font-medium text-red-800">Motivo blocco:</p>
                      <p className="text-sm text-red-700">{log.block_reason}</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </ScrollArea>
  );
}