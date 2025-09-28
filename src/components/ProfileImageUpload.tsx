import React, { useState, useRef, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useProfileImageSync } from '@/hooks/useProfileImageSync';
import { useProfileImageUrl } from '@/hooks/useProfileImageUrl';
import { toast } from 'sonner';
import { Upload, X, Check, AlertCircle, Loader2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ProfileImageUploadProps {
  currentImageUrl?: string;
  onUploadComplete: (imageUrl: string) => void;
  onUploadError: (error: string) => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  showProgress?: boolean;
  cropEnabled?: boolean;
  className?: string;
}

type UploadStatus = 'idle' | 'validating' | 'uploading' | 'moderating' | 'success' | 'error';
type ValidationErrorCode = 'FILE_TOO_LARGE' | 'UNSUPPORTED_FORMAT' | 'DIMENSIONS_TOO_SMALL' | 'SAFESEARCH_BLOCKED' | 'STORAGE_DENIED' | 'UPLOAD_FAILED';

interface ValidationError {
  code: ValidationErrorCode;
  message: string;
}

const MAX_FILE_SIZE = 3 * 1024 * 1024; // 3MB per requirements
const MIN_DIMENSIONS = 256;
const OPTIMAL_SIZE = 1024; // 1024px max per requirements
const COMPRESSION_QUALITY = 0.85; // JPEG compression quality
const ALLOWED_FORMATS = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];

const ERROR_MESSAGES: Record<ValidationErrorCode, string> = {
  FILE_TOO_LARGE: 'Immagine oltre 3 MB. Riduci la dimensione e riprova.',
  UNSUPPORTED_FORMAT: 'Formato non supportato. Usa JPG, PNG o WebP.',
  DIMENSIONS_TOO_SMALL: 'Immagine troppo piccola. Carica almeno 256×256 px.',
  SAFESEARCH_BLOCKED: 'L\'immagine non rispetta le linee guida. Carica un\'altra immagine.',
  STORAGE_DENIED: 'Permessi insufficienti per il caricamento.',
  UPLOAD_FAILED: 'Upload non riuscito. Riprova tra poco.'
};

