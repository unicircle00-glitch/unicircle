import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';

interface ModerationResult {
  isBlocked: boolean;
  reason?: string;
  categories?: Record<string, boolean>;
  categoryScores?: Record<string, number>;
}

interface ImageModerationResult {
  isBlocked: boolean;
  reason?: string;
  safeSearch?: {
    adult: string;
    violence: string;
    racy: string;
    spoof: string;
    medical: string;
  };
}

export const useContentModeration = () => {
  const { user } = useAuth();
  const [moderating, setModerating] = useState(false);

  const moderateText = useCallback(async (
    content: string, 
    context: string,
    showToast: boolean = true
  ): Promise<boolean> => {
    if (!content?.trim()) {
      return true; // Allow empty content
    }

    setModerating(true);
    
    try {
      console.log(`🛡️ Moderating text for context: ${context}`);
      
      const { data, error } = await supabase.functions.invoke('moderate-text', {
        body: {
          content: content.trim(),
          context,
          userId: user?.id
        }
      });

      if (error) {
        console.error('❌ Text moderation error:', error);
        if (showToast) {
          toast({
            title: "Errore di moderazione",
            description: "Impossibile verificare il contenuto. Riprova tra poco.",
            variant: "destructive"
          });
        }
        return false; // Block on error for safety
      }

      const result = data;
      
      if (result.isBlocked) {
        console.log('🚫 Content blocked:', { reason: result.reason, categories: result.categories });
        
        if (showToast) {
          toast({
            title: "Contenuto non consentito",
            description: "Il testo inserito non rispetta le nostre linee guida. Modifica il contenuto e riprova.",
            variant: "destructive"
          });
        }
        return false;
      }

      console.log('✅ Content approved');
      return true;

    } catch (error) {
      console.error('❌ Text moderation failed:', error);
      if (showToast) {
        toast({
          title: "Errore di moderazione",
          description: "Impossibile verificare il contenuto. Riprova tra poco.",
          variant: "destructive"
        });
      }
      return false; // Block on error for safety
    } finally {
      setModerating(false);
    }
  }, [user?.id]);

  const moderateImage = useCallback(async (
    imageUrl: string, 
    context: string,
    showToast: boolean = true
  ): Promise<boolean> => {
    if (!imageUrl?.trim()) {
      return true; // Allow empty URL
    }

    setModerating(true);
    
    try {
      console.log(`🛡️ Moderating image for context: ${context}`);
      
      const { data, error } = await supabase.functions.invoke('moderate-image', {
        body: {
          imageUrl,
          context,
          userId: user?.id
        }
      });

      if (error) {
        console.error('❌ Image moderation error:', error);
        if (showToast) {
          toast({
            title: "Errore di moderazione",
            description: "Impossibile verificare l'immagine. Riprova tra poco.",
            variant: "destructive"
          });
        }
        return false; // Block on error for safety
      }

      const result = data;
      
      if (result.isBlocked) {
        console.log('🚫 Image blocked:', { reason: result.reason });
        
        if (showToast) {
          toast({
            title: "Immagine non consentita",
            description: "L'immagine non rispetta le nostre linee guida. Caricane un'altra.",
            variant: "destructive"
          });
        }
        return false;
      }

      console.log('✅ Image approved');
      return true;

    } catch (error) {
      console.error('❌ Image moderation failed:', error);
      if (showToast) {
        toast({
          title: "Errore di moderazione",
          description: "Impossibile verificare l'immagine. Riprova tra poco.",
          variant: "destructive"
        });
      }
      return false; // Block on error for safety
    } finally {
      setModerating(false);
    }
  }, [user?.id]);

  const moderateMultipleTexts = useCallback(async (
    texts: Array<{ content: string; context: string }>,
    showToast: boolean = true
  ): Promise<boolean> => {
    if (texts.length === 0) return true;

    setModerating(true);
    
    try {
      // Check all texts in parallel
      const results = await Promise.all(
        texts.map(({ content, context }) => 
          moderateText(content, context, false) // Don't show individual toasts
        )
      );

      const allApproved = results.every(result => result === true);
      
      if (!allApproved && showToast) {
        toast({
          title: "Contenuto non consentito",
          description: "Alcuni campi contengono contenuto non appropriato. Verifica e modifica i dati inseriti.",
          variant: "destructive"
        });
      }

      return allApproved;

    } catch (error) {
      console.error('❌ Multiple text moderation failed:', error);
      if (showToast) {
        toast({
          title: "Errore di moderazione",
          description: "Impossibile verificare il contenuto. Riprova tra poco.",
          variant: "destructive"
        });
      }
      return false;
    } finally {
      setModerating(false);
    }
  }, [moderateText]);

  return {
    moderateText,
    moderateImage,
    moderateMultipleTexts,
    moderating
  };
};