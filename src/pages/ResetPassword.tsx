import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { resetPasswordForEmail } = useAuth();
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [checkingToken, setCheckingToken] = useState(true);

  useEffect(() => {
    const checkToken = async () => {
      setCheckingToken(true);
      
      // Parse both hash and search params
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const searchQueryParams = new URLSearchParams(window.location.search);
      
      // Check for query params (new format): ?token_hash=...&type=recovery
      const tokenHash = searchQueryParams.get('token_hash');
      const queryType = searchQueryParams.get('type');
      
      // Check for hash params (old format): #access_token=...&type=recovery
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      const hashType = hashParams.get('type');
      
      // Check for errors
      const error = hashParams.get('error') || searchQueryParams.get('error');
      
      console.log('🔍 Reset password params:', {
        tokenHash: !!tokenHash,
        queryType,
        accessToken: !!accessToken,
        refreshToken: !!refreshToken,
        hashType,
        error
      });

      // Handle errors from Supabase
      if (error) {
        setTokenValid(false);
        setCheckingToken(false);
        toast.error('Link di reset non valido o scaduto');
        return;
      }

      // No parameters - show email form
      if (!tokenHash && !accessToken && queryType !== 'recovery' && hashType !== 'recovery') {
        setTokenValid(false);
        setCheckingToken(false);
        return;
      }

      try {
        let result;
        
        // Method 1: Query params with token_hash (new format)
        if (tokenHash && queryType === 'recovery') {
          console.log('🔄 Using verifyOtp with token_hash');
          result = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: 'recovery'
          });
        }
        // Method 2: Hash params with access_token (old format)
        else if (accessToken && refreshToken && hashType === 'recovery') {
          console.log('🔄 Using setSession with access_token');
          result = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
        }
        else {
          throw new Error('Formato token non riconosciuto');
        }

        if (result?.error) {
          console.error('❌ Token verification error:', result.error);
          setTokenValid(false);
          toast.error('Link scaduto o non valido');
        } else if (result?.data?.user) {
          console.log('✅ Token valido per:', result.data.user.email);
          setTokenValid(true);
          setEmail(result.data.user.email || '');
          toast.success('Link verificato! Imposta la nuova password');
        } else {
          setTokenValid(false);
          toast.error('Sessione non valida');
        }
      } catch (error) {
        console.error('💥 Errore verifica token:', error);
        setTokenValid(false);
        toast.error('Errore durante la verifica del link');
      } finally {
        setCheckingToken(false);
      }
    };

    // Setup auth state listener for PASSWORD_RECOVERY event
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'PASSWORD_RECOVERY' && session?.user) {
          console.log('🎯 PASSWORD_RECOVERY event detected');
          setTokenValid(true);
          setEmail(session.user.email || '');
          setCheckingToken(false);
          toast.success('Link verificato! Imposta la nuova password');
        }
      }
    );

    checkToken();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const handleResendLink = async () => {
    if (!email) {
      toast.error('Inserisci la tua email per richiedere un nuovo link');
      return;
    }

    setResendLoading(true);
    
    try {
      const { error } = await resetPasswordForEmail(email);

      if (error) {
        toast.error('Errore durante l\'invio: ' + error.message);
      } else {
        toast.success('✅ Nuovo link inviato! Controlla la tua email', { duration: 4000 });
      }
    } catch (error) {
      console.error('Error resending link:', error);
      toast.error('Errore durante l\'invio del link');
    } finally {
      setResendLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      toast.error('Le password non coincidono');
      return;
    }

    if (password.length < 6) {
      toast.error('La password deve essere di almeno 6 caratteri');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({
        password: password
      });

      if (error) {
        toast.error('Errore durante l\'aggiornamento: ' + error.message);
      } else {
        toast.success('✅ Password aggiornata con successo!', { duration: 3000 });
        
        // Clear the form
        setPassword('');
        setConfirmPassword('');
        
        // Redirect to home
        setTimeout(() => {
          navigate('/', { replace: true });
        }, 1500);
      }
    } catch (error) {
      console.error('Error updating password:', error);
      toast.error('Errore durante l\'aggiornamento della password');
    } finally {
      setLoading(false);
    }
  };

  // Show loading while checking token
  if (checkingToken) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
        <Card className="w-full max-w-md border-2 border-primary/20">
          <CardContent className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">🔍 Verifica del link di reset in corso...</p>
            <p className="text-xs text-muted-foreground mt-2">Controllo dei parametri URL</p>
            <div className="mt-4 p-3 bg-muted/50 rounded-lg">
              <p className="text-xs font-mono">URL: {window.location.pathname}</p>
              <p className="text-xs font-mono">Hash: {window.location.hash ? '✅ Presente' : '❌ Mancante'}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show error state if token is invalid
  if (tokenValid === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => navigate('/auth')}
          className="absolute top-4 left-4"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        
        <Card className="w-full max-w-md border-2 border-destructive/20">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl text-destructive">⚠️ Link non valido</CardTitle>
            <CardDescription>
              Il link per il reset della password è scaduto o non valido
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-4 bg-destructive/10 rounded-lg border border-destructive/20">
              <p className="text-sm text-muted-foreground text-center">
                💡 <strong>Suggerimento:</strong> I link per il reset della password scadono dopo 1 ora per motivi di sicurezza.
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email per nuovo link</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Inserisci la tua email"
                  required
                />
              </div>
              
              <Button
                onClick={handleResendLink}
                disabled={resendLoading || !email}
                className="w-full bg-gradient-hero hover:shadow-elegant"
              >
                {resendLoading ? 'Invio in corso...' : 'Invia nuovo link di reset'}
              </Button>
              
              {email && (
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">
                    Il nuovo link verrà inviato a:
                  </p>
                  <p className="text-sm font-medium">{email}</p>
                </div>
              )}
            </div>
            
          <div className="text-center pt-4">
            <div className="space-y-2">
              <Button
                variant="link"
                onClick={() => navigate('/auth')}
                className="text-sm"
              >
                ← Torna al login
              </Button>
              <br />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/test-reset-password')}
                className="text-xs opacity-70 hover:opacity-100"
              >
                🧪 Diagnostica Reset Password
              </Button>
              
               <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                 <p className="text-xs font-mono mb-2">🔍 DEBUG INFO:</p>
                 <p className="text-xs font-mono">URL: {window.location.pathname}</p>
                 <p className="text-xs font-mono">Hash: {window.location.hash || 'Vuoto'}</p>
                 <p className="text-xs font-mono">Search: {window.location.search || 'Vuoto'}</p>
               </div>
            </div>
          </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show password reset form if token is valid
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
      <Button 
        variant="ghost" 
        size="icon"
        onClick={() => navigate('/auth')}
        className="absolute top-4 left-4"
      >
        <ArrowLeft className="h-4 w-4" />
      </Button>
      
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Imposta nuova password</CardTitle>
          <CardDescription>
            Scegli una nuova password sicura per il tuo account
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordReset} className="space-y-6">
            {email && (
              <div className="text-center p-3 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground mb-1">Reset password per:</p>
                <p className="text-sm font-medium">{email}</p>
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="password">Nuova password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Almeno 6 caratteri"
                  minLength={6}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword">Conferma nuova password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Ripeti la password"
                  minLength={6}
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {password && confirmPassword && password !== confirmPassword && (
                <p className="text-sm text-destructive">Le password non coincidono</p>
              )}
            </div>

            <div className="space-y-2">
              <div className="text-xs text-muted-foreground space-y-1">
                <p>La password deve contenere:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li className={password.length >= 6 ? 'text-green-600' : ''}>
                    Almeno 6 caratteri
                  </li>
                </ul>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full bg-gradient-hero hover:shadow-elegant"
              disabled={loading || password !== confirmPassword || password.length < 6}
            >
              {loading ? 'Aggiornamento in corso...' : 'Aggiorna password'}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <div className="space-y-2">
              <Button
                variant="link"
                onClick={() => navigate('/auth')}
                className="text-sm"
              >
                ← Torna al login
              </Button>
              <br />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/test-reset-password')}
                className="text-xs opacity-70 hover:opacity-100"
              >
                🧪 Diagnostica Reset Password
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;