const ProfileImageUpload: React.FC<ProfileImageUploadProps> = ({
  currentImageUrl,
  onUploadComplete,
  onUploadError,
  disabled = false,
  size = 'md',
  showProgress = true,
  cropEnabled = false,
  className
}) => {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Enable real-time profile image sync
  useProfileImageSync();
  
  // Use profile image URL hook for cache-busting and removal
  const { imageUrl, isRemoving, handleImageError, removeProfileImage, canRemove } = useProfileImageUrl({
    currentImageUrl,
    fallbackUrl: undefined
  });
  
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [validationError, setValidationError] = useState<ValidationError | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [originalFileSize, setOriginalFileSize] = useState<number>(0);
  const [optimizedFileSize, setOptimizedFileSize] = useState<number>(0);

  // Size configurations
  const sizeConfig = {
    sm: { avatar: 'w-16 h-16', button: 'h-8 text-xs', input: 'text-xs' },
    md: { avatar: 'w-24 h-24', button: 'h-10 text-sm', input: 'text-sm' },
    lg: { avatar: 'w-32 h-32', button: 'h-12 text-base', input: 'text-base' }
  };

  const validateFile = useCallback((file: File): ValidationError | null => {
    console.log('🔍 Validating file:', {
      name: file.name,
      type: file.type,
      size: file.size,
      sizeKB: Math.round(file.size / 1024)
    });

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return { code: 'FILE_TOO_LARGE', message: ERROR_MESSAGES.FILE_TOO_LARGE };
    }

    // Check MIME type
    if (!ALLOWED_FORMATS.includes(file.type)) {
      return { code: 'UNSUPPORTED_FORMAT', message: ERROR_MESSAGES.UNSUPPORTED_FORMAT };
    }

    // Check file extension as additional security
    const fileExtension = '.' + file.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(fileExtension || '')) {
      return { code: 'UNSUPPORTED_FORMAT', message: ERROR_MESSAGES.UNSUPPORTED_FORMAT };
    }

    return null;
  }, []);

  // Image optimization function
  const optimizeImage = useCallback((file: File): Promise<{ blob: Blob; canvas: HTMLCanvasElement }> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Canvas context not available'));
        return;
      }

      img.onload = () => {
        // Calculate optimal dimensions maintaining aspect ratio
        const { width, height } = img;
        let targetWidth = width;
        let targetHeight = height;
        
        // Only resize if image is larger than optimal size
        if (width > OPTIMAL_SIZE || height > OPTIMAL_SIZE) {
          const aspectRatio = width / height;
          
          if (width > height) {
            targetWidth = OPTIMAL_SIZE;
            targetHeight = OPTIMAL_SIZE / aspectRatio;
          } else {
            targetHeight = OPTIMAL_SIZE;
            targetWidth = OPTIMAL_SIZE * aspectRatio;
          }
        }

        // Set canvas dimensions
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        // Enable image smoothing for better quality
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';

        // Draw optimized image
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      // Always convert to JPEG for consistency
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve({ blob, canvas });
          } else {
            reject(new Error('Failed to optimize image'));
          }
        },
        'image/jpeg',
        COMPRESSION_QUALITY
      );

        URL.revokeObjectURL(img.src);
      };

      img.onerror = () => {
        reject(new Error('Failed to load image for optimization'));
        URL.revokeObjectURL(img.src);
      };

      img.src = URL.createObjectURL(file);
    });
  }, []);

  const validateImageDimensions = useCallback((file: File): Promise<ValidationError | null> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        console.log('📏 Image dimensions:', {
          width: img.naturalWidth,
          height: img.naturalHeight,
          minRequired: MIN_DIMENSIONS
        });

        if (img.naturalWidth < MIN_DIMENSIONS || img.naturalHeight < MIN_DIMENSIONS) {
          resolve({ code: 'DIMENSIONS_TOO_SMALL', message: ERROR_MESSAGES.DIMENSIONS_TOO_SMALL });
        } else {
          resolve(null);
        }
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => {
        resolve({ code: 'UNSUPPORTED_FORMAT', message: ERROR_MESSAGES.UNSUPPORTED_FORMAT });
        URL.revokeObjectURL(img.src);
      };
      img.src = URL.createObjectURL(file);
    });
  }, []);

  const moderateImage = useCallback(async (imageUrl: string): Promise<boolean> => {
    try {
      console.log('🛡️ Starting image moderation for:', imageUrl);
      
      const { data, error } = await supabase.functions.invoke('moderate-image', {
        body: {
          imageUrl: imageUrl,
          context: 'profile_image',
          userId: user?.id
        }
      });

      if (error) {
        console.error('❌ Moderation error:', error);
        // If moderation service fails, allow upload (fail-open approach)
        console.log('⚠️ Moderation service unavailable, allowing upload');
        return true;
      }

      const isBlocked = data?.isBlocked || false;
      console.log('🛡️ Moderation result:', { isBlocked, reason: data?.reason });
      
      return !isBlocked;
    } catch (error) {
      console.error('❌ Moderation failed:', error);
      // If moderation service fails, allow upload (fail-open approach) 
      console.log('⚠️ Moderation service error, allowing upload');
      return true;
    }
  }, [user?.id]);

  const uploadFile = useCallback(async (file: File): Promise<string> => {
    console.log('🚀 Starting uploadFile function', { userId: user?.id, fileName: file.name });
    
    if (!user?.id) {
      // Durante la registrazione, restituiamo un URL blob temporaneo
      console.log('⏳ User not yet authenticated, storing image for later upload');
      
      // Store the file for later processing
      if (typeof window !== 'undefined') {
        (window as any).pendingProfileImageFile = file;
      }
      
      return URL.createObjectURL(file);
    }

    // Use standardized filename: {user_id}.jpg per requirements
    const fileName = `${user.id}.jpg`;
    const cacheBuster = Date.now();

    console.log('📤 Attempting upload to:', { bucket: 'profile_pictures', path: fileName, fileSize: file.size });

    try {
      // Remove existing file first (upsert won't work for same filename)
      await supabase.storage
        .from('profile_pictures')
        .remove([fileName]);

      // Upload with progress tracking - always as JPG
      const { error: uploadError, data } = await supabase.storage
        .from('profile_pictures')
        .upload(fileName, file, {
          cacheControl: 'max-age=3600',
          upsert: true,
          contentType: 'image/jpeg'
        });

      if (uploadError) {
        console.error('❌ Supabase upload error:', uploadError);
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      console.log('✅ Upload successful, data:', data);

      // Get public URL with cache-buster for immediate updates
      const { data: { publicUrl } } = supabase.storage
        .from('profile_pictures')
        .getPublicUrl(fileName);

      const urlWithCacheBuster = `${publicUrl}?v=${cacheBuster}`;
      console.log('🌐 Generated public URL with cache-buster:', urlWithCacheBuster);

      // Update profile with new image URL including cache-buster
      const { error: profileUpdateError } = await supabase
        .from('profiles')
        .update({ 
          profile_image: urlWithCacheBuster,
          avatar_url: urlWithCacheBuster,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', user.id);

      if (profileUpdateError) {
        console.error('❌ Profile update error:', profileUpdateError);
        // Don't fail the upload if profile update fails
      } else {
        console.log('✅ Profile updated with new image URL and cache-buster');
      }

      return urlWithCacheBuster;
      
    } catch (error) {
      console.error('💥 Upload function error:', error);
      throw error;
    }
  }, [user?.id]);

  const handleFileSelect = useCallback(async (file: File) => {
    if (!file || disabled) return;

    console.log('📂 File selected:', file.name, 'Size:', Math.round(file.size / 1024) + 'KB');
    setOriginalFileSize(file.size);
    
    setStatus('validating');
    setValidationError(null);
    setProgress(5);

    try {
      // Client-side validations
      const basicValidation = validateFile(file);
      if (basicValidation) {
        setValidationError(basicValidation);
        setStatus('error');
        onUploadError(basicValidation.message);
        return;
      }

      setProgress(15);

      // Dimension validation
      const dimensionValidation = await validateImageDimensions(file);
      if (dimensionValidation) {
        setValidationError(dimensionValidation);
        setStatus('error');
        onUploadError(dimensionValidation.message);
        return;
      }

      setProgress(25);

      // Image optimization
      console.log('🔧 Optimizing image...');
      const { blob: optimizedBlob, canvas } = await optimizeImage(file);
      setOptimizedFileSize(optimizedBlob.size);
      
      const sizeReduction = Math.round((1 - optimizedBlob.size / file.size) * 100);
      console.log('✨ Image optimized:', {
        originalSize: Math.round(file.size / 1024) + 'KB',
        optimizedSize: Math.round(optimizedBlob.size / 1024) + 'KB',
        reduction: sizeReduction + '%'
      });

      // Create optimized file object
      const optimizedFile = new File([optimizedBlob], file.name, {
        type: optimizedBlob.type,
        lastModified: Date.now()
      });

      // Show optimized preview with lazy loading
      const preview = canvas.toDataURL('image/jpeg', 0.9);
      setPreviewUrl(preview);
      setProgress(40);

      // Upload optimized file
      setStatus('uploading');
      setProgress(55);

      const imageUrl = await uploadFile(optimizedFile);
      setProgress(80);

      // Moderation (only for authenticated users)
      if (user?.id) {
        setStatus('moderating');
        setProgress(90);

        const isSafe = await moderateImage(imageUrl);
        if (!isSafe) {
          // Delete uploaded file if blocked - correct path for profile_pictures bucket
          const fileName = `${user.id}.jpg`;
          await supabase.storage.from('profile_pictures').remove([fileName]);
          
          const moderationError: ValidationError = {
            code: 'SAFESEARCH_BLOCKED',
            message: ERROR_MESSAGES.SAFESEARCH_BLOCKED
          };
          setValidationError(moderationError);
          setStatus('error');
          onUploadError(moderationError.message);
          toast.error('❌ ' + moderationError.message);
          return;
        }
      } else {
        // Skip moderation during registration, will be done after upload
        setProgress(90);
      }

      setProgress(100);
      setStatus('success');
      onUploadComplete(imageUrl);
      
      // Show optimization success message
      const finalSizeReduction = Math.round((1 - optimizedFileSize / originalFileSize) * 100);
      if (finalSizeReduction > 0) {
        toast.success(`✅ Foto aggiornata! Riduzione: ${finalSizeReduction}%`);
      } else {
        toast.success('✅ Foto aggiornata!');
      }

    } catch (error: any) {
      console.error('❌ Upload process failed:', error);
      console.error('❌ Error details:', {
        name: error.name,
        message: error.message,
        stack: error.stack,
        cause: error.cause
      });
      
      const uploadError: ValidationError = {
        code: 'UPLOAD_FAILED',
        message: error.message?.includes('Storage') || error.message?.includes('policy') 
          ? ERROR_MESSAGES.STORAGE_DENIED 
          : ERROR_MESSAGES.UPLOAD_FAILED
      };
      
      setValidationError(uploadError);
      setStatus('error');
      onUploadError(uploadError.message);
    } finally {
      // Enhanced cleanup with better memory management
      setTimeout(() => {
        if (previewUrl && previewUrl.startsWith('blob:')) {
          URL.revokeObjectURL(previewUrl);
        }
        setProgress(0);
        setOriginalFileSize(0);
        setOptimizedFileSize(0);
        if (status !== 'error') {
          setStatus('idle');
        }
      }, 2000);
    }
  }, [disabled, validateFile, validateImageDimensions, optimizeImage, uploadFile, moderateImage, onUploadComplete, onUploadError, previewUrl, user?.id, status, originalFileSize, optimizedFileSize]);

  const handleFileInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
    // Reset input
    e.target.value = '';
  }, [handleFileSelect]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFileSelect(file);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const triggerFileSelect = useCallback(() => {
    if (!disabled && status === 'idle') {
      fileInputRef.current?.click();
    }
  }, [disabled, status]);

  const clearError = useCallback(() => {
    setValidationError(null);
    setStatus('idle');
  }, []);

  const displayImageUrl = previewUrl || imageUrl;
  const isLoading = ['validating', 'uploading', 'moderating'].includes(status);

  return (
    <div className={cn('space-y-4', className)}>
      {/* Avatar Display - Optimized */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <Avatar className={cn(sizeConfig[size].avatar, 'ring-2 ring-border overflow-hidden')}>
            <AvatarImage 
              src={displayImageUrl} 
              alt="Profile"
              loading="lazy"
              className="object-cover transition-opacity duration-300"
              onError={handleImageError}
              style={{ 
                imageRendering: displayImageUrl?.includes('data:') ? 'crisp-edges' : 'auto'
              }}
            />
            <AvatarFallback className="bg-muted">
              <Upload className="w-6 h-6 text-muted-foreground" />
            </AvatarFallback>
          </Avatar>
          
          {/* Status Overlay */}
          {isLoading && (
            <div className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center">
              <Loader2 className="w-4 h-4 text-white animate-spin" />
            </div>
          )}
          
          {status === 'success' && (
            <div className="absolute -bottom-1 -right-1 bg-green-500 text-white rounded-full p-1">
              <Check className="w-3 h-3" />
            </div>
          )}
          
          {status === 'error' && (
            <div className="absolute -bottom-1 -right-1 bg-red-500 text-white rounded-full p-1">
              <AlertCircle className="w-3 h-3" />
            </div>
          )}
        </div>

        <div className="flex-1 space-y-2">
          <Label className={sizeConfig[size].input}>
            Logo Profilo
          </Label>
          
          {/* Drag and Drop Area */}
          <div
            className={cn(
              'border-2 border-dashed rounded-lg p-4 transition-colors cursor-pointer',
              isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50',
              disabled && 'opacity-50 cursor-not-allowed'
            )}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={triggerFileSelect}
          >
            <div className="text-center">
              <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                {isDragging ? 'Rilascia per caricare' : 'Clicca o trascina per caricare'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                JPG, PNG, WebP fino a 3MB • Conversione automatica a JPG
              </p>
            </div>
          </div>

          {/* Hidden File Input */}
          <Input
            ref={fileInputRef}
            type="file"
            accept={ALLOWED_FORMATS.join(',')}
            onChange={handleFileInputChange}
            disabled={disabled}
            className="hidden"
          />

          {/* Enhanced Progress Bar */}
          {showProgress && isLoading && (
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  {status === 'validating' && '🔍 Validazione...'}
                  {status === 'uploading' && '📤 Caricamento...'}
                  {status === 'moderating' && '🛡️ Verifica contenuto...'}
                </span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2 transition-all duration-300" />
              
              {/* Optimization Info */}
              {originalFileSize > 0 && optimizedFileSize > 0 && (
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Originale: {Math.round(originalFileSize / 1024)}KB</span>
                  <span>Ottimizzata: {Math.round(optimizedFileSize / 1024)}KB</span>
                  <span className="text-green-600">
                    -{Math.round((1 - optimizedFileSize / originalFileSize) * 100)}%
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Error Display */}
          {validationError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between">
                {validationError.message}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearError}
                  className="h-6 w-6 p-0 ml-2"
                >
                  <X className="h-3 w-3" />
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </div>
      </div>

      {/* Upload Button (Alternative) */}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className={cn('flex-1', sizeConfig[size].button)}
          onClick={triggerFileSelect}
          disabled={disabled || isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {status === 'validating' && 'Validazione...'}
              {status === 'uploading' && 'Caricamento...'}
              {status === 'moderating' && 'Verifica...'}
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              {currentImageUrl ? 'Cambia Immagine' : 'Carica Immagine'}
            </>
          )}
        </Button>
        
        {/* Remove Image Button */}
        {canRemove && (currentImageUrl || imageUrl) && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className={sizeConfig[size].button}
            onClick={removeProfileImage}
            disabled={disabled || isLoading || isRemoving}
            title="Rimuovi foto profilo"
          >
            {isRemoving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4" />
            )}
          </Button>
        )}
      </div>
    </div>
  );
};

export default ProfileImageUpload;