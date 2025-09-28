import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNavigate, useLocation } from "react-router-dom";

interface BackButtonProps {
  className?: string;
  variant?: "ghost" | "outline" | "secondary";
  size?: "sm" | "default" | "lg";
  fallbackRoute?: string;
  showText?: boolean;
}

const BackButton = ({ 
  className = "", 
  variant = "ghost",
  size = "sm",
  fallbackRoute = "/",
  showText = false
}: BackButtonProps) => {
  const navigate = useNavigate();
  const location = useLocation();

  // Don't show on home page
  if (location.pathname === '/') {
    return null;
  }

  const handleBack = () => {
    // Check if there's history to go back to
    if (window.history.length > 1 && window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      // Fallback to home or specified route if no history
      navigate(fallbackRoute);
    }
  };

  return (
    <Button
      variant={variant}
      size={size}
      onClick={handleBack}
      className={`inline-flex items-center gap-2 ${className}`}
    >
      <ArrowLeft className="w-4 h-4" />
      {showText && "Indietro"}
    </Button>
  );
};

export default BackButton;