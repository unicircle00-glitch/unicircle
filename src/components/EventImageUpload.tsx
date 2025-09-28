import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, X, RefreshCw, AlertTriangle, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface EventImageUploadProps {
  currentImageUrl?: string;
  onImageUploaded: (url: string) => void;
  onImageRemoved: () => void;
  eventId?: string;
  disabled?: boolean;
}

interface UploadError {
  code: string;
  message: string;
  correlationId: string;
}

const EventImageUpload: React.FC<EventImageUploadProps> = ({
  currentImageUrl,
  onImageUploaded,
  onImageRemoved,
  eventId,
  disabled = false
}) => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<UploadError | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [needsFormatCorrection, setNeedsFormatCorrection] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  // Configurazioni
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp'];
  const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const MAX_DIMENSION = 3000;
  const OPTIMAL_WIDTH = 1200; // Larghezza ottimale per eventi
  const OPTIMAL_HEIGHT = 800; // Altezza ottimale per eventi
  const COMPRESSION_QUALITY = 0.85; // Qualità compressione

  // Genera ID di correlazione per il debug
  const generateCorrelationId = () => `img_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Log per debugging
  const logError = useCallback((error: string, details: any, correlationId: string) => {
    console.error(`[EventImageUpload][${correlationId}] ${error}`, details);
  }, []);

  const logInfo = useCallback((message: string, details: any, correlationId: string) => {
    console.info(`[EventImageUpload][${correlationId}] ${message}`, details);
  }, []);

  // Validazione file
  const validateFile = (file: File, correlationId: string): { isValid: boolean; error?: UploadError } => {
    logInfo('Validating file', { 
      name: file.name, 
      size: file.size, 
      type: file.type 
    }, correlationId);

    // Controllo dimensione
    if (file.size > MAX_FILE_SIZE) {
      const error: UploadError = {
        code: 'FILE_TOO_LARGE',
        message: 'Immagine oltre 5 MB. Riduci la dimensione e riprova.',
        correlationId
      };
      logError('File too large', { size: file.size, maxSize: MAX_FILE_SIZE }, correlationId);
      return { isValid: false, error };
    }

    // Controllo MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      const error: UploadError = {
        code: 'INVALID_FORMAT',
        message: 'Formato non supportato. Usa JPG, PNG o WEBP.',
        correlationId
      };
      logError('Invalid MIME type', { type: file.type, allowed: ALLOWED_MIME_TYPES }, correlationId);
      return { isValid: false, error };
    }

    // Controllo estensione
    const extension = file.name.split('.').pop()?.toLowerCase();
    if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
      const error: UploadError = {
        code: 'INVALID_EXTENSION',
        message: 'Formato non supportato. Usa JPG, PNG o WEBP.',
        correlationId
      };
      logError('Invalid extension', { extension, allowed: ALLOWED_EXTENSIONS }, correlationId);
      return { isValid: false, error };
    }

    return { isValid: true };
  };

  // Validazione dimensioni immagine
  const validateImageDimensions = (file: File, correlationId: string): Promise<boolean> => {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      
      img.onload = () => {
        URL.revokeObjectURL(url);
        const isValid = img.width <= MAX_DIMENSION && img.height <= MAX_DIMENSION;
        
        if (!isValid) {
          logError('Image dimensions too large', { 
            width: img.width, 
            height: img.height, 
            maxDimension: MAX_DIMENSION 
          }, correlationId);
        } else {
          logInfo('Image dimensions valid', { 
            width: img.width, 
            height: img.height 
          }, correlationId);
        }
        
        resolve(isValid);
      };
      
      img.onerror = () => {
        URL.revokeObjectURL(url);
        logError('Failed to load image for dimension check', { fileName: file.name }, correlationId);
        resolve(false);
      };
      
      img.src = url;
    });
  };

  // Auto-correzione e ottimizzazione immagine
  const processAndOptimizeImage = async (file: File, correlationId: string): Promise<File> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }

      img.onload = () => {
        try {
          logInfo('Starting image optimization', {
            originalWidth: img.width,
            originalHeight: img.height,
            originalSize: file.size
          }, correlationId);

          let { width, height } = img;
          
          // Calcola dimensioni ottimali mantenendo aspect ratio
          const aspectRatio = width / height;
          
          if (width > OPTIMAL_WIDTH || height > OPTIMAL_HEIGHT) {
            if (aspectRatio > OPTIMAL_WIDTH / OPTIMAL_HEIGHT) {
              // Immagine più larga
              width = OPTIMAL_WIDTH;
              height = OPTIMAL_WIDTH / aspectRatio;
            } else {
              // Immagine più alta
              height = OPTIMAL_HEIGHT;
              width = OPTIMAL_HEIGHT * aspectRatio;
            }
          }

          // Imposta dimensioni canvas
          canvas.width = width;
          canvas.height = height;

          // Applica correzioni di qualità
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          // Disegna l'immagine ridimensionata
          ctx.drawImage(img, 0, 0, width, height);

          // Migliora contrasto e luminosità leggermente
          const imageData = ctx.getImageData(0, 0, width, height);
          const data = imageData.data;
          
          const contrast = 1.1; // Aumento contrasto del 10%
          const brightness = 5; // Aumento luminosità leggero
          
          for (let i = 0; i < data.length; i += 4) {
            // Applica correzioni RGB
            data[i] = Math.min(255, Math.max(0, (data[i] - 128) * contrast + 128 + brightness));     // Red
            data[i + 1] = Math.min(255, Math.max(0, (data[i + 1] - 128) * contrast + 128 + brightness)); // Green  
            data[i + 2] = Math.min(255, Math.max(0, (data[i + 2] - 128) * contrast + 128 + brightness)); // Blue
            // Alpha rimane invariato
          }
          
          ctx.putImageData(imageData, 0, 0);

          // Converti canvas in blob con compressione
          canvas.toBlob((blob) => {
            if (!blob) {
              reject(new Error('Failed to create optimized image blob'));
              return;
            }

            // Crea nuovo file ottimizzato
            const optimizedFile = new File([blob], file.name, {
              type: 'image/jpeg', // Converti sempre a JPEG per migliore compressione
              lastModified: Date.now(),
            });

            logInfo('Image optimization completed', {
              newWidth: width,
              newHeight: height,
              originalSize: file.size,
              optimizedSize: optimizedFile.size,
              compressionRatio: ((file.size - optimizedFile.size) / file.size * 100).toFixed(1) + '%'
            }, correlationId);

            resolve(optimizedFile);
          }, 'image/jpeg', COMPRESSION_QUALITY);

        } catch (error) {
          logError('Image optimization failed', error, correlationId);
          reject(error);
        }
      };

      img.onerror = () => {
        reject(new Error('Failed to load image for optimization'));
      };

      // Gestione orientamento EXIF per correzione automatica
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          // Per semplicità, carichiamo l'immagine direttamente
          // In futuro si potrebbe aggiungere la lettura dei dati EXIF per correzione orientamento
          img.src = e.target.result as string;
        }
      };
      reader.readAsDataURL(file);
    });
  };

  // Moderazione immagine con Google Vision
  const moderateImage = async (file: File, correlationId: string): Promise<boolean> => {
    try {
      logInfo('Starting image moderation', { fileName: file.name }, correlationId);
      
      const formData = new FormData();
      formData.append('image', file);
      
      const { data, error } = await supabase.functions.invoke('moderate-image', {
        body: formData,
      });

      if (error) {
        logError('Moderation API error', error, correlationId);
        return true; // In caso di errore, permettiamo l'upload
      }

      const isAppropriate = data?.isAppropriate ?? true;
      
      logInfo('Moderation completed', { 
        isAppropriate, 
        safeSearchAnnotation: data?.safeSearchAnnotation 
      }, correlationId);

      return isAppropriate;
    } catch (error) {
      logError('Moderation failed', error, correlationId);
      return true; // In caso di errore, permettiamo l'upload
    }
  };

  // Upload file
  const uploadFile = async (file: File, correlationId: string): Promise<string> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Utente non autenticato');

    // Genera nome file univoco
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const fileName = `${user.id}/${eventId || 'new'}/${Date.now()}.${fileExtension}`;
    
    logInfo('Starting file upload', { 
      fileName, 
      originalName: file.name, 
      size: file.size 
    }, correlationId);

    // Upload con progress tracking simulato
    const uploadPromise = supabase.storage
      .from('event-images')
      .upload(fileName, file, {
        contentType: file.type,
        upsert: false
      });

    // Simula progress per UX migliore
    const progressInterval = setInterval(() => {
      setUploadProgress(prev => Math.min(prev + 10, 90));
    }, 100);

    try {
      const { data, error } = await uploadPromise;
      clearInterval(progressInterval);
      
      if (error) {
        logError('Upload failed', error, correlationId);
        throw error;
      }

      setUploadProgress(100);
      
      // Ottieni URL pubblico
      const { data: { publicUrl } } = supabase.storage
        .from('event-images')
        .getPublicUrl(data.path);

      logInfo('Upload completed successfully', { 
        path: data.path, 
        publicUrl 
      }, correlationId);

      return publicUrl;
    } catch (error) {
      clearInterval(progressInterval);
      throw error;
    }
  };

  // Handler principale upload
  const handleFileSelect = useCallback(async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (isUploading) return; // Previeni upload multipli

    const file = files[0];
    const correlationId = generateCorrelationId();
    
    setError(null);
    setUploadProgress(0);
    setIsUploading(true);

    try {
      // 1. Validazione file
      const validation = validateFile(file, correlationId);
      if (!validation.isValid) {
        setError(validation.error!);
        return;
      }

      // 2. Validazione dimensioni
      const validDimensions = await validateImageDimensions(file, correlationId);
      if (!validDimensions) {
        setError({
          code: 'DIMENSIONS_TOO_LARGE',
          message: `Immagine troppo grande. Le dimensioni massime sono ${MAX_DIMENSION}px per lato.`,
          correlationId
        });
        return;
      }

      // 3. Auto-correzione e ottimizzazione
      setUploadProgress(20);
      const optimizedFile = await processAndOptimizeImage(file, correlationId);
      
      // 4. Anteprima dell'immagine ottimizzata  
      const previewUrl = URL.createObjectURL(optimizedFile);
      setPreviewUrl(previewUrl);
      setUploadProgress(40);

      // 5. Moderazione dell'immagine ottimizzata
      const isAppropriate = await moderateImage(optimizedFile, correlationId);
      if (!isAppropriate) {
        setError({
          code: 'INAPPROPRIATE_CONTENT',
          message: 'L\'immagine non rispetta le linee guida. Carica un\'altra immagine.',
          correlationId
        });
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
        return;
      }

      setUploadProgress(70);

      // 6. Upload dell'immagine ottimizzata
      const imageUrl = await uploadFile(optimizedFile, correlationId);
      
      // 7. Successo
      onImageUploaded(imageUrl);
      toast({
        title: "Immagine ottimizzata e caricata",
        description: "L'immagine è stata automaticamente corretta e caricata con successo."
      });

      logInfo('Upload process completed successfully', { imageUrl }, correlationId);

    } catch (error: any) {
      logError('Upload process failed', error, correlationId);
      
      // Gestione errori specifici
      let errorMessage = 'Upload non riuscito. Controlla la connessione o riprova tra poco.';
      let errorCode = 'UNKNOWN_ERROR';

      if (error?.message?.includes('exceeded')) {
        errorMessage = 'Spazio di archiviazione esaurito. Contatta il supporto.';
        errorCode = 'STORAGE_EXCEEDED';
      } else if (error?.message?.includes('network')) {
        errorMessage = 'Errore di connessione. Verifica la tua connessione internet.';
        errorCode = 'NETWORK_ERROR';
      } else if (error?.message?.includes('permission')) {
        errorMessage = 'Permessi insufficienti. Accedi nuovamente.';
        errorCode = 'PERMISSION_ERROR';
      }

      setError({
        code: errorCode,
        message: errorMessage,
        correlationId
      });

    } finally {
      setIsUploading(false);
      setUploadProgress(0);
      if (previewUrl && !error) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
    }
  }, [isUploading, eventId, onImageUploaded, toast]);

  // Retry upload
  const handleRetry = useCallback(() => {
    setError(null);
    if (fileInputRef.current?.files) {
      handleFileSelect(fileInputRef.current.files);
    }
  }, [handleFileSelect]);

  // Rimozione immagine
  const handleRemoveImage = useCallback(async () => {
    if (!currentImageUrl) return;
    
    try {
      // Estrai path dall'URL
      const url = new URL(currentImageUrl);
      const pathMatch = url.pathname.match(/\/storage\/v1\/object\/public\/event-images\/(.+)$/);
      
      if (pathMatch) {
        const filePath = pathMatch[1];
        await supabase.storage.from('event-images').remove([filePath]);
      }
      
      onImageRemoved();
      toast({
        title: "Immagine rimossa",
        description: "L'immagine dell'evento è stata rimossa."
      });
    } catch (error) {
      console.error('Error removing image:', error);
      toast({
        title: "Errore",
        description: "Impossibile rimuovere l'immagine. Riprova.",
        variant: "destructive"
      });
    }
  }, [currentImageUrl, onImageRemoved, toast]);

  return (
    <div className="space-y-4">
      {/* Area Upload */}
      <div className="relative">
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_MIME_TYPES.join(',')}
          onChange={(e) => handleFileSelect(e.target.files)}
          className="hidden"
          disabled={disabled || isUploading}
        />
        
        {currentImageUrl && !previewUrl ? (
          <div className="relative group">
            <img
              src={currentImageUrl}
              alt="Copertina evento"
              className="w-full h-48 object-cover rounded-lg border border-border"
            />
            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity rounded-lg flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isUploading}
              >
                <Upload className="h-4 w-4 mr-2" />
                Cambia
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleRemoveImage}
                disabled={disabled || isUploading}
              >
                <X className="h-4 w-4 mr-2" />
                Rimuovi
              </Button>
            </div>
          </div>
        ) : previewUrl ? (
          <div className="relative">
            <img
              src={previewUrl}
              alt="Anteprima"
              className="w-full h-48 object-cover rounded-lg border border-border"
            />
            {needsFormatCorrection && (
              <div className="absolute inset-0 bg-black/30 rounded-lg flex items-center justify-center">
                <div className="text-white text-center">
                  <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2" />
                  <div className="text-sm font-medium">Correzione formato in corso...</div>
                  <div className="text-xs opacity-80">Conversione in formato supportato</div>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || isUploading}
            className="w-full h-48 border-2 border-dashed border-border rounded-lg flex flex-col items-center justify-center gap-2 hover:bg-muted/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload className="h-8 w-8 text-muted-foreground" />
            <div className="text-center">
              <div className="font-medium">Carica immagine evento</div>
              <div className="text-sm text-muted-foreground">
                JPG, PNG o WEBP (max 5MB) - Auto-correzione attiva
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                ✨ Ridimensionamento e ottimizzazione automatici
              </div>
            </div>
          </button>
        )}
      </div>

      {/* Progress Bar */}
      {isUploading && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Caricamento in corso...</span>
            <span>{uploadProgress}%</span>
          </div>
          <Progress value={uploadProgress} className="h-2" />
        </div>
      )}

      {/* Errori */}
      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <div>
              <div className="font-medium">{error.message}</div>
              <div className="text-xs opacity-70 mt-1">ID: {error.correlationId}</div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetry}
              disabled={isUploading}
              className="ml-2 shrink-0"
            >
              <RefreshCw className="h-3 w-3 mr-1" />
              Riprova
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Linee guida */}
      <div className="text-xs text-muted-foreground space-y-1">
        <div className="flex items-center gap-2">
          <Check className="h-3 w-3 text-green-600" />
          Formati supportati: JPG, PNG, WEBP
        </div>
        <div className="flex items-center gap-2">
          <Check className="h-3 w-3 text-green-600" />
          Dimensione massima: 5 MB
        </div>
        <div className="flex items-center gap-2">
          <Check className="h-3 w-3 text-green-600" />
          Auto-ottimizzazione a 1200x800px per prestazioni migliori
        </div>
        <div className="flex items-center gap-2">
          <Check className="h-3 w-3 text-blue-600" />
          Correzione automatica di contrasto e luminosità
        </div>
      </div>
    </div>
  );
};

export default EventImageUpload;