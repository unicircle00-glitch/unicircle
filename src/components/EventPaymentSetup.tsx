import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Loader2, CreditCard, CheckCircle, XCircle, Clock, Info } from "lucide-react";

interface PaymentSetupData {
  stripe_account_id: string | null;
  onboarding_status: string;
  charges_enabled: boolean;
  payouts_enabled: boolean;
  details_submitted: boolean;
}

interface EventPaymentSetupProps {
  eventId?: string;
  connectEnabled?: boolean;
  onConnectChange?: (enabled: boolean) => void;
}

export function EventPaymentSetup({ eventId, connectEnabled = false, onConnectChange }: EventPaymentSetupProps) {
  const { user } = useAuth();
  const [paymentSetup, setPaymentSetup] = useState<PaymentSetupData | null>(null);
  const [loading, setLoading] = useState(true);
  const [onboardingLoading, setOnboardingLoading] = useState(false);
  const [connectSwitchEnabled, setConnectSwitchEnabled] = useState(connectEnabled);

  useEffect(() => {
    if (user) {
      fetchPaymentSetup();
    }
  }, [user]);

  useEffect(() => {
    setConnectSwitchEnabled(connectEnabled);
  }, [connectEnabled]);

  const fetchPaymentSetup = async () => {
    try {
      const { data, error } = await supabase
        .from("tutor_payments")
        .select("*")
        .eq("user_id", user?.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error("Error fetching payment setup:", error);
        return;
      }

      setPaymentSetup(data || null);
    } catch (error) {
      console.error("Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const startOnboarding = async () => {
    if (!user) return;

    setOnboardingLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("stripe-connect-onboarding");

      if (error) {
        console.error("Onboarding error:", error);
        toast.error("Errore durante l'avvio dell'onboarding");
        return;
      }

      if (data?.url) {
        window.open(data.url, '_blank');
        toast.success("Onboarding avviato! Completa la configurazione nella nuova finestra");
      }
    } catch (error) {
      console.error("Error:", error);
      toast.error("Errore durante l'avvio dell'onboarding");
    } finally {
      setOnboardingLoading(false);
    }
  };

  const handleConnectToggle = (enabled: boolean) => {
    if (enabled && (!paymentSetup?.charges_enabled || !paymentSetup?.stripe_account_id)) {
      toast.error("Devi prima completare la configurazione dei pagamenti");
      return;
    }
    
    setConnectSwitchEnabled(enabled);
    onConnectChange?.(enabled);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "enabled":
        return <Badge variant="default" className="bg-green-500"><CheckCircle className="w-4 h-4 mr-1" />Abilitato</Badge>;
      case "pending":
        return <Badge variant="secondary"><Clock className="w-4 h-4 mr-1" />In corso</Badge>;
      case "disabled":
      case "not_started":
        return <Badge variant="destructive"><XCircle className="w-4 h-4 mr-1" />Non configurato</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const canEnableConnect = paymentSetup?.charges_enabled && paymentSetup?.stripe_account_id;

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center p-6">
          <Loader2 className="h-6 w-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Pagamenti Diretti
        </CardTitle>
        <CardDescription>
          Ricevi i pagamenti direttamente sul tuo conto invece che sulla piattaforma
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Stripe Connect Setup */}
        {!paymentSetup || paymentSetup.onboarding_status === "not_started" ? (
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-blue-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-blue-900">Configura i pagamenti diretti</h4>
                  <p className="text-sm text-blue-700 mt-1">
                    Per ricevere i pagamenti direttamente sul tuo conto, devi configurare Stripe Connect.
                  </p>
                </div>
              </div>
            </div>
            <Button 
              onClick={startOnboarding} 
              disabled={onboardingLoading}
              className="w-full"
            >
              {onboardingLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Configura Pagamenti Diretti
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Stato Configurazione:</span>
              {getStatusBadge(paymentSetup.onboarding_status)}
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center justify-between">
                <span>Pagamenti:</span>
                {paymentSetup.charges_enabled ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
              </div>
              <div className="flex items-center justify-between">
                <span>Prelievi:</span>
                {paymentSetup.payouts_enabled ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
              </div>
            </div>

            {paymentSetup.onboarding_status === "pending" && (
              <div className="p-4 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-800">
                  Completamento configurazione in corso. Completa il setup per abilitare i pagamenti diretti.
                </p>
                <Button 
                  variant="outline" 
                  onClick={startOnboarding}
                  disabled={onboardingLoading}
                  className="mt-2"
                >
                  {onboardingLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Continua Configurazione
                </Button>
              </div>
            )}

            {/* Connect Toggle */}
            {canEnableConnect && (
              <div className="space-y-4 p-4 bg-green-50 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Switch
                    id="connect-payments"
                    checked={connectSwitchEnabled}
                    onCheckedChange={handleConnectToggle}
                  />
                  <Label htmlFor="connect-payments" className="text-sm font-medium">
                    Abilita pagamenti diretti per questo evento
                  </Label>
                </div>
                <p className="text-xs text-green-700">
                  {connectSwitchEnabled 
                    ? "✅ I pagamenti andranno direttamente sul tuo conto (commissione piattaforma 10%)"
                    : "I pagamenti andranno alla piattaforma"
                  }
                </p>
              </div>
            )}
          </div>
        )}
        
        <div className="text-xs text-muted-foreground p-3 bg-muted rounded-lg">
          <strong>Commissioni:</strong> La piattaforma trattiene il 10% su ogni biglietto quando i pagamenti diretti sono abilitati.
        </div>
      </CardContent>
    </Card>
  );
}