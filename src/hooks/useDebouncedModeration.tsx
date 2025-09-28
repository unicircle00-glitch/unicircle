import { useState, useCallback, useRef, useEffect } from 'react';
import { useContentModeration } from './useContentModeration';
import { toast } from '@/hooks/use-toast';

interface DebouncedModerationOptions {
  debounceMs?: number;
  maxRequestsPerMinute?: number;
}

interface ModerationState {
  isChecking: boolean;
  lastResult: boolean | null;
  error: string | null;
}

export const useDebouncedModeration = (options: DebouncedModerationOptions = {}) => {
  const { debounceMs = 500, maxRequestsPerMinute = 20 } = options;
  const { moderateText, moderateImage, moderating } = useContentModeration();
  
  const [state, setState] = useState<ModerationState>({
    isChecking: false,
    lastResult: null,
    error: null
  });

  const debounceTimerRef = useRef<NodeJS.Timeout>();
  const requestTimestampsRef = useRef<number[]>([]);
  const pendingRequestRef = useRef<AbortController | null>(null);

  // Clean up old timestamps
  const cleanupTimestamps = useCallback(() => {
    const oneMinuteAgo = Date.now() - 60000;
    requestTimestampsRef.current = requestTimestampsRef.current.filter(
      timestamp => timestamp > oneMinuteAgo
    );
  }, []);

  // Check rate limit
  const checkRateLimit = useCallback(() => {
    cleanupTimestamps();
    return requestTimestampsRef.current.length < maxRequestsPerMinute;
  }, [maxRequestsPerMinute, cleanupTimestamps]);

  // Record request
  const recordRequest = useCallback(() => {
    requestTimestampsRef.current.push(Date.now());
  }, []);

  const debouncedModerateText = useCallback((
    content: string,
    context: string,
    onResult?: (approved: boolean) => void
  ) => {
    // Cancel pending request
    if (pendingRequestRef.current) {
      pendingRequestRef.current.abort();
    }

    // Clear existing debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setState(prev => ({ ...prev, isChecking: true, error: null }));

    debounceTimerRef.current = setTimeout(async () => {
      if (!checkRateLimit()) {
        const error = 'Troppe richieste. Riprova tra un minuto.';
        setState({ isChecking: false, lastResult: null, error });
        toast({
          title: "Limite raggiunto",
          description: error,
          variant: "destructive"
        });
        return;
      }

      recordRequest();

      // Create abort controller for this request
      const abortController = new AbortController();
      pendingRequestRef.current = abortController;

      try {
        const approved = await moderateText(content, context, false); // No toast on individual checks
        
        if (!abortController.signal.aborted) {
          setState({ 
            isChecking: false, 
            lastResult: approved, 
            error: null 
          });
          onResult?.(approved);
        }
      } catch (error) {
        if (!abortController.signal.aborted) {
          const errorMessage = 'Errore durante la verifica del contenuto';
          setState({ 
            isChecking: false, 
            lastResult: null, 
            error: errorMessage 
          });
        }
      } finally {
        if (pendingRequestRef.current === abortController) {
          pendingRequestRef.current = null;
        }
      }
    }, debounceMs);
  }, [debounceMs, moderateText, checkRateLimit, recordRequest]);

  const debouncedModerateImage = useCallback((
    imageUrl: string,
    context: string,
    onResult?: (approved: boolean) => void
  ) => {
    // Cancel pending request
    if (pendingRequestRef.current) {
      pendingRequestRef.current.abort();
    }

    // Clear existing debounce timer
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    setState(prev => ({ ...prev, isChecking: true, error: null }));

    debounceTimerRef.current = setTimeout(async () => {
      if (!checkRateLimit()) {
        const error = 'Troppe richieste. Riprova tra un minuto.';
        setState({ isChecking: false, lastResult: null, error });
        toast({
          title: "Limite raggiunto",
          description: error,
          variant: "destructive"
        });
        return;
      }

      recordRequest();

      // Create abort controller for this request
      const abortController = new AbortController();
      pendingRequestRef.current = abortController;

      try {
        const approved = await moderateImage(imageUrl, context, false); // No toast on individual checks
        
        if (!abortController.signal.aborted) {
          setState({ 
            isChecking: false, 
            lastResult: approved, 
            error: null 
          });
          onResult?.(approved);
        }
      } catch (error) {
        if (!abortController.signal.aborted) {
          const errorMessage = 'Errore durante la verifica dell\'immagine';
          setState({ 
            isChecking: false, 
            lastResult: null, 
            error: errorMessage 
          });
        }
      } finally {
        if (pendingRequestRef.current === abortController) {
          pendingRequestRef.current = null;
        }
      }
    }, debounceMs);
  }, [debounceMs, moderateImage, checkRateLimit, recordRequest]);

  const moderateBatch = useCallback(async (
    requests: Array<{ content: string; context: string }>
  ): Promise<boolean> => {
    if (!checkRateLimit()) {
      toast({
        title: "Limite raggiunto",
        description: "Troppe richieste. Riprova tra un minuto.",
        variant: "destructive"
      });
      return false;
    }

    recordRequest();

    try {
      // Use batch moderation in edge function (single API call)
      const results = await Promise.all(
        requests.map(({ content, context }) => moderateText(content, context, false))
      );
      
      return results.every(result => result === true);
    } catch (error) {
      console.error('Batch moderation failed:', error);
      return false;
    }
  }, [moderateText, checkRateLimit, recordRequest]);

  const reset = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    if (pendingRequestRef.current) {
      pendingRequestRef.current.abort();
      pendingRequestRef.current = null;
    }
    setState({
      isChecking: false,
      lastResult: null,
      error: null
    });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      if (pendingRequestRef.current) {
        pendingRequestRef.current.abort();
      }
    };
  }, []);

  return {
    debouncedModerateText,
    debouncedModerateImage,
    moderateBatch,
    reset,
    isChecking: state.isChecking || moderating,
    lastResult: state.lastResult,
    error: state.error,
    requestsRemaining: maxRequestsPerMinute - requestTimestampsRef.current.length
  };
};