import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent } from '@/components/ui/card';

interface MapEventsSkeletonProps {
  height?: string;
  className?: string;
}

const MapEventsSkeleton: React.FC<MapEventsSkeletonProps> = ({ 
  height = '600px', 
  className = '' 
}) => {
  return (
    <div className={`relative ${className}`} style={{ height }}>
      {/* Map skeleton */}
      <Skeleton className="w-full h-full rounded-lg" />
      
      {/* Loading overlay */}
      <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm rounded-lg">
        <Card className="bg-card shadow-lg">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
              <div className="space-y-2">
                <div className="font-medium">Caricamento mappa eventi</div>
                <div className="text-sm text-muted-foreground">
                  Ottimizzazione per migliaia di marker...
                </div>
              </div>
            </div>
            
            <div className="mt-4 space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-2 h-2 bg-primary rounded-full animate-pulse"></div>
                <span>Caricamento intelligente viewport</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-2 h-2 bg-secondary rounded-full animate-pulse delay-100"></div>
                <span>Clustering automatico per zoom bassi</span>
              </div>
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="w-2 h-2 bg-accent rounded-full animate-pulse delay-200"></div>
                <span>Aggiornamenti in tempo reale</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
      
      {/* Controls skeleton */}
      <div className="absolute top-4 right-4">
        <Skeleton className="w-10 h-10 rounded-md" />
      </div>
      
      {/* Info overlay skeleton */}
      <div className="absolute bottom-4 left-4 space-y-2">
        <Skeleton className="w-48 h-12 rounded-md" />
        <Skeleton className="w-56 h-10 rounded-md" />
      </div>
    </div>
  );
};

export default MapEventsSkeleton;