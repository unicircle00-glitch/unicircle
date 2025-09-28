import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

interface ModerationResult {
  isBlocked: boolean;
  reason?: string;
}

export const useModeration = () => {
  const [isChecking, setIsChecking] = useState(false);
  const { user } = useAuth();

  const moderateText = async (
    content: string,
    context: string
  ): Promise<ModerationResult> => {
    if (!content.trim()) {
      return { isBlocked: false };
    }

    setIsChecking(true);
    try {
      const { data, error } = await supabase.functions.invoke('moderate-text', {
        body: {
          content: content.trim(),
          context,
          userId: user?.id
        }
      });

      if (error) {
        console.error('Text moderation error:', error);
        // In case of API error, allow content to pass but log it
        return { isBlocked: false };
      }

      if (data.isBlocked) {
        toast.error(data.reason || 'Il contenuto non rispetta le linee guida della community');
        return { isBlocked: true, reason: data.reason };
      }

      return { isBlocked: false };
    } catch (error) {
      console.error('Text moderation failed:', error);
      // In case of network error, allow content to pass
      return { isBlocked: false };
    } finally {
      setIsChecking(false);
    }
  };

  const moderateImage = async (
    imageUrl: string,
    context: string
  ): Promise<ModerationResult> => {
    if (!imageUrl) {
      return { isBlocked: false };
    }

    setIsChecking(true);
    try {
      const { data, error } = await supabase.functions.invoke('moderate-image', {
        body: {
          imageUrl,
          context,
          userId: user?.id
        }
      });

      if (error) {
        console.error('Image moderation error:', error);
        // In case of API error, allow content to pass but log it
        return { isBlocked: false };
      }

      if (data.isBlocked) {
        toast.error(data.reason || 'L\'immagine non rispetta le linee guida della community');
        return { isBlocked: true, reason: data.reason };
      }

      return { isBlocked: false };
    } catch (error) {
      console.error('Image moderation failed:', error);
      // In case of network error, allow content to pass
      return { isBlocked: false };
    } finally {
      setIsChecking(false);
    }
  };

  const moderateContent = async (
    content: { text?: string; imageUrl?: string },
    context: string
  ): Promise<ModerationResult> => {
    // Check text content first
    if (content.text) {
      const textResult = await moderateText(content.text, context);
      if (textResult.isBlocked) {
        return textResult;
      }
    }

    // Then check image content
    if (content.imageUrl) {
      const imageResult = await moderateImage(content.imageUrl, context);
      if (imageResult.isBlocked) {
        return imageResult;
      }
    }

    return { isBlocked: false };
  };

  return {
    moderateText,
    moderateImage,
    moderateContent,
    isChecking
  };
};