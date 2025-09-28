import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { X, Settings } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  accepted_at: string | null;
}

const CookieBanner = () => {
  const { user } = useAuth();
  const [showBanner, setShowBanner] = useState(false);
  const [showCustomize, setShowCustomize] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true,
    analytics: false,
    marketing: false,
    accepted_at: null
  });
  const [loading, setLoading] = useState(false);

  // Generate session ID for guests
  const getSessionId = () => {
    let sessionId = sessionStorage.getItem('cookie_session_id');
    if (!sessionId) {
      sessionId = `guest_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('cookie_session_id', sessionId);
    }
    return sessionId;
  };

  // Load existing preferences
  useEffect(() => {
    const loadPreferences = async () => {
      if (user) {
        // Load from user profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('cookie_preferences')
          .eq('user_id', user.id)
          .single();
        
        if (profile?.cookie_preferences) {
          const prefs = profile.cookie_preferences as unknown as CookiePreferences;
          setPreferences(prefs);
          setShowBanner(!prefs.accepted_at);
        } else {
          setShowBanner(true);
        }
      } else {
        // Load from guest preferences or localStorage
        const localPrefs = localStorage.getItem('cookie_preferences');
        if (localPrefs) {
          const prefs = JSON.parse(localPrefs);
          setPreferences(prefs);
          setShowBanner(!prefs.accepted_at);
        } else {
          setShowBanner(true);
        }
      }
    };

    loadPreferences();
  }, [user]);

  // Save preferences
  const savePreferences = async (newPreferences: Partial<CookiePreferences>) => {
    setLoading(true);
    const updatedPrefs = { 
      ...preferences, 
      ...newPreferences, 
      accepted_at: new Date().toISOString() 
    };

    try {
      if (user) {
        // Save to user profile via RPC
        await supabase.rpc('update_cookie_preferences', {
          preferences_param: updatedPrefs
        });
      } else {
        // Save to localStorage and guest table
        localStorage.setItem('cookie_preferences', JSON.stringify(updatedPrefs));
        
        const sessionId = getSessionId();
        await supabase.from('guest_cookie_preferences').upsert({
          session_id: sessionId,
          preferences: updatedPrefs,
          updated_at: new Date().toISOString()
        });
      }

      setPreferences(updatedPrefs);
      setShowBanner(false);
      setShowCustomize(false);

      // Apply preferences to external scripts
      applyPreferences(updatedPrefs);
    } catch (error) {
      console.error('Error saving cookie preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  // Apply preferences to external scripts
  const applyPreferences = (prefs: CookiePreferences) => {
    // Remove existing tracking scripts if disabled
    if (!prefs.analytics) {
      // Remove Google Analytics or other analytics scripts
      document.querySelectorAll('[data-analytics]').forEach(el => el.remove());
    }
    
    if (!prefs.marketing) {
      // Remove marketing/advertising scripts
      document.querySelectorAll('[data-marketing]').forEach(el => el.remove());
    }

    // Add scripts if enabled
    if (prefs.analytics) {
      // Add analytics scripts dynamically
      // Example: Google Analytics
    }
    
    if (prefs.marketing) {
      // Add marketing scripts dynamically
      // Example: Facebook Pixel, Google Ads
    }
  };

  const handleAcceptAll = () => {
    savePreferences({
      essential: true,
      analytics: true,
      marketing: true
    });
  };

  const handleRejectNonEssential = () => {
    savePreferences({
      essential: true,
      analytics: false,
      marketing: false
    });
  };

  const handleCustomSave = () => {
    savePreferences(preferences);
  };

  if (!showBanner) return null;

  return (
    <>
      <Card className="fixed bottom-4 left-4 right-4 z-50 max-w-md mx-auto bg-card border shadow-lg">
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-3">
            <h3 className="font-semibold text-sm">Cookie e Privacy</h3>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setShowBanner(false)}
              className="h-auto p-1"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          
          <p className="text-xs text-muted-foreground mb-4">
            Utilizziamo cookie essenziali per il funzionamento del sito e cookie opzionali per migliorare la tua esperienza.
            I cookie essenziali sono sempre attivi per garantire le funzioni di base del sito.
          </p>

          <div className="flex flex-col gap-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <Button 
                onClick={handleAcceptAll}
                disabled={loading}
                className="flex-1 text-xs"
                size="sm"
              >
                Accetta tutti
              </Button>
              <Button 
                variant="outline"
                onClick={handleRejectNonEssential}
                disabled={loading}
                className="flex-1 text-xs"
                size="sm"
              >
                Solo essenziali
              </Button>
            </div>
            <Button 
              variant="secondary"
              onClick={() => setShowCustomize(true)}
              disabled={loading}
              className="w-full text-xs"
              size="sm"
            >
              <Settings className="h-3 w-3 mr-1" />
              Personalizza
            </Button>
          </div>
        </CardContent>
      </Card>

      <Dialog open={showCustomize} onOpenChange={setShowCustomize}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Personalizza Cookie</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="text-sm font-medium">Cookie Essenziali</h4>
                <p className="text-xs text-muted-foreground">
                  Necessari per il funzionamento base del sito (login, sicurezza, preferenze)
                </p>
              </div>
              <Checkbox checked={true} disabled className="ml-2" />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="text-sm font-medium">Cookie Analitici</h4>
                <p className="text-xs text-muted-foreground">
                  Ci aiutano a migliorare il sito analizzando l'uso (Google Analytics)
                </p>
              </div>
              <Checkbox 
                checked={preferences.analytics}
                onCheckedChange={(checked) => 
                  setPreferences(prev => ({ ...prev, analytics: !!checked }))
                }
                className="ml-2"
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <h4 className="text-sm font-medium">Cookie Marketing</h4>
                <p className="text-xs text-muted-foreground">
                  Per mostrare contenuti e pubblicità personalizzati
                </p>
              </div>
              <Checkbox 
                checked={preferences.marketing}
                onCheckedChange={(checked) => 
                  setPreferences(prev => ({ ...prev, marketing: !!checked }))
                }
                className="ml-2"
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setShowCustomize(false)}
                className="flex-1"
              >
                Annulla
              </Button>
              <Button 
                onClick={handleCustomSave}
                disabled={loading}
                className="flex-1"
              >
                Salva Preferenze
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default CookieBanner;