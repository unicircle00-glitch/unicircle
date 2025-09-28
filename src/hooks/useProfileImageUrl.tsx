import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface UseProfileImageUrlProps {
  userId?: string;
  currentImageUrl?: string | null;
  fallbackUrl?: string;
}

/**
 * Hook to handle profile image URLs with cache-buster, fallback, and removal functionality
 */
export const useProfileImageUrl = ({ 
  userId, 
  currentImageUrl, 
  fallbackUrl 
}: UseProfileImageUrlProps = {}) => {
  const { user } = useAuth();
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [hasError, setHasError] = useState(false);

  const effectiveUserId = userId || user?.id;

  // Generate cache-busted URL
  const generateCacheBustedUrl = useCallback((url: string | null) => {
    if (!url) return null;
    
    // If URL already has cache-buster, return as is
    if (url.includes('?v=') || url.includes('&v=')) {
      return url;
    }
    
    // Add cache-buster for profile_pictures bucket URLs
    if (url.includes('/profile_pictures/')) {
      const separator = url.includes('?') ? '&' : '?';
      return `${url}${separator}v=${Date.now()}`;
    }
    
    return url;
  }, []);

  // Handle image error (fallback)
  const handleImageError = useCallback(() => {
    console.log('🖼️ Image load error, using fallback');
    setHasError(true);
    setImageUrl(fallbackUrl || null);
  }, [fallbackUrl]);

  // Remove profile picture
  const removeProfileImage = useCallback(async () => {
    if (!effectiveUserId || !user?.id || effectiveUserId !== user.id) {
      toast.error('❌ Non autorizzato a rimuovere questa immagine');
      return false;
    }

    setIsRemoving(true);
    
    try {
      console.log('🗑️ Removing profile image for user:', effectiveUserId);
      
      // Remove file from storage
      const fileName = `${effectiveUserId}.jpg`;
      const { error: storageError } = await supabase.storage
        .from('profile_pictures')
        .remove([fileName]);

      if (storageError) {
        console.error('❌ Storage removal error:', storageError);
        // Don't fail if file doesn't exist
      }

      // Update profile to remove image URL
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ 
          profile_image: null,
          avatar_url: null,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', effectiveUserId);

      if (profileError) {
        console.error('❌ Profile update error:', profileError);
        toast.error('❌ Errore durante la rimozione dell\'immagine');
        return false;
      }

      console.log('✅ Profile image removed successfully');
      setImageUrl(null);
      setHasError(false);
      toast.success('✅ Foto profilo rimossa');
      
      return true;
      
    } catch (error) {
      console.error('❌ Remove image error:', error);
      toast.error('❌ Errore durante la rimozione dell\'immagine');
      return false;
    } finally {
      setIsRemoving(false);
    }
  }, [effectiveUserId, user?.id]);

  // Update image URL when currentImageUrl changes
  useEffect(() => {
    if (currentImageUrl) {
      const cacheBustedUrl = generateCacheBustedUrl(currentImageUrl);
      setImageUrl(cacheBustedUrl);
      setHasError(false);
    } else {
      setImageUrl(fallbackUrl || null);
      setHasError(false);
    }
  }, [currentImageUrl, fallbackUrl, generateCacheBustedUrl]);

  // Return the effective URL to use
  const getEffectiveImageUrl = () => {
    if (hasError || !imageUrl) {
      return fallbackUrl || null;
    }
    return imageUrl;
  };

  return {
    imageUrl: getEffectiveImageUrl(),
    isRemoving,
    hasError,
    handleImageError,
    removeProfileImage,
    canRemove: effectiveUserId === user?.id
  };
};