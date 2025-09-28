import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Megaphone, Clock, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { it } from "date-fns/locale";
import { Link } from "react-router-dom";
import { useOfficialAnnouncements } from "@/hooks/useOfficialAnnouncements";

interface OfficialAnnouncementsSectionProps {
  profileUserId: string;
  profileName: string;
}

const OfficialAnnouncementsSection = ({ profileUserId, profileName }: OfficialAnnouncementsSectionProps) => {
  const { data: announcements, isLoading, error } = useOfficialAnnouncements(profileUserId);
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
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-primary" />
            Comunicazioni Ufficiali
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="p-4 border rounded-lg">
                <div className="flex items-start justify-between mb-3">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-6 w-20" />
                </div>
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-2/3 mb-3" />
                <Skeleton className="h-3 w-24" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-primary" />
            Comunicazioni Ufficiali
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">
            Errore nel caricamento delle comunicazioni ufficiali
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!announcements || announcements.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-primary" />
            Comunicazioni Ufficiali
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            {profileName} non ha ancora pubblicato comunicazioni ufficiali
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-primary" />
          Comunicazioni Ufficiali
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <Link
              key={announcement.id}
              to={`/profili-ufficiali/${profileUserId}/comunicazioni/${announcement.id}`}
              className="block p-4 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                  {announcement.title}
                </h3>
                <Badge 
                  variant="outline" 
                  className={getTypeColor(announcement.announcement_type)}
                >
                  Ufficiale
                </Badge>
              </div>
              
              <p className="text-muted-foreground text-sm mb-3 leading-relaxed">
                {announcement.message.length > 150 
                  ? `${announcement.message.slice(0, 150)}...` 
                  : announcement.message}
              </p>

              {announcement.link_url && (
                <div className="mb-3">
                  <a
                    href={announcement.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm text-primary hover:underline"
                  >
                    <ExternalLink className="w-3 h-3" />
                    {announcement.link_title || "Leggi di più"}
                  </a>
                </div>
              )}

              {announcement.image_url && (
                <div className="mb-3">
                  <img
                    src={announcement.image_url}
                    alt={announcement.title}
                    className="w-full max-w-md rounded-lg border"
                  />
                </div>
              )}
              
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                <span>
                  {format(new Date(announcement.created_at), 'dd MMM yyyy', { locale: it })}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default OfficialAnnouncementsSection;