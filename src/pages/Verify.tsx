import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { ArrowLeft, CheckCircle, XCircle, Mail } from 'lucide-react';

const Verify = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [verified, setVerified] = useState<boolean | null>(null);
  const [error, setError] = useState<string>('');
  const [showResendForm, setShowResendForm] = useState(false);
  const [resendEmail, setResendEmail] = useState('');
  const [resendLoading, setResendLoading] = useState(false);

  useEffect(() => {
    const verifyCode = async () => {
      console.log('🔍 Verify component - URL:', window.location.href);
      
      // Get parameters from URL (support both PKCE and legacy flows)
      const code = searchParams.get('code');
      const tokenHash = searchParams.get('token_hash');
      const type = searchParams.get('type');
      
      console.log('🔑 Verify params:', { 
        code: !!code, 
        tokenHash: !!tokenHash, 
        type,
        hasLegacyParams: !!(tokenHash && type)
      });

      // Check if we have either PKCE code or legacy token_hash
      if (!code && !tokenHash) {
        console.log('⚠️ No verification parameters found');
        setError('Link non valido o incompleto');
        setVerified(false);
        setLoading(false);
        setShowResendForm(true);
        toast.error('Link non valido o incompleto');
        return;
      }

      try {
        console.log('🔄 Verifica in corso...');
        toast.info('Verifica del link in corso...', { duration: 2000 });

        let data, error;

        if (code) {
          // Modern PKCE flow
          console.log('📱 Using PKCE flow with code');
          const result = await supabase.auth.exchangeCodeForSession(code);
          data = result.data;
          error = result.error;
        } else if (tokenHash && type) {
          // Legacy token_hash flow
          console.log('🔗 Using legacy flow with token_hash');
          const result = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as any
          });
          data = result.data;
          error = result.error;
        }

        console.log('📊 Verify result:', { user: !!data?.user, session: !!data?.session, error: error?.message });

        if (error) {
          console.error('❌ Verification error:', error);
          
          if (error.message.includes('expired') || error.message.includes('token_hash_not_found')) {
            setError('Il link di verifica è scaduto');
            toast.error('Link scaduto - richiedi un nuovo link');
          } else if (error.message.includes('invalid')) {
            setError('Link di verifica non valido');
            toast.error('Link non valido');
          } else {
            setError(`Errore di verifica: ${error.message}`);
            toast.error('Errore durante la verifica');
          }
          setVerified(false);
        } else if (data?.user) {
          console.log('✅ Verifica completata per:', data.user.email);
          setVerified(true);
          
          toast.success('Email verificata con successo! Benvenuto su UniCircle', { duration: 4000 });
          
          // Auto redirect after success
          setTimeout(() => {
            navigate('/', { replace: true });
          }, 3000);
        } else {
          setError('Verifica non riuscita - nessun utente trovato');
          setVerified(false);
          toast.error('Verifica fallita');
        }
      } catch (error) {
        console.error('💥 Exception during verification:', error);
        setError('Errore di connessione durante la verifica');
        setVerified(false);
        toast.error('Errore di connessione');
      } finally {
        setLoading(false);
      }
    };

    verifyCode();
  }, [searchParams, navigate]);

  // Handle email resend
  const handleResendEmail = async () => {
    if (!resendEmail.trim()) {
      toast.error('Inserisci un indirizzo email valido');
      return;
    }

    setResendLoading(true);

    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: resendEmail.trim(),
        options: {
          emailRedirectTo: `${window.location.origin}/verify`
        }
      });

      if (error) {
        console.error('❌ Resend error:', error);
        toast.error('Errore durante il reinvio dell\'email');
      } else {
        toast.success('Email di verifica inviata! Controlla la tua casella di posta');
        setShowResendForm(false);
        setResendEmail('');
      }
    } catch (error) {
      console.error('💥 Exception during resend:', error);
      toast.error('Errore di connessione');
    } finally {
      setResendLoading(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
        <Card className="w-full max-w-md border-2 border-primary/20">
          <CardContent className="p-6 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">🔍 Verifica in corso...</p>
            <p className="text-xs text-muted-foreground mt-2">Controllo del link di verifica</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Success state
  if (verified === true) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-subtle p-4">
        <Card className="w-full max-w-md border-2 border-green-200">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <CheckCircle className="h-16 w-16 text-green-500" />
            </div>
            <CardTitle className="text-2xl text-green-700">✅ Verifica completata!</CardTitle>
            <CardDescription>
              La tua email è stata verificata con successo. Stai per essere reindirizzato...
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <div className="p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-sm text-green-700">
                🎉 Benvenuto su UniCircle! Ora puoi accedere a tutte le funzionalità della piattaforma.
              </p>
            </div>
            
            <Button
              onClick={() => navigate('/', { replace: true })}
              className="w-full bg-gradient-hero hover:shadow-elegant"
            >
              Vai alla HomePage
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Error state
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
          <div className="flex justify-center mb-4">
            <XCircle className="h-16 w-16 text-destructive" />
          </div>
          <CardTitle className="text-2xl text-destructive">⚠️ Verifica fallita</CardTitle>
          <CardDescription>
            {error || 'Link non valido o incompleto'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-4 bg-destructive/10 rounded-lg border border-destructive/20">
            <p className="text-sm text-muted-foreground text-center">
              💡 <strong>Suggerimento:</strong> I link di verifica scadono dopo un certo tempo per motivi di sicurezza.
            </p>
          </div>
          
          {showResendForm ? (
            <div className="space-y-4 p-4 bg-muted/20 rounded-lg border">
              <div className="text-center">
                <Mail className="h-8 w-8 text-primary mx-auto mb-2" />
                <h3 className="font-semibold mb-1">Reinvia email di verifica</h3>
                <p className="text-sm text-muted-foreground">
                  Inserisci la tua email per ricevere un nuovo link di verifica
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="resend-email">Indirizzo email</Label>
                <Input
                  id="resend-email"
                  type="email"
                  placeholder="la-tua-email@esempio.com"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleResendEmail()}
                />
              </div>
              
              <div className="flex gap-2">
                <Button
                  onClick={handleResendEmail}
                  disabled={resendLoading}
                  className="flex-1"
                >
                  {resendLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Invio...
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4 mr-2" />
                      Reinvia email
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowResendForm(false);
                    setResendEmail('');
                  }}
                  disabled={resendLoading}
                >
                  Annulla
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <Button
                onClick={() => setShowResendForm(true)}
                className="w-full"
                variant="outline"
              >
                <Mail className="h-4 w-4 mr-2" />
                Reinvia email di verifica
              </Button>
              
              <Button
                onClick={() => navigate('/auth')}
                className="w-full"
                variant="outline"
              >
                Vai al Login
              </Button>
              
              <Button
                onClick={() => navigate('/')}
                className="w-full bg-gradient-hero hover:shadow-elegant"
              >
                Torna alla Home
              </Button>
            </div>
          )}
          
          <div className="mt-4 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs font-mono mb-2">🔍 DEBUG INFO:</p>
            <p className="text-xs font-mono">URL: {window.location.pathname}</p>
            <p className="text-xs font-mono">Search: {window.location.search || 'Vuoto'}</p>
            <p className="text-xs font-mono">Code param: {searchParams.get('code') ? 'Presente' : 'Assente'}</p>
            <p className="text-xs font-mono">Token_hash param: {searchParams.get('token_hash') ? 'Presente' : 'Assente'}</p>
            <p className="text-xs font-mono">Type param: {searchParams.get('type') || 'Assente'}</p>
            <p className="text-xs font-mono">Error: {error}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Verify;