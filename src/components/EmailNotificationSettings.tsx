import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Bell, MessageSquare, Megaphone, Calendar, Mail, ShieldCheck } from "lucide-react";

interface EmailPreferences {
  email_notifications_enabled: boolean;
  email_event_notifications: boolean;
  email_chat_notifications: boolean;
  email_official_announcements: boolean;
  email_marketing: boolean;
}

export const EmailNotificationSettings = () => {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<EmailPreferences>({
    email_notifications_enabled: true,
    email_event_notifications: true,
    email_chat_notifications: false,
    email_official_announcements: true,
    email_marketing: false,
  });
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (user) {
      fetchEmailPreferences();
    }
  }, [user]);

  const fetchEmailPreferences = async () => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('email_notifications_enabled, email_event_notifications, email_chat_notifications, email_official_announcements, email_marketing')
        .eq('user_id', user?.id)
        .single();

      if (error) {
        console.error('Error fetching email preferences:', error);
        return;
      }

      if (data) {
        setPreferences({
          email_notifications_enabled: data.email_notifications_enabled ?? true,
          email_event_notifications: data.email_event_notifications ?? true,
          email_chat_notifications: data.email_chat_notifications ?? false,
          email_official_announcements: data.email_official_announcements ?? true,
          email_marketing: data.email_marketing ?? false,
        });
      }
    } catch (error) {
      console.error('Error fetching email preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateEmailPreference = async (key: keyof EmailPreferences, value: boolean) => {
    if (!user) return;

    setUpdating(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ [key]: value })
        .eq('user_id', user.id);

      if (error) {
        throw error;
      }

      setPreferences(prev => ({ ...prev, [key]: value }));
      
      toast({
        title: "Preferenze aggiornate",
        description: "Le tue preferenze email sono state salvate con successo.",
      });
    } catch (error) {
      console.error('Error updating email preference:', error);
      toast({
        title: "Errore",
        description: "Si è verificato un errore durante l'aggiornamento delle preferenze.",
        variant: "destructive",
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <Mail className="h-5 w-5" />
            <CardTitle>Notifiche Email</CardTitle>
          </div>
          <CardDescription>
            Gestisci le tue preferenze per le notifiche via email
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-48" />
              </div>
              <Skeleton className="h-6 w-11" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Mail className="h-5 w-5 text-primary" />
          <CardTitle>Notifiche Email</CardTitle>
        </div>
        <CardDescription>
          Scegli quando ricevere notifiche via email. Le notifiche in-app sono sempre attive.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Master toggle */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Bell className="h-4 w-4 text-muted-foreground" />
              <Label htmlFor="master-toggle" className="text-base font-medium">
                Notifiche Email Generali
              </Label>
            </div>
            <p className="text-sm text-muted-foreground">
              Abilita o disabilita tutte le notifiche email
            </p>
          </div>
          <Switch
            id="master-toggle"
            checked={preferences.email_notifications_enabled}
            onCheckedChange={(checked) => updateEmailPreference('email_notifications_enabled', checked)}
            disabled={updating}
          />
        </div>

        <Separator />

        {/* Individual preferences - only show if master is enabled */}
        {preferences.email_notifications_enabled && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Calendar className="h-4 w-4 text-blue-500" />
                  <Label htmlFor="event-notifications" className="text-base font-medium">
                    Eventi e Partecipazioni
                  </Label>
                </div>
                <p className="text-sm text-muted-foreground">
                  Approvazioni eventi, richieste di partecipazione, conferme
                </p>
              </div>
              <Switch
                id="event-notifications"
                checked={preferences.email_event_notifications}
                onCheckedChange={(checked) => updateEmailPreference('email_event_notifications', checked)}
                disabled={updating}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <MessageSquare className="h-4 w-4 text-green-500" />
                  <Label htmlFor="chat-notifications" className="text-base font-medium">
                    Messaggi e Chat
                  </Label>
                </div>
                <p className="text-sm text-muted-foreground">
                  Nuovi messaggi, aggiunte a gruppi chat, promemoria chat
                </p>
              </div>
              <Switch
                id="chat-notifications"
                checked={preferences.email_chat_notifications}
                onCheckedChange={(checked) => updateEmailPreference('email_chat_notifications', checked)}
                disabled={updating}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <Megaphone className="h-4 w-4 text-purple-500" />
                  <Label htmlFor="official-announcements" className="text-base font-medium">
                    Comunicazioni Ufficiali
                  </Label>
                </div>
                <p className="text-sm text-muted-foreground">
                  Annunci da profili ufficiali e aggiornamenti di sistema
                </p>
              </div>
              <Switch
                id="official-announcements"
                checked={preferences.email_official_announcements}
                onCheckedChange={(checked) => updateEmailPreference('email_official_announcements', checked)}
                disabled={updating}
              />
            </div>

            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="h-4 w-4 text-orange-500" />
                  <Label htmlFor="marketing" className="text-base font-medium">
                    Marketing e Promozioni
                  </Label>
                </div>
                <p className="text-sm text-muted-foreground">
                  Newsletter, promozioni, suggerimenti su nuove funzionalità
                </p>
              </div>
              <Switch
                id="marketing"
                checked={preferences.email_marketing}
                onCheckedChange={(checked) => updateEmailPreference('email_marketing', checked)}
                disabled={updating}
              />
            </div>
          </div>
        )}

        <Separator />

        <div className="bg-muted/50 p-4 rounded-lg">
          <h4 className="text-sm font-medium mb-2">📧 Stato del sistema email</h4>
          <p className="text-xs text-muted-foreground mb-2">
            • Mittente verificato: <strong>noreply@unicircle.it</strong>
          </p>
          <p className="text-xs text-muted-foreground mb-2">
            • Sistema di retry automatico attivo (3 tentativi)
          </p>
          <p className="text-xs text-muted-foreground">
            • Tracking delle aperture e click abilitato
          </p>
        </div>

        {!preferences.email_notifications_enabled && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 rounded-lg border border-yellow-200 dark:border-yellow-800">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              ⚠️ Le notifiche email sono disabilitate. Riceverai solo le notifiche in-app.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};