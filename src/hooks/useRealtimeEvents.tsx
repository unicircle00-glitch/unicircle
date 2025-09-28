import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Define the type based on what the get_secure_public_events function actually returns after our migration
type EventWithParticipants = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  location_name: string;
  location_address: string;
  location_city: string;
  location_coordinates: any; // jsonb type
  event_type: string;
  start_date: string;
  end_date: string;
  max_participants: number;
  min_participants: number | null;
  is_paid: boolean;
  ticket_price: number;
  payment_method: string | null;
  payment_instructions: string | null;
  cover_image_url: string;
  created_at: string;
  updated_at: string;
  event_status: string;
  approval_status?: string | null;
  cancellation_reason: string | null;
  cancelled_at: string | null;
  enable_group_chat: boolean;
  group_chat_enabled_at: string | null;
  organizer_display_name: string;
  organizer_avatar_url: string;
  participant_count: number;
};

interface UseRealtimeEventsOptions {
  filters?: {
    event_type?: string;
    location_city?: string;
    is_paid?: boolean;
  };
}

import { useRealtimeEventsStateMachine } from './useRealtimeEventsStateMachine';

export function useRealtimeEvents({ filters = {} }: UseRealtimeEventsOptions = {}) {
  // Usa la nuova implementazione con state machine
  return useRealtimeEventsStateMachine({ 
    filters,
    includeStatuses: ['PUBLIC'] // Solo eventi pubblici
  });
}