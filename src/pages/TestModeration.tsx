import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, TestTube, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/hooks/use-toast";
import { ModerationTroubleshooting } from "@/components/ModerationTroubleshooting";
import { ModerationSystemStatus } from "@/components/ModerationSystemStatus";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

interface ApiTestResult {
  timestamp: string;
  openai: {
    status: string;
    http_status?: number;
    duration_ms?: number;
    error?: string;
    details?: any;
  };
  google_vision: {
    status: string;
    http_status?: number;
    duration_ms?: number;
    error?: string;
    details?: any;
  };
}

export default function TestModeration() {
  const [results, setResults] = useState<ApiTestResult | null>(null);
  const [testing, setTesting] = useState(false);

  const runTests = async () => {
    setTesting(true);
    setResults(null);
    
    try {
      console.log("🧪 Starting moderation API tests...");
      
      const { data, error } = await supabase.functions.invoke('test-moderation-apis');
      
      if (error) {
        console.error("Test error:", error);
        toast({
          title: "Errore nei test",
          description: error.message,
          variant: "destructive"
        });
      } else {
        console.log("✅ Test completed:", data);
        setResults(data);
        
        const allSuccess = data?.openai?.status === 'success' && data?.google_vision?.status === 'success';
        toast({
          title: allSuccess ? "Test completati con successo" : "Test completati con errori",
          description: allSuccess ? 
            "Entrambe le API stanno funzionando correttamente" : 
            "Alcune API hanno problemi. Vedi i dettagli sotto.",
          variant: allSuccess ? "default" : "destructive"
        });
      }
    } catch (error: any) {
      console.error("Test error:", error);
      toast({
        title: "Errore nei test",
        description: "Impossibile eseguire i test delle API",
        variant: "destructive"
      });
    } finally {
      setTesting(false);
    }
  };

  const getStatusBadge = (status: string, httpStatus?: number) => {
    if (status === 'success') {
      return <Badge className="bg-green-100 text-green-800 border-green-200">✅ Successo</Badge>;
    } else if (status === 'failed') {
      if (httpStatus === 429) {
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-200">⏳ Rate Limit</Badge>;
      }
      return <Badge variant="destructive">❌ Errore</Badge>;
    }
    return <Badge variant="outline">⏸️ Non testato</Badge>;
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Sistema Moderazione</h1>
        <p className="text-muted-foreground max-w-2xl mx-auto">
          Sistema completo di moderazione per contenuti text (OpenAI) e immagini (Google Vision) 
          con cache, retry intelligente e gestione ottimizzata dei rate limits.
        </p>
      </div>

      <Tabs defaultValue="status" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="status" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Stato Sistema
          </TabsTrigger>
          <TabsTrigger value="test" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Test API
          </TabsTrigger>
          <TabsTrigger value="troubleshooting">
            Risoluzione Problemi
          </TabsTrigger>
        </TabsList>

        <TabsContent value="status" className="space-y-6">
          <ModerationSystemStatus />
        </TabsContent>

        <TabsContent value="test" className="space-y-6">
          <div className="text-center">
            <Button 
              onClick={runTests} 
              disabled={testing}
              size="lg"
              className="bg-primary hover:bg-primary/90"
            >
              {testing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Testando API...
                </>
              ) : (
                <>
                  <TestTube className="mr-2 h-4 w-4" />
                  Testa API
                </>
              )}
            </Button>
          </div>

          {/* Test Results */}
          {results && (
            <Card>
              <CardHeader>
                <CardTitle>Risultati Test</CardTitle>
                <CardDescription>
                  Testato il {new Date(results.timestamp).toLocaleString('it-IT')}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* OpenAI Results */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">OpenAI Moderation API</h3>
                    {getStatusBadge(results.openai.status, results.openai.http_status)}
                  </div>
                  
                  {results.openai.status === 'success' ? (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-800">
                        <strong>✅ API Funzionante</strong> - Risposta in {results.openai.duration_ms}ms
                      </p>
                      {results.openai.details?.model && (
                        <p className="text-xs text-green-700 mt-1">
                          Modello: {results.openai.details.model}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-800">
                        <strong>❌ Errore HTTP {results.openai.http_status}</strong>
                      </p>
                      {results.openai.error && (
                        <p className="text-xs text-red-700 mt-1">{results.openai.error}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Google Vision Results */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Google Vision API</h3>
                    {getStatusBadge(results.google_vision.status, results.google_vision.http_status)}
                  </div>
                  
                  {results.google_vision.status === 'success' ? (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-800">
                        <strong>✅ API Funzionante</strong> - Risposta in {results.google_vision.duration_ms}ms
                      </p>
                      {results.google_vision.details?.has_safe_search && (
                        <p className="text-xs text-green-700 mt-1">
                          SafeSearch attivo
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-sm text-red-800">
                        <strong>❌ Errore HTTP {results.google_vision.http_status}</strong>
                      </p>
                      {results.google_vision.error && (
                        <p className="text-xs text-red-700 mt-1">{results.google_vision.error}</p>
                      )}
                    </div>
                  )}
                </div>

                {/* Raw Response (for debugging) */}
                <details className="mt-4">
                  <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                    Mostra risposta completa (debug)
                  </summary>
                  <pre className="mt-2 p-3 bg-muted rounded text-xs overflow-x-auto">
                    {JSON.stringify(results, null, 2)}
                  </pre>
                </details>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="troubleshooting">
          <ModerationTroubleshooting results={results} />
        </TabsContent>
      </Tabs>
    </div>
  );
}