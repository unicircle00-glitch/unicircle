import { AlertTriangle, CheckCircle, ExternalLink, Clock, Key } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";

interface TroubleshootingProps {
  results?: {
    openai?: { status: string; http_status?: number; error?: string };
    google_vision?: { status: string; http_status?: number; error?: string };
  };
}

export const ModerationTroubleshooting = ({ results }: TroubleshootingProps) => {
  const openaiStatus = results?.openai?.status;
  const googleStatus = results?.google_vision?.status;
  const openaiError = results?.openai?.http_status;
  const googleError = results?.google_vision?.http_status;

  return (
    <div className="space-y-6">
      {/* Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            Stato Configurazione API
          </CardTitle>
          <CardDescription>
            Verifica e risolvi i problemi di configurazione delle API di moderazione
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <span className="font-medium">OpenAI API</span>
              <Badge variant={openaiStatus === 'success' ? 'default' : 'destructive'}>
                {openaiStatus === 'success' ? (
                  <CheckCircle className="h-3 w-3 mr-1" />
                ) : (
                  <AlertTriangle className="h-3 w-3 mr-1" />
                )}
                {openaiStatus === 'success' ? 'Funzionante' : 
                 openaiError === 429 ? 'Rate Limit' : 'Errore'}
              </Badge>
            </div>
            <div className="flex items-center justify-between p-3 border rounded-lg">
              <span className="font-medium">Google Vision API</span>
              <Badge variant={googleStatus === 'success' ? 'default' : 'destructive'}>
                {googleStatus === 'success' ? (
                  <CheckCircle className="h-3 w-3 mr-1" />
                ) : (
                  <AlertTriangle className="h-3 w-3 mr-1" />
                )}
                {googleStatus === 'success' ? 'Funzionante' : 
                 googleError === 400 ? 'Chiave Non Valida' : 'Errore'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* OpenAI Troubleshooting */}
      {openaiError === 429 && (
        <Alert>
          <Clock className="h-4 w-4" />
          <AlertDescription>
            <strong>OpenAI Rate Limit Raggiunto</strong>
            <p className="mt-2">L'API OpenAI sta limitando le richieste. Questo è normale per nuove chiavi API o durante i test intensivi.</p>
            <div className="mt-3 space-y-1">
              <p>• <strong>Attendi 1-2 minuti</strong> prima di ritestare</p>
              <p>• Le chiavi API gratuite hanno limiti più bassi</p>
              <p>• Considera l'upgrade a un piano a pagamento per limiti più alti</p>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Google Vision Troubleshooting */}
      {googleError === 400 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            <strong>Google Vision API - Chiave Scaduta</strong>
            <p className="mt-2">La chiave API è scaduta o non valida. Serve una nuova chiave.</p>
            
            <div className="mt-4 space-y-3">
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="font-medium text-red-900">🔑 Aggiorna Chiave API</p>
                <a 
                  href="https://console.cloud.google.com/apis/credentials" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-red-600 underline mt-1"
                >
                  Crea nuova chiave API <ExternalLink className="h-3 w-3" />
                </a>
                <p className="text-sm text-red-700 mt-1">
                  Genera una nuova API key e aggiornala nei Supabase Secrets
                </p>
              </div>
              
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium">1. Vai alla Google Cloud Console</p>
                <a 
                  href="https://console.cloud.google.com/apis/library/vision.googleapis.com" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-primary underline mt-1"
                >
                  Verifica Vision API abilitata <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium">2. Verifica il Billing</p>
                <a 
                  href="https://console.cloud.google.com/billing" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-primary underline mt-1"
                >
                  Configura Billing <ExternalLink className="h-3 w-3" />
                </a>
                <p className="text-sm text-muted-foreground mt-1">
                  Google Vision richiede un account billing attivo
                </p>
              </div>
              
              <div className="p-3 bg-muted rounded-lg">
                <p className="font-medium">3. Crea Nuova Chiave API</p>
                <div className="text-sm text-muted-foreground mt-2 space-y-1">
                  <p>• Crea una nuova "API Key" (la vecchia è scaduta)</p>
                  <p>• Limita l'accesso solo a "Cloud Vision API"</p>
                  <p>• Usa restrizioni IP per server (non referrer)</p>
                  <p>• Aggiorna la chiave nei Supabase Secrets</p>
                </div>
              </div>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Success State */}
      {openaiStatus === 'success' && googleStatus === 'success' && (
        <Alert className="border-green-200 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">
            <strong>✅ Configurazione Completata!</strong>
            <p className="mt-1">Entrambe le API di moderazione stanno funzionando correttamente. 
            Il sistema è pronto per moderare contenuti text e immagini.</p>
          </AlertDescription>
        </Alert>
      )}

      {/* Production Recommendations */}
      <Card>
        <CardHeader>
          <CardTitle>🚀 Raccomandazioni per la Produzione</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 border border-blue-200 bg-blue-50 rounded-lg">
              <h4 className="font-semibold text-blue-900 mb-2">📝 OpenAI - Piano Consigliato</h4>
              <div className="text-sm text-blue-800 space-y-2">
                <p>• <strong>Tier 1+ (Piano Pagamento)</strong> per rate limits più alti</p>
                <p>• <strong>Rate Limit Gratuito:</strong> ~3 req/min</p>
                <p>• <strong>Rate Limit Pagamento:</strong> 3,500+ req/min</p>
                <a 
                  href="https://platform.openai.com/account/billing/overview" 
                  target="_blank" 
                  className="flex items-center gap-1 text-blue-600 underline mt-2"
                >
                  Configurare Billing OpenAI <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
            
            <div className="p-4 border border-purple-200 bg-purple-50 rounded-lg">
              <h4 className="font-semibold text-purple-900 mb-2">🖼️ Google Vision - Setup Ottimale</h4>
              <div className="text-sm text-purple-800 space-y-2">
                <p>• <strong>Billing Attivo</strong> per accesso completo</p>
                <p>• <strong>Restrizioni API:</strong> Solo Vision API</p>
                <p>• <strong>Restrizioni Server:</strong> IP-based (non referrer)</p>
                <a 
                  href="https://console.cloud.google.com/billing" 
                  target="_blank" 
                  className="flex items-center gap-1 text-purple-600 underline mt-2"
                >
                  Attivare Billing Google Cloud <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Security & Performance Summary */}
      <Card>
        <CardHeader>
          <CardTitle>🛡️ Sicurezza & Performance</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Key className="h-4 w-4" />
                Sicurezza Chiavi API
              </h4>
              <div className="text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-600" />
                  <span>Archiviate su Supabase Secrets</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-600" />
                  <span>Mai visibili nel client/frontend</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-600" />
                  <span>Accesso solo tramite Edge Functions</span>
                </div>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Ottimizzazioni Performance
              </h4>
              <div className="text-sm space-y-2">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-600" />
                  <span>Cache 24h per contenuti identici</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-600" />
                  <span>Retry automatico con backoff</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-3 w-3 text-green-600" />
                  <span>Rate limiting client-side</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};