import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Menu, X, Users, LogOut, User, MessageCircle, UserCheck, Heart, Calendar, CheckCircle, MessageSquare } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useTotalUnreadCount } from "@/hooks/useTotalUnreadCount";
import { useHasCreatedEvents } from "@/hooks/useHasCreatedEvents";
import { useNavigate, Link } from "react-router-dom";
import { NotificationBell } from "@/components/NotificationBell";
import NotificationCenter from '@/components/NotificationCenter';

const Navigation = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { user, signOut } = useAuth();
  const { conversationUnreadCount } = useTotalUnreadCount();
  const { hasCreatedEvents } = useHasCreatedEvents();
  const navigate = useNavigate();
  
  const unreadCount = user ? conversationUnreadCount : 0;

  const handleAuthAction = (action: 'login' | 'register' | 'logout') => {
    if (action === 'logout') {
      signOut();
    } else if (action === 'register') {
      navigate('/auth?mode=register');
    } else {
      navigate('/auth');
    }
    setIsOpen(false);
  };

  return (
    <nav className="fixed top-0 w-full bg-background/80 backdrop-blur-md z-50 border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <img 
              src="/lovable-uploads/aabaca77-234b-4bb3-8e6e-0d7ac98f2c12.png" 
              alt="UniCircle Logo" 
              className="w-8 h-8 rounded-lg"
            />
            <span className="text-xl font-bold text-primary">
              UniCircle
            </span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/eventi" className="text-muted-foreground hover:text-primary transition-smooth">
              Eventi
            </Link>
            <Link to="/network" className="text-muted-foreground hover:text-primary transition-smooth">
              Network
            </Link>
            <Link to="/attivita" className="text-muted-foreground hover:text-primary transition-smooth">
              Attività
            </Link>
            <Link to="/tutor" className="text-muted-foreground hover:text-primary transition-smooth">
              Tutor
            </Link>
            {user && (
              <>
                 <Link to="/amici" className="text-muted-foreground hover:text-primary transition-smooth flex items-center gap-1">
                   <Users className="w-4 h-4" />
                   Amici
                 </Link>
                 <div className="relative">
                   <Link to="/conversazioni" className="text-muted-foreground hover:text-primary transition-smooth flex items-center gap-1">
                     <MessageCircle className="w-4 h-4" />
                     Chat
                     {unreadCount > 0 && (
                       <Badge className="h-5 w-5 flex items-center justify-center text-xs bg-primary text-primary-foreground rounded-full -ml-1 -mt-2">
                         {unreadCount > 99 ? '99+' : unreadCount}
                       </Badge>
                     )}
                   </Link>
                 </div>
                  <Link to="/i-miei-eventi" className="text-muted-foreground hover:text-primary transition-smooth flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Miei Eventi
                  </Link>
              </>
            )}
          </div>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <>
                <NotificationCenter />
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="space-x-2">
                      <User className="w-4 h-4" />
                      <span className="text-sm">
                        {user.user_metadata?.display_name || user.email}
                      </span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => navigate('/profilo')}>
                      <User className="w-4 h-4 mr-2" />
                      Il Mio Profilo
                    </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/amici')}>
                        <Users className="w-4 h-4 mr-2" />
                        Amici
                      </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => navigate('/attivita-seguite')}>
                       <Heart className="w-4 h-4 mr-2" />
                       Profili Seguiti
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => navigate('/profili-ufficiali')}>
                       <CheckCircle className="w-4 h-4 mr-2" />
                       Profili Ufficiali
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => navigate('/i-miei-eventi')}>
                       <Calendar className="w-4 h-4 mr-2" />
                       Miei Eventi
                     </DropdownMenuItem>
                     <DropdownMenuItem onClick={() => navigate('/conversazioni')}>
                        <MessageCircle className="w-4 h-4 mr-2" />
                        Chat
                        {unreadCount > 0 && (
                          <Badge className="ml-auto h-5 w-5 flex items-center justify-center text-xs bg-primary text-primary-foreground rounded-full">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </Badge>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => navigate('/feedback')}>
                        <MessageSquare className="w-4 h-4 mr-2" />
                        Feedback
                      </DropdownMenuItem>
                     <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => handleAuthAction('logout')}>
                      <LogOut className="w-4 h-4 mr-2" />
                      Esci
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={() => handleAuthAction('login')}>
                  Accedi
                </Button>
                <Button 
                  className="bg-gradient-hero hover:shadow-elegant"
                  onClick={() => handleAuthAction('register')}
                >
                  Registrati
                </Button>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsOpen(!isOpen)}
            >
              {isOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isOpen && (
          <div className="md:hidden py-4 space-y-2">
            <Link to="/eventi" className="block px-3 py-2 text-muted-foreground hover:text-primary">
              Eventi
            </Link>
            <Link to="/network" className="block px-3 py-2 text-muted-foreground hover:text-primary">
              Network
            </Link>
            <Link to="/attivita" className="block px-3 py-2 text-muted-foreground hover:text-primary">
              Attività
            </Link>
            <Link to="/tutor" className="block px-3 py-2 text-muted-foreground hover:text-primary">
              Tutor
            </Link>
            {user && (
               <>
                 <Link to="/amici" className="block px-3 py-2 text-muted-foreground hover:text-primary flex items-center gap-2">
                   <Users className="w-4 h-4" />
                   Amici
                 </Link>
                  <Link to="/attivita-seguite" className="block px-3 py-2 text-muted-foreground hover:text-primary flex items-center gap-2">
                    <Heart className="w-4 h-4" />
                    Profili Seguiti
                  </Link>
                  <Link to="/profili-ufficiali" className="block px-3 py-2 text-muted-foreground hover:text-primary flex items-center gap-2">
                    <CheckCircle className="w-4 h-4" />
                    Profili Ufficiali
                  </Link>
                 <div className="flex items-center justify-between px-3 py-2">
                   <Link to="/conversazioni" className="text-muted-foreground hover:text-primary flex items-center gap-2">
                     <MessageCircle className="w-4 h-4" />
                     Chat
                   </Link>
                   {unreadCount > 0 && (
                     <Badge className="h-5 w-5 flex items-center justify-center text-xs bg-primary text-primary-foreground rounded-full">
                       {unreadCount > 99 ? '99+' : unreadCount}
                     </Badge>
                   )}
                 </div>
                  <Link to="/i-miei-eventi" className="block px-3 py-2 text-muted-foreground hover:text-primary flex items-center gap-2">
                    <Calendar className="w-4 h-4" />
                    Miei Eventi
                  </Link>
              </>
            )}
            <div className="pt-4 space-y-2">
              {user ? (
                <>
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    Ciao, {user.user_metadata?.display_name || user.email}
                  </div>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start"
                    onClick={() => {
                      navigate('/profilo');
                      setIsOpen(false);
                    }}
                  >
                    <User className="w-4 h-4 mr-2" />
                    Il Mio Profilo
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="w-full justify-start"
                    onClick={() => handleAuthAction('logout')}
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Esci
                  </Button>
                </>
              ) : (
                <>
                  <Button 
                    variant="ghost" 
                    className="w-full"
                    onClick={() => handleAuthAction('login')}
                  >
                    Accedi
                  </Button>
                  <Button 
                    className="w-full bg-gradient-hero"
                    onClick={() => handleAuthAction('register')}
                  >
                    Registrati
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navigation;