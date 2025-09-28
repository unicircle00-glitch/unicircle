import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Eye } from 'lucide-react';

interface LoginPromptProps {
  title: string;
  description: string;
  actionText?: string;
  className?: string;
}

const LoginPrompt: React.FC<LoginPromptProps> = ({
  title,
  description,
  actionText = "Accedi per interagire",
  className = ""
}) => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLoginRedirect = () => {
    const returnTo = `${location.pathname}${location.search}`;
    sessionStorage.setItem('auth_return_to', returnTo);
    navigate('/auth');
  };

  // Don't show prompt if user is logged in or still loading
  if (loading || user) {
    return null;
  }

  return (
    <Card className={`border-dashed border-2 border-primary/20 bg-primary/5 ${className}`}>
      <CardContent className="p-6 text-center">
        <div className="flex justify-center mb-3">
          <Eye className="h-8 w-8 text-primary/60" />
        </div>
        <h3 className="text-lg font-semibold mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground mb-4">{description}</p>
        <Button onClick={handleLoginRedirect} className="w-full max-w-xs">
          <LogIn className="h-4 w-4 mr-2" />
          {actionText}
        </Button>
      </CardContent>
    </Card>
  );
};

export default LoginPrompt;