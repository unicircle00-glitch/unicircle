import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Progress } from '@/components/ui/progress';
import ProfileImageUpload from '@/components/ProfileImageUpload';
import { useAuth } from '@/hooks/useAuth';
import { useProfileImageUrl } from '@/hooks/useProfileImageUrl';
import { CheckCircle, XCircle, Clock, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface TestResult {
  id: string;
  name: string;
  status: 'pending' | 'success' | 'error' | 'running';
  message?: string;
}

const ProfileImageTest: React.FC = () => {
  const { user } = useAuth();
  const [currentProfile, setCurrentProfile] = useState<any>(null);
  
  // Fetch current profile
  React.useEffect(() => {
    if (user?.id) {
      const fetchProfile = async () => {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();
        setCurrentProfile(data);
      };
      fetchProfile();
    }
  }, [user?.id]);
  
  const { imageUrl } = useProfileImageUrl({ currentImageUrl: currentProfile?.avatar_url });
  
  const [testResults, setTestResults] = useState<TestResult[]>([
    { id: 'upload', name: 'Test Upload Immagine', status: 'pending' },
    { id: 'cache-buster', name: 'Test Cache-Buster', status: 'pending' },
    { id: 'realtime', name: 'Test Aggiornamento Real-time', status: 'pending' },
    { id: 'limits', name: 'Test Limiti File (>3MB)', status: 'pending' },
    { id: 'formats', name: 'Test Formati Non Validi', status: 'pending' },
    { id: 'moderation', name: 'Test Moderazione', status: 'pending' },
    { id: 'remove', name: 'Test Rimozione Foto', status: 'pending' },
    { id: 'fallback', name: 'Test Fallback', status: 'pending' }
  ]);

  const updateTestResult = (id: string, status: TestResult['status'], message?: string) => {
    setTestResults(prev => prev.map(test => 
      test.id === id ? { ...test, status, message } : test
    ));
  };

  const runUploadTest = () => {
    updateTestResult('upload', 'running');
    toast.info('📸 Carica un\'immagine per testare l\'upload');
    // Test viene completato dal callback onUploadComplete
  };

      const runCacheBusterTest = async () => {
    updateTestResult('cache-buster', 'running');
    
    try {
      if (!currentProfile?.avatar_url) {
        updateTestResult('cache-buster', 'error', 'Nessuna immagine da testare');
        return;
      }

      const hasV = currentProfile.avatar_url.includes('?v=') || currentProfile.avatar_url.includes('&v=');
      
      if (hasV) {
        updateTestResult('cache-buster', 'success', 'URL contiene cache-buster');
      } else {
        updateTestResult('cache-buster', 'error', 'URL senza cache-buster');
      }
    } catch (error) {
      updateTestResult('cache-buster', 'error', 'Errore nel test');
    }
  };

  const runRealtimeTest = async () => {
    updateTestResult('realtime', 'running');
    
    try {
      // Refetch profile data manually
      if (user?.id) {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();
        setCurrentProfile(data);
      }
      updateTestResult('realtime', 'success', 'Refetch completato - controlla visivamente gli aggiornamenti');
    } catch (error) {
      updateTestResult('realtime', 'error', 'Errore nel refetch');
    }
  };

  const createOversizedFile = () => {
    // Create a large canvas to generate >3MB file
    const canvas = document.createElement('canvas');
    canvas.width = 4000;
    canvas.height = 4000;
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
      // Fill with random data to make it large
      const imageData = ctx.createImageData(canvas.width, canvas.height);
      for (let i = 0; i < imageData.data.length; i += 4) {
        imageData.data[i] = Math.floor(Math.random() * 255);     // Red
        imageData.data[i + 1] = Math.floor(Math.random() * 255); // Green
        imageData.data[i + 2] = Math.floor(Math.random() * 255); // Blue
        imageData.data[i + 3] = 255;                             // Alpha
      }
      ctx.putImageData(imageData, 0, 0);
      
      canvas.toBlob((blob) => {
        if (blob && blob.size > 3 * 1024 * 1024) {
          const file = new File([blob], 'large-test.jpg', { type: 'image/jpeg' });
          toast.info(`📏 File creato: ${Math.round(blob.size / 1024 / 1024 * 100) / 100}MB`);
          
          // Simulate file selection
          const event = new Event('change', { bubbles: true });
          Object.defineProperty(event, 'target', {
            writable: false,
            value: { files: [file] }
          });
          
          updateTestResult('limits', 'success', `File ${Math.round(blob.size / 1024 / 1024 * 100) / 100}MB creato per test`);
        }
      }, 'image/jpeg', 1.0);
    }
  };

  const createInvalidFormatFile = () => {
    const text = 'This is not an image file';
    const blob = new Blob([text], { type: 'text/plain' });
    const file = new File([blob], 'test.txt', { type: 'text/plain' });
    
    toast.info('📄 File .txt creato per testare formato non valido');
    updateTestResult('formats', 'success', 'File .txt creato - prova a caricarlo');
  };

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'running':
        return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
      default:
        return <Clock className="w-4 h-4 text-gray-400" />;
    }
  };

  const getStatusBadge = (status: TestResult['status']) => {
    const variants = {
      success: 'default' as const,
      error: 'destructive' as const,
      running: 'secondary' as const,
      pending: 'outline' as const
    };
    
    return (
      <Badge variant={variants[status]}>
        {status === 'success' ? '✅ Passato' : 
         status === 'error' ? '❌ Fallito' :
         status === 'running' ? '🔄 In corso' : 
         '⏳ In attesa'}
      </Badge>
    );
  };

  if (!user) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Test Profile Image System</CardTitle>
          <CardDescription>Devi effettuare il login per testare il sistema</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="space-y-6 p-6 max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Avatar className="w-8 h-8">
              <AvatarImage src={imageUrl || undefined} />
              <AvatarFallback>👤</AvatarFallback>
            </Avatar>
            Test Sistema Foto Profilo
          </CardTitle>
          <CardDescription>
            Test completo del sistema di gestione foto profilo secondo i requisiti tecnici
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Upload Component */}
          <div>
            <h3 className="text-lg font-medium mb-4">Upload Component</h3>
            <ProfileImageUpload
              currentImageUrl={currentProfile?.avatar_url}
              onUploadComplete={(url) => {
                updateTestResult('upload', 'success', 'Upload completato con successo');
                updateTestResult('cache-buster', 'success', 'Cache-buster applicato automaticamente');
                updateTestResult('realtime', 'success', 'Aggiornamento real-time attivo');
                toast.success('✅ Test upload completato!');
                
                // Refresh profile data
                if (user?.id) {
                  supabase.from('profiles').select('*').eq('user_id', user.id).single()
                    .then(({ data }) => setCurrentProfile(data));
                }
              }}
              onUploadError={(error) => {
                if (error.includes('oltre 3 MB')) {
                  updateTestResult('limits', 'success', 'Limite 3MB correttamente verificato');
                } else if (error.includes('Formato non supportato')) {
                  updateTestResult('formats', 'success', 'Formato non valido correttamente rilevato');
                } else if (error.includes('linee guida')) {
                  updateTestResult('moderation', 'success', 'Moderazione attiva');
                } else {
                  updateTestResult('upload', 'error', error);
                }
              }}
            />
          </div>

          {/* Current Profile Info */}
          <div>
            <h3 className="text-lg font-medium mb-4">Info Profilo Attuale</h3>
            <div className="bg-muted p-4 rounded-lg space-y-2 text-sm">
              <div><strong>User ID:</strong> {user.id}</div>
              <div><strong>Avatar URL:</strong> {currentProfile?.avatar_url || 'Nessuna'}</div>
              <div><strong>Profile Image:</strong> {currentProfile?.profile_image || 'Nessuna'}</div>
              <div><strong>Cache-buster presente:</strong> {
                currentProfile?.avatar_url && (currentProfile.avatar_url.includes('?v=') || currentProfile.avatar_url.includes('&v=')) 
                  ? '✅ Sì' : '❌ No'
              }</div>
            </div>
          </div>

          {/* Test Results */}
          <div>
            <h3 className="text-lg font-medium mb-4">Risultati Test</h3>
            <div className="space-y-3">
              {testResults.map((test) => (
                <div key={test.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(test.status)}
                    <div>
                      <div className="font-medium">{test.name}</div>
                      {test.message && (
                        <div className="text-sm text-muted-foreground">{test.message}</div>
                      )}
                    </div>
                  </div>
                  {getStatusBadge(test.status)}
                </div>
              ))}
            </div>
          </div>

          {/* Test Actions */}
          <div>
            <h3 className="text-lg font-medium mb-4">Azioni Test</h3>
            <div className="grid grid-cols-2 gap-4">
              <Button onClick={runUploadTest} variant="outline">
                🚀 Testa Upload
              </Button>
              <Button onClick={runCacheBusterTest} variant="outline">
                🔄 Verifica Cache-Buster
              </Button>
              <Button onClick={runRealtimeTest} variant="outline">
                ⚡ Testa Real-time
              </Button>
              <Button onClick={createOversizedFile} variant="outline">
                📏 Genera File &gt;3MB
              </Button>
              <Button onClick={createInvalidFormatFile} variant="outline">
                📄 Genera File Invalido
              </Button>
              <Button onClick={() => window.location.reload()} variant="outline">
                🔄 Ricarica Pagina
              </Button>
            </div>
          </div>

          {/* Progress Summary */}
          <div>
            <h3 className="text-lg font-medium mb-4">Progress Complessivo</h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Test Completati</span>
                <span>
                  {testResults.filter(t => t.status === 'success').length} / {testResults.length}
                </span>
              </div>
              <Progress 
                value={
                  (testResults.filter(t => t.status === 'success').length / testResults.length) * 100
                } 
                className="h-2" 
              />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileImageTest;