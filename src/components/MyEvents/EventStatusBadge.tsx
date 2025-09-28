import { Badge } from "@/components/ui/badge";

export type EventStatus = 
  | 'pending_approval' 
  | 'approved' 
  | 'rejected' 
  | 'cancelled' 
  | 'archived'
  | 'confirmed'
  | 'waitlist'
  | 'pending_confirm';

interface EventStatusBadgeProps {
  status: EventStatus;
  className?: string;
}

export const EventStatusBadge: React.FC<EventStatusBadgeProps> = ({ status, className }) => {
  const getStatusConfig = (status: EventStatus) => {
    switch (status) {
      case 'pending_approval':
        return {
          label: '⏳ In attesa di approvazione',
          variant: 'outline' as const,
          className: 'bg-yellow-50 text-yellow-800 border-yellow-300'
        };
      case 'approved':
      case 'confirmed':
        return {
          label: '✅ Approvato / Iscritto',
          variant: 'default' as const,
          className: 'bg-green-50 text-green-800 border-green-300'
        };
      case 'rejected':
        return {
          label: '❌ Rifiutato',
          variant: 'destructive' as const,
          className: 'bg-red-50 text-red-800 border-red-300'
        };
      case 'cancelled':
        return {
          label: '🚫 Annullato',
          variant: 'destructive' as const,
          className: 'bg-red-50 text-red-800 border-red-300'
        };
      case 'archived':
        return {
          label: '📂 Archiviato',
          variant: 'secondary' as const,
          className: 'bg-gray-50 text-gray-800 border-gray-300'
        };
      case 'waitlist':
        return {
          label: '⏳ In lista d\'attesa',
          variant: 'outline' as const,
          className: 'bg-blue-50 text-blue-800 border-blue-300'
        };
      case 'pending_confirm':
        return {
          label: '⏳ In attesa di conferma',
          variant: 'outline' as const,
          className: 'bg-orange-50 text-orange-800 border-orange-300'
        };
      default:
        return {
          label: '❓ Stato sconosciuto',
          variant: 'secondary' as const,
          className: 'bg-gray-50 text-gray-800 border-gray-300'
        };
    }
  };

  const config = getStatusConfig(status);

  return (
    <Badge 
      variant={config.variant}
      className={`${config.className} ${className || ''}`}
    >
      {config.label}
    </Badge>
  );
};