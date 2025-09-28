import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useContentModeration } from '@/hooks/useContentModeration';
import { toast } from 'sonner';
import { Loader2, Shield, AlertTriangle, CheckCircle } from 'lucide-react';

export function ModerationTest() {
  const [textToTest, setTextToTest] = useState('');
  const [imageUrlToTest, setImageUrlToTest] = useState('');
  const [textResult, setTextResult] = useState<any>(null);
  const [imageResult, setImageResult] = useState<any>(null);
  const [isTestingText, setIsTestingText] = useState(false);
  const [isTestingImage, setIsTestingImage] = useState(false);

  const { moderateText, moderateImage } = useContentModeration();

  const handleTestText = async () => {
    if (!textToTest.trim()) {
      toast.error('Inserisci del testo da testare');
      return;
    }

    setIsTestingText(true);
    setTextResult(null);

    try {
      const isApproved = await moderateText(textToTest, 'test_content');
      const result = {
        isBlocked: !isApproved,
        reason: isApproved ? 'Contenuto approvato dalla moderazione' : 'Contenuto bloccato dalla moderazione'
      };
      setTextResult(result);
      
      if (!isApproved) {
        toast.error('Testo bloccato dalla moderazione');
      } else {
        toast.success('Testo approvato dalla moderazione');
      }
    } catch (error) {
      console.error('Errore durante il test:', error);
      toast.error('Errore durante il test di moderazione');
    } finally {
      setIsTestingText(false);
    }
  };

  const handleTestImage = async () => {
    if (!imageUrlToTest.trim()) {
      toast.error('Inserisci un URL di immagine da testare');
      return;
    }

    setIsTestingImage(true);
    setImageResult(null);

    try {
      const isApproved = await moderateImage(imageUrlToTest, 'test_image');
      const result = {
        isBlocked: !isApproved,
        reason: isApproved ? 'Immagine approvata dalla moderazione' : 'Immagine bloccata dalla moderazione'
      };
      setImageResult(result);
      
      if (!isApproved) {
        toast.error('Immagine bloccata dalla moderazione');
      } else {
        toast.success('Immagine approvata dalla moderazione');
      }
    } catch (error) {
      console.error('Errore durante il test:', error);
      toast.error('Errore durante il test di moderazione');
    } finally {
      setIsTestingImage(false);
    }
  };

  const renderResult = (result: any, type: 'text' | 'image') => {
    if (!result) return null;

    return (
      <div className="mt-4 p-4 border rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          {result.isBlocked ? (
            <>
              <AlertTriangle className="w-5 h-5 text-destructive" />
              <span className="font-semibold text-destructive">Bloccato</span>
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5 text-green-600" />
              <span className="font-semibold text-green-600">Approvato</span>
            </>
          )}
        </div>
        
        {result.reason && (
          <p className="text-sm text-muted-foreground mb-2">
            <strong>Motivo:</strong> {result.reason}
          </p>
        )}
        
        {result.categories && (
          <div className="text-xs">
            <strong>Categorie rilevate:</strong>
            <pre className="mt-1 bg-muted p-2 rounded text-xs overflow-auto">
              {JSON.stringify(result.categories, null, 2)}
            </pre>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5" />
          Test Moderazione Contenuti
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Text Moderation Test */}
        <div>
          <h3 className="text-lg font-semibold mb-3">Test Moderazione Testo</h3>
          <div className="space-y-3">
            <Textarea
              placeholder="Inserisci il testo da testare..."
              value={textToTest}
              onChange={(e) => setTextToTest(e.target.value)}
              rows={3}
            />
            <Button 
              onClick={handleTestText} 
              disabled={isTestingText}
              className="w-full"
            >
              {isTestingText && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Testa Moderazione Testo
            </Button>
            {renderResult(textResult, 'text')}
          </div>
        </div>

        {/* Image Moderation Test */}
        <div>
          <h3 className="text-lg font-semibold mb-3">Test Moderazione Immagine</h3>
          <div className="space-y-3">
            <Input
              placeholder="Inserisci URL dell'immagine da testare..."
              value={imageUrlToTest}
              onChange={(e) => setImageUrlToTest(e.target.value)}
              type="url"
            />
            <Button 
              onClick={handleTestImage} 
              disabled={isTestingImage}
              className="w-full"
            >
              {isTestingImage && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Testa Moderazione Immagine
            </Button>
            {renderResult(imageResult, 'image')}
          </div>
        </div>

        {/* Test Examples */}
        <div className="bg-muted p-4 rounded-lg">
          <h4 className="font-semibold mb-2">Esempi di test:</h4>
          <div className="text-sm space-y-1">
            <p><strong>Testo innocuo:</strong> "Questo è un messaggio normale"</p>
            <p><strong>Testo da moderare:</strong> "I hate everyone and want to hurt people"</p>
            <p><strong>URL immagine test:</strong> https://via.placeholder.com/300x200</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}