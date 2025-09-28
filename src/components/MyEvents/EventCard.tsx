import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { EventStatusBadge } from "./EventStatusBadge";
import { MyEvent } from "@/hooks/useMyEvents";
import { Calendar, MapPin, Users, Euro, Edit, Trash2, XCircle, MessageCircle, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { it } from "date-fns/locale";

interface EventCardProps {
  event: MyEvent;
  showActions?: boolean;
  actions?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export const EventCard: React.FC<EventCardProps> = ({ 
  event, 
  showActions = false, 
  actions,
  onClick,
  className
}) => {
  const formatEventDate = (dateString: string) => {
    return format(new Date(dateString), "d MMM yyyy 'alle' HH:mm", { locale: it });
  };

  const isArchived = new Date(event.start_date) < new Date();

  return (
    <Card 
      className={`group hover:shadow-lg transition-all duration-300 cursor-pointer ${className}`}
      onClick={onClick}
    >
      <div className="relative">
        {event.cover_image_url ? (
          <img 
            src={event.cover_image_url} 
            alt={event.title}
            className="w-full h-48 object-cover rounded-t-lg group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-48 bg-gradient-to-br from-primary/10 to-secondary/10 flex items-center justify-center rounded-t-lg group-hover:scale-105 transition-transform duration-300">
            <Calendar className="w-16 h-16 text-muted-foreground" />
          </div>
        )}
        
        {/* Status Badge */}
        <div className="absolute top-3 right-3">
          <EventStatusBadge status={event.computed_status} />
        </div>
        
        {/* Price Badge */}
        {event.is_paid && event.ticket_price && (
          <div className="absolute top-3 left-3">
            <Badge variant="outline" className="bg-white/90">
              <Euro className="w-3 h-3 mr-1" />
              {event.ticket_price}
            </Badge>
          </div>
        )}
        
        {/* Archived badge - subtle indication without overlay */}
        {isArchived && (
          <div className="absolute bottom-3 left-3">
            <Badge variant="secondary" className="text-xs">
              📂 Concluso
            </Badge>
          </div>
        )}
      </div>
      
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <CardTitle className="text-lg leading-tight group-hover:text-primary transition-colors line-clamp-2">
              {event.title}
            </CardTitle>
            
            {/* Organizer info for participating events */}
            {event.organizer_display_name && (
              <div className="flex items-center gap-2 mt-2">
                <Avatar className="w-5 h-5">
                  <AvatarImage src={event.organizer_avatar_url} />
                  <AvatarFallback className="text-xs">
                    {event.organizer_display_name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm text-muted-foreground">
                  {event.organizer_display_name}
                </span>
              </div>
            )}
          </div>
          
          {/* Quick Actions */}
          {showActions && (
            <div className="flex items-center gap-1">
              <Button asChild variant="ghost" size="sm" onClick={(e) => e.stopPropagation()}>
                <Link to={`/evento/${event.id}`}>
                  <Eye className="h-4 w-4" />
                </Link>
              </Button>
              {/* Custom actions would go here */}
              {actions}
            </div>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-3">
        {/* Event Info */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center text-muted-foreground">
            <Calendar className="w-4 h-4 mr-2 flex-shrink-0" />
            <span className="truncate">{formatEventDate(event.start_date)}</span>
          </div>
          
          <div className="flex items-center text-muted-foreground">
            <MapPin className="w-4 h-4 mr-2 flex-shrink-0" />
            <span className="truncate">{event.location_name}</span>
          </div>
          
          <div className="flex items-center text-muted-foreground">
            <Users className="w-4 h-4 mr-2 flex-shrink-0" />
            <span>
              {event.max_participants 
                ? `${event.confirmed_count}/${event.max_participants} partecipanti`
                : `${event.confirmed_count} partecipanti`
              }
            </span>
          </div>
        </div>
        
        {/* Additional info based on event type */}
        {event.participation_status && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Iscritto il {format(new Date(event.joined_at!), "d MMM yyyy", { locale: it })}</span>
          </div>
        )}
        
        {event.request_message && (
          <div className="text-xs text-muted-foreground italic line-clamp-2">
            "{event.request_message}"
          </div>
        )}
        
        {/* Participant counts for created events */}
        {(event.confirmed_count > 0 || event.pending_count > 0 || event.waitlist_count > 0) && (
          <div className="flex gap-4 text-xs">
            {event.confirmed_count > 0 && (
              <span className="text-green-600">
                ✅ {event.confirmed_count} confermati
              </span>
            )}
            {event.pending_count > 0 && (
              <span className="text-orange-600">
                ⏳ {event.pending_count} in attesa
              </span>
            )}
            {event.waitlist_count > 0 && (
              <span className="text-blue-600">
                📋 {event.waitlist_count} in lista
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};