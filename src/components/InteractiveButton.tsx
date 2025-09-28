import React from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogIn } from 'lucide-react';

interface InteractiveButtonProps {
  onClick: () => void | Promise<void>;
  children: React.ReactNode;
  variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  size?: "default" | "sm" | "lg" | "icon";
  className?: string;
  disabled?: boolean;
  loginPrompt?: string;
}

const InteractiveButton: React.FC<InteractiveButtonProps> = ({
  onClick,
  children,
  variant = "default",
  size = "default",
  className = "",
  disabled = false,
  loginPrompt = "Effettua il login per continuare"
}) => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLoginRedirect = () => {
    // Save current location for redirect after login
    const returnTo = `${location.pathname}${location.search}`;
    sessionStorage.setItem('auth_return_to', returnTo);
    navigate('/auth');
  };

  // Show loading state during auth check
  if (loading) {
    return (
      <Button 
        variant={variant} 
        size={size} 
        className={className}
        disabled
      >
        Caricamento...
      </Button>
    );
  }

  // If user is not logged in, show login prompt button
  if (!user) {
    return (
      <Button 
        variant="outline" 
        size={size} 
        className={`${className} border-primary text-primary hover:bg-primary hover:text-primary-foreground`}
        onClick={handleLoginRedirect}
      >
        <LogIn className="h-4 w-4 mr-2" />
        {loginPrompt}
      </Button>
    );
  }

  // If user is logged in, show the actual interactive button
  return (
    <Button 
      variant={variant} 
      size={size} 
      className={className}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </Button>
  );
};

export default InteractiveButton;