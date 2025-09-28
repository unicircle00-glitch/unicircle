import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { useToast } from '@/hooks/use-toast';

export type PublishStatus = 
  | 'DRAFT' 
  | 'PENDING_APPROVAL' 
  | 'APPROVED' 
  | 'REJECTED' 
  | 'PUBLIC' 
  | 'CANCELLED' 
  | 'ARCHIVED';

export type VenueMode = 'activity' | 'manual' | 'online';

export interface EventData {
  id?: string;
  title: string;
  description: string;
  event_type: 'gruppo_studio' | 'aperitivo' | 'party' | 'tour_visita' | 'passeggiata' | 'sport_allenamento' | 'workshop_laboratorio' | 'conferenza_talk' | 'proiezione_film' | 'gioco_tavolo' | 'musica_concerto' | 'networking' | 'volontariato' | 'altro';
  price_type: 'free' | 'paid';
  price_amount?: number;
  start_at: string;
  end_at?: string;
  min_participants?: number;
  max_participants?: number;
  venue_mode: VenueMode;
  
  // Venue-specific fields
  activity_id?: string;
  activity_name?: string;
  activity_address?: string;
  activity_lat?: number;
  activity_lng?: number;
  address?: string;
  lat?: number;
  lng?: number;
  meeting_link?: string;
  
  // Location metadata
  location_name: string;
  location_city: string;
  location_coordinates?: any;
  
  // Status fields
  publish_status?: PublishStatus;
  cover_image_url?: string;
  
  // Chat settings
  enable_group_chat?: boolean;
}

export const useEventStateMachine = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false); // Nuovo flag per prevenire doppi click

  // Validare transizioni di stato
  const validateTransition = (from: PublishStatus | undefined, to: PublishStatus): boolean => {
    if (!from || from === 'DRAFT') {
      return ['PENDING_APPROVAL', 'PUBLIC'].includes(to);
    }
    if (from === 'PENDING_APPROVAL') {
      return ['APPROVED', 'REJECTED'].includes(to);
    }
    if (from === 'APPROVED') {
      return to === 'PUBLIC';
    }
    if (from === 'PUBLIC') {
      return ['CANCELLED', 'ARCHIVED'].includes(to);
    }
    if (from === 'CANCELLED') {
      return to === 'ARCHIVED';
    }
    return false;
  };

  // Determinare lo stato iniziale basato sulla venue
  const determineInitialStatus = (eventData: EventData): PublishStatus => {
    if (eventData.venue_mode === 'activity' && eventData.activity_id) {
      return 'PENDING_APPROVAL';
    }
    return 'PUBLIC';
  };

  // Creare evento con logica di stato
  const createEvent = async (eventData: EventData): Promise<{ success: boolean; eventId?: string; status?: PublishStatus }> => {
    if (!user) {
      toast({
        title: "❌ Errore",
        description: "Devi essere autenticato per creare un evento",
        variant: "destructive",
      });
      return { success: false };
    }

    // Prevenire chiamate multiple durante la creazione
    if (creating) {
      console.log('⚠️ Event creation already in progress, ignoring duplicate call');
      return { success: false };
    }

    setLoading(true);
    setCreating(true);
    
    try {
      const initialStatus = determineInitialStatus(eventData);
      
      // Preparare dati per il database
      const dbEventData = {
        title: eventData.title,
        description: eventData.description,
        event_type: eventData.event_type,
        price_type: eventData.price_type,
        price_amount: eventData.price_amount,
        start_at: eventData.start_at,
        end_at: eventData.end_at,
        min_participants: eventData.min_participants,
        max_participants: eventData.max_participants,
        venue_mode: eventData.venue_mode,
        publish_status: initialStatus,
        user_id: user.id,
        
        // Venue-specific fields
        activity_id: eventData.activity_id,
        activity_name: eventData.activity_name,
        activity_address: eventData.activity_address,
        activity_lat: eventData.activity_lat,
        activity_lng: eventData.activity_lng,
        address: eventData.address,
        lat: eventData.lat,
        lng: eventData.lng,
        meeting_link: eventData.meeting_link,
        
        // Location metadata (backward compatibility)
        location_name: eventData.location_name,
        location_city: eventData.location_city,
        location_address: eventData.address || eventData.activity_address,
        location_coordinates: eventData.location_coordinates,
        
        // Optional fields
        cover_image_url: eventData.cover_image_url,
        enable_group_chat: eventData.enable_group_chat || false,
        
        // Legacy fields (for backward compatibility)
        is_paid: eventData.price_type === 'paid',
        ticket_price: eventData.price_amount,
        start_date: eventData.start_at,
        end_date: eventData.end_at,
      };

      console.log('🔄 Creating event with data:', dbEventData);

      let newEvent;
      const { data: createdEvent, error } = await supabase
        .from('events')
        .insert(dbEventData)
        .select()
        .single();

      if (error) {
        // Se l'errore è relativo al constraint delle conversazioni, proviamo senza group chat
        if (error.message && error.message.includes('conversations_unique_group_per_event')) {
          console.log('⚠️ Group chat constraint error, retrying without group chat...');
          
          const dbEventDataWithoutChat = {
            ...dbEventData,
            enable_group_chat: false
          };
          
          const { data: retryEvent, error: retryError } = await supabase
            .from('events')
            .insert(dbEventDataWithoutChat)
            .select()
            .single();
            
          if (retryError) throw retryError;
          
          console.log('✅ Event created successfully (without group chat):', retryEvent);
          newEvent = retryEvent;
        } else {
          throw error;
        }
      } else {
        console.log('✅ Event created successfully:', createdEvent);
        newEvent = createdEvent;
      }

      // Se l'evento richiede approvazione, inviare richiesta all'attività
      if (initialStatus === 'PENDING_APPROVAL' && eventData.activity_id) {
        try {
          // Tentare di inserire la richiesta - il vincolo unico impedirà duplicati
          const { error: requestError } = await supabase
            .from('event_activity_requests')
            .insert({
              event_id: newEvent.id,
              activity_id: eventData.activity_id,
              requested_by: user.id,
              status: 'pending',
              request_message: `Richiesta di hosting per l'evento "${eventData.title}"`
            });

          if (requestError) {
            // Se errore per duplicato, ignorare silenziosamente
            if (requestError.code === '23505') {
              console.log('⚠️ Hosting request already exists, skipping');
            } else {
              console.error('❌ Error creating hosting request:', requestError);
              throw requestError;
            }
          } else {
            console.log('✅ Hosting request created successfully');
          }

          // Creare notifica per l'attività (solo se la richiesta è nuova o esistente)
          const { data: existingNotification } = await supabase
            .from('notifications')
            .select('id')
            .eq('user_id', eventData.activity_id)
            .eq('type', 'hosting_request')
            .contains('data', { event_id: newEvent.id })
            .maybeSingle();

          if (!existingNotification) {
            const { error: notificationError } = await supabase
              .from('notifications')
              .insert({
                user_id: eventData.activity_id,
                type: 'hosting_request',
                title: 'Nuova richiesta evento',
                message: `Nuova richiesta evento: ${eventData.title}. Approva o rifiuta dalla tua dashboard.`,
                data: {
                  event_id: newEvent.id,
                  request_id: newEvent.id,
                  requester_id: user.id,
                  event_title: eventData.title
                }
              });

            if (notificationError) {
              console.error('Error creating notification:', notificationError);
            }
          }

          toast({
            title: "⏳ Richiesta inviata",
            description: "Richiesta inviata all'attività. Attendi la loro approvazione.",
            variant: "default",
          });

        } catch (error: any) {
          console.error('❌ Error in hosting request flow:', error);
          toast({
            title: "⚠️ Evento creato con avviso",
            description: "L'evento è stato creato ma potrebbe esserci stato un problema con la richiesta di hosting.",
            variant: "default",
          });
        }
      } else {
        // Evento pubblicato direttamente
        toast({
          title: "✅ Evento pubblicato",
          description: "Evento creato e pubblicato con successo.",
          variant: "default",
        });
      }

      return { 
        success: true, 
        eventId: newEvent.id, 
        status: initialStatus 
      };

    } catch (error: any) {
      console.error('❌ Error creating event:', error);
      toast({
        title: "❌ Errore",
        description: "Operazione non riuscita. Riprova tra poco.",
        variant: "destructive",
      });
      return { success: false };
    } finally {
      setLoading(false);
      setCreating(false); // Reset del flag
    }
  };

  // Approvare richiesta di hosting
  const approveEvent = async (eventId: string, activityId: string): Promise<boolean> => {
    if (!user) {
      toast({
        title: "❌ Errore",
        description: "Non autorizzato a approvare questo evento",
        variant: "destructive",
      });
      return false;
    }

    // Verifica che l'utente corrente sia il proprietario dell'attività
    if (user.id !== activityId) {
      toast({
        title: "❌ Errore",  
        description: "Non autorizzato a approvare questo evento",
        variant: "destructive",
      });
      return false;
    }

    setLoading(true);

    try {
      // Transizione diretta: PENDING_APPROVAL → PUBLIC
      const { error: approveError } = await supabase
        .from('events')
        .update({
          publish_status: 'PUBLIC',
          approved_by: user.id,
          approved_at: new Date().toISOString(),
        })
        .eq('id', eventId)
        .eq('publish_status', 'PENDING_APPROVAL');

      if (approveError) throw approveError;

      // Aggiornare richiesta di hosting usando funzione sicura
      const { data: updateResult, error: requestError } = await supabase
        .rpc('update_hosting_request_status', {
          request_event_id: eventId,
          request_activity_id: activityId,
          new_status: 'approved',
          response_msg: null,
          responded_by_user_id: user.id
        });

      if (requestError) {
        console.error('Error updating request:', requestError);
      } else {
        console.log('✅ Request updated successfully:', updateResult);
      }

      // Ottenere dati evento per notifica
      const { data: eventData } = await supabase
        .from('events')
        .select('title, user_id')
        .eq('id', eventId)
        .single();

      if (eventData) {
        // Creare notifica per organizzatore
        const { error: notificationError } = await supabase
          .from('notifications')
          .insert({
            user_id: eventData.user_id,
            type: 'hosting_approved',
            title: 'Evento approvato!',
            message: `Il tuo evento ${eventData.title} è stato approvato ed è ora pubblico.`,
            data: {
              event_id: eventId,
              approved_by: user.id
            }
          });

        if (notificationError) {
          console.error('Error creating notification:', notificationError);
        }
      }

      toast({
        title: "✅ Evento approvato",
        description: "Evento approvato! Ora è pubblico.",
        variant: "default",
        duration: 5000,
      });

      return true;
    } catch (error: any) {
      console.error('❌ Error approving event:', error);
      toast({
        title: "❌ Errore",
        description: "Operazione non riuscita. Riprova tra poco.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Rifiutare richiesta di hosting
  const rejectEvent = async (eventId: string, activityId: string, reason?: string): Promise<boolean> => {
    if (!user || user.id !== activityId) {
      toast({
        title: "❌ Errore",
        description: "Non autorizzato a rifiutare questo evento",
        variant: "destructive",
      });
      return false;
    }

    setLoading(true);

    try {
      // Transizione: PENDING_APPROVAL → REJECTED
      const { error: rejectError } = await supabase
        .from('events')
        .update({
          publish_status: 'REJECTED',
          rejected_reason: reason || 'Richiesta rifiutata dall\'attività',
          rejected_at: new Date().toISOString(),
        })
        .eq('id', eventId)
        .eq('publish_status', 'PENDING_APPROVAL');

      if (rejectError) throw rejectError;

      // Aggiornare richiesta di hosting usando funzione sicura
      const { data: updateResult, error: requestError } = await supabase
        .rpc('update_hosting_request_status', {
          request_event_id: eventId,
          request_activity_id: activityId,
          new_status: 'rejected',
          response_msg: reason,
          responded_by_user_id: user.id
        });

      if (requestError) {
        console.error('Error updating request:', requestError);
      } else {
        console.log('✅ Request updated successfully:', updateResult);
      }

      // Ottenere dati evento per notifica
      const { data: eventData } = await supabase
        .from('events')
        .select('title, user_id')
        .eq('id', eventId)
        .single();

      if (eventData) {
        // Creare notifica per organizzatore
        const { error: notificationError } = await supabase
          .from('notifications')
          .insert({
            user_id: eventData.user_id,
            type: 'hosting_rejected',
            title: 'Richiesta rifiutata',
            message: `La tua richiesta per ${eventData.title} è stata rifiutata dall'attività.`,
            data: {
              event_id: eventId,
              rejected_by: user.id,
              reason: reason
            }
          });

        if (notificationError) {
          console.error('Error creating notification:', notificationError);
        }
      }

      toast({
        title: "❌ Richiesta rifiutata",
        description: "La tua richiesta è stata rifiutata dall'attività.",
        variant: "destructive",
        duration: 5000,
      });

      return true;
    } catch (error: any) {
      console.error('❌ Error rejecting event:', error);
      toast({
        title: "❌ Errore",
        description: "Operazione non riuscita. Riprova tra poco.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Cancellare evento pubblico
  const cancelEvent = async (eventId: string, reason: string): Promise<boolean> => {
    setLoading(true);

    try {
      // Transizione: PUBLIC → CANCELLED
      const { error } = await supabase
        .from('events')
        .update({
          publish_status: 'CANCELLED',
          cancellation_reason: reason,
          cancelled_at: new Date().toISOString(),
        })
        .eq('id', eventId)
        .eq('publish_status', 'PUBLIC')
        .eq('user_id', user?.id);

      if (error) throw error;

      toast({
        title: "🚫 Evento cancellato",
        description: "L'evento è stato cancellato con successo",
        variant: "default",
      });

      return true;
    } catch (error: any) {
      console.error('❌ Error cancelling event:', error);
      toast({
        title: "❌ Errore",
        description: "Operazione non riuscita. Riprova tra poco.",
        variant: "destructive",
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  return {
    createEvent,
    approveEvent,
    rejectEvent,
    cancelEvent,
    validateTransition,
    determineInitialStatus,
    loading,
    creating // Esporre il flag per l'UI
  };
};