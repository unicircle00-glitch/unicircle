import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, XCircle, AlertTriangle } from "lucide-react";

interface EventStatusBadgeProps {
  status: "pending" | "confirmed" | "cancelled" | "approved" | "rejected";
  approvalStatus?: "pending" | "approved" | "rejected";
  className?: string;
}

export function EventStatusBadge({ status, approvalStatus, className }: EventStatusBadgeProps) {
  const getStatusConfig = () => {
    // If there's an approval status, prioritize it for display
    if (approvalStatus === "pending") {
      return {
        variant: "secondary" as const,
        icon: Clock,
        text: "In attesa di approvazione",
        className: "bg-amber-500 text-white"
      };
    }
    
    if (approvalStatus === "rejected") {
      return {
        variant: "destructive" as const,
        icon: XCircle,
        text: "Richiesta rifiutata",
        className: "bg-red-500 text-white"
      };
    }
    switch (status) {
      case "confirmed":
        return {
          variant: "default" as const,
          icon: CheckCircle,
          text: "Confermato",
          className: "bg-green-500 text-white"
        };
      case "pending":
        return {
          variant: "secondary" as const,
          icon: Clock,
          text: "In attesa",
          className: "bg-yellow-500 text-white"
        };
      case "cancelled":
        return {
          variant: "destructive" as const,
          icon: XCircle,
          text: "Annullato",
          className: "bg-red-500 text-white"
        };
      default:
        return {
          variant: "outline" as const,
          icon: AlertTriangle,
          text: status,
          className: ""
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <Badge variant={config.variant} className={`${config.className} ${className}`}>
      <Icon className="w-3 h-3 mr-1" />
      {config.text}
    </Badge>
  );
}