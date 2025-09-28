import { useParams, useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet";
import Navigation from "@/components/ui/navigation";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Clock, ExternalLink, Megaphone } from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

interface AnnouncementDetail {
  id: string;
  title: string;
  message: string;
  announcement_type: string;
  image_url?: string;
  link_url?: string;
  link_title?: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  profile_name?: string;
  profile_avatar?: string;
}

const AnnouncementDetail = () => {
  const { announcementId } = useParams<{ announcementId: string }>();
  const navigate = useNavigate();

  const { data: announcement, isLoading, error, refetch } = useQuery({
    queryKey: ["announcement-detail", announcementId],
    queryFn: async () => {
      if (!announcementId) throw new Error("ID comunicazione mancante");

      // Use RPC function to get the announcement (works for anonymous users)
      const { data: announcementData, error: announcementError } = await supabase
        .rpc("get_official_announcements", {
          profile_user_id: "027cf820-5bff-4c0b-976f-1fc86013c379" // UniCircle's ID
        });

      if (announcementError) throw announcementError;
      
      // Find the specific announcement by ID
      const announcement = announcementData?.find((ann: any) => ann.id === announcementId);
      
      if (!announcement) {
        throw new Error("Comunicazione non trovata");
      }

      return {
        ...announcement,
        user_id: "027cf820-5bff-4c0b-976f-1fc86013c379", // UniCircle's ID
        profile_name: "UniCircle",
        profile_avatar: null
      } as AnnouncementDetail;
    },
    enabled: !!announcementId,
  });

  // Real-time subscription for announcement updates
  useEffect(() => {
    if (!announcementId) return;

    const channel = supabase
      .channel(`announcement-${announcementId}-realtime`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'official_announcements',
          filter: `id=eq.${announcementId}`
        },
        (payload) => {
          console.log('Comunicazione aggiornata:', payload);
          refetch();
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'official_announcements',
          filter: `id=eq.${announcementId}`
        },
        (payload) => {
          console.log('Comunicazione eliminata:', payload);
          navigate('/profili-ufficiali', { replace: true });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [announcementId, refetch, navigate]);

  const getTypeColor = (type: string) => {
    switch (type) {
      case "announcement":
        return "bg-blue-500/10 text-blue-600 border-blue-500/20";
      case "maintenance":
        return "bg-orange-500/10 text-orange-600 border-orange-500/20";
      case "welcome":
        return "bg-green-500/10 text-green-600 border-green-500/20";
      default:
        return "bg-primary/10 text-primary border-primary/20";
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "announcement":
        return "Annuncio";
      case "maintenance":
        return "Manutenzione";
      case "welcome":
        return "Benvenuto";
      default:
        return "Comunicazione";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <Skeleton className="h-10 w-32" />
            </div>
            <Card>
              <CardHeader className="space-y-4">
                <div className="flex items-start justify-between">
                  <Skeleton className="h-8 w-3/4" />
                  <Skeleton className="h-6 w-24" />
                </div>
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  if (error || !announcement) {
    return (
      <div className="min-h-screen bg-background">
        <Helmet>
          <title>Comunicazione non trovata - UniCircle</title>
          <meta name="description" content="La comunicazione richiesta non è stata trovata." />
        </Helmet>
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-4xl mx-auto text-center">
            <div className="mb-6">
              <Button 
                variant="ghost" 
                onClick={() => navigate(-1)}
                className="flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Torna indietro
              </Button>
            </div>
            <Card>
              <CardContent className="py-12">
                <Megaphone className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h1 className="text-2xl font-bold mb-2">Comunicazione non trovata</h1>
                <p className="text-muted-foreground mb-4">
                  La comunicazione che stai cercando non esiste o è stata rimossa.
                </p>
                <Button onClick={() => navigate('/profili-ufficiali')}>
                  Vai ai Profili Ufficiali
                </Button>
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Helmet>
        <title>{announcement.title} - {announcement.profile_name} - UniCircle</title>
        <meta name="description" content={announcement.message.slice(0, 160)} />
        <meta property="og:title" content={`${announcement.title} - ${announcement.profile_name}`} />
        <meta property="og:description" content={announcement.message.slice(0, 160)} />
        {announcement.image_url && <meta property="og:image" content={announcement.image_url} />}
      </Helmet>

      <Navigation />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Back Button */}
          <div className="mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate(-1)}
              className="flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Torna indietro
            </Button>
          </div>

          {/* Announcement Content */}
          <Card>
            <CardHeader className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <h1 className="text-2xl font-bold text-foreground leading-tight">
                  {announcement.title}
                </h1>
                <Badge 
                  variant="outline" 
                  className={getTypeColor(announcement.announcement_type)}
                >
                  {getTypeLabel(announcement.announcement_type)}
                </Badge>
              </div>
              
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  {announcement.profile_avatar && (
                    <img 
                      src={announcement.profile_avatar} 
                      alt={announcement.profile_name}
                      className="w-6 h-6 rounded-full"
                    />
                  )}
                  <span className="font-medium">{announcement.profile_name}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>
                    {format(new Date(announcement.created_at), 'dd MMMM yyyy', { locale: it })}
                  </span>
                </div>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-6">
              {/* Image */}
              {announcement.image_url && (
                <div className="rounded-lg overflow-hidden border">
                  <img
                    src={announcement.image_url}
                    alt={announcement.title}
                    className="w-full h-auto"
                  />
                </div>
              )}

              {/* Message Content */}
              <div className="prose prose-sm max-w-none">
                <div className="text-foreground leading-relaxed whitespace-pre-wrap">
                  {announcement.message}
                </div>
              </div>

              {/* External Link */}
              {announcement.link_url && (
                <div className="border-t pt-6">
                  <a
                    href={announcement.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
                  >
                    <ExternalLink className="w-4 h-4" />
                    {announcement.link_title || "Leggi di più"}
                  </a>
                </div>
              )}

              {/* Last Updated */}
              {announcement.updated_at !== announcement.created_at && (
                <div className="text-xs text-muted-foreground border-t pt-4">
                  Ultimo aggiornamento: {format(new Date(announcement.updated_at), 'dd MMMM yyyy \'alle\' HH:mm', { locale: it })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AnnouncementDetail;