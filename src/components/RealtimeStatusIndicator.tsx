import React from 'react';
import { Wifi, WifiOff, Clock } from 'lucide-react';
import { useGlobalSync } from '@/hooks/useRealtimeSync';
interface RealtimeStatusIndicatorProps {
  className?: string;
  showDetails?: boolean;
}

/**
 * Indicatore dello stato della sincronizzazione real-time
 * Mostra se il sito è sincronizzato e quando è stato l'ultimo aggiornamento
 */
export const RealtimeStatusIndicator: React.FC<RealtimeStatusIndicatorProps> = ({
  className = "",
  showDetails = false
}) => {
  const {
    isConnected,
    lastUpdate,
    connectionCount
  } = useGlobalSync();
  const getStatusColor = () => {
    if (isConnected) return 'text-green-500';
    return 'text-red-500';
  };
  const getStatusText = () => {
    if (isConnected) return 'Sincronizzato';
    return 'Non sincronizzato';
  };
  const formatLastUpdate = () => {
    if (!lastUpdate) return 'Mai';
    return lastUpdate.toLocaleTimeString();
  };
  return <div className={`flex items-center gap-2 ${className}`}>
      {isConnected ? <Wifi className={`w-4 h-4 ${getStatusColor()}`} /> : <WifiOff className={`w-4 h-4 ${getStatusColor()}`} />}
      
      {showDetails && <div className="text-xs text-muted-foreground">
          
          {lastUpdate && <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>{formatLastUpdate()}</span>
            </div>}
          
        </div>}
    </div>;
};
export default RealtimeStatusIndicator;