import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, MapPin, Euro, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { useUniCircleUpdates } from "@/hooks/useUniCircleUpdates";
import { format } from "date-fns";
import { it } from "date-fns/locale";
const getUpdateTypeIcon = (type: 'event' | 'announcement') => {
  return type === 'event' ? '🎟️' : '📢';
};
const getUpdateTypeLabel = (type: 'event' | 'announcement') => {
  return type === 'event' ? 'Evento ufficiale' : 'Comunicazione ufficiale';
};
const EventsPreview = () => {
  const {
    updates,
    loading,
    error
  } = useUniCircleUpdates();
  if (loading) {
    return <section id="eventi" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 mb-16">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-64 mx-auto"></div>
            <div className="h-4 bg-muted rounded w-96 mx-auto"></div>
          </div>
        </div>
        
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12">
          {[...Array(3)].map((_, i) => <div key={i} className="animate-pulse">
              <Card className="h-96">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between mb-2">
                    <div className="h-6 bg-muted rounded w-24"></div>
                    <div className="h-4 bg-muted rounded w-16"></div>
                  </div>
                  <div className="h-6 bg-muted rounded w-3/4"></div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded"></div>
                    <div className="h-4 bg-muted rounded w-2/3"></div>
                  </div>
                  <div className="space-y-2">
                    <div className="h-4 bg-muted rounded w-1/2"></div>
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                  </div>
                  <div className="h-10 bg-muted rounded"></div>
                </CardContent>
              </Card>
            </div>)}
        </div>
        </div>
      </section>;
  }
  if (error) {
    return <section id="eventi" className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-destructive">{error}</p>
          </div>
        </div>
      </section>;
  }
  return;
};
export default EventsPreview;