export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "13.0.4"
  }
  public: {
    Tables: {
      bookings: {
        Row: {
          amount_cents: number
          cancellation_reason: string | null
          cancelled_at: string | null
          created_at: string
          currency: string | null
          duration_minutes: number
          id: string
          platform_fee_cents: number
          session_date: string
          session_end: string
          status: string
          stripe_checkout_session_id: string | null
          stripe_payment_intent_id: string | null
          student_id: string
          subject: string
          tutor_id: string
          tutor_payout_cents: number
          updated_at: string
        }
        Insert: {
          amount_cents: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          currency?: string | null
          duration_minutes: number
          id?: string
          platform_fee_cents: number
          session_date: string
          session_end: string
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          student_id: string
          subject: string
          tutor_id: string
          tutor_payout_cents: number
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          cancellation_reason?: string | null
          cancelled_at?: string | null
          created_at?: string
          currency?: string | null
          duration_minutes?: number
          id?: string
          platform_fee_cents?: number
          session_date?: string
          session_end?: string
          status?: string
          stripe_checkout_session_id?: string | null
          stripe_payment_intent_id?: string | null
          student_id?: string
          subject?: string
          tutor_id?: string
          tutor_payout_cents?: number
          updated_at?: string
        }
        Relationships: []
      }
      chat_moderators: {
        Row: {
          can_delete_messages: boolean | null
          can_mute_users: boolean | null
          can_remove_users: boolean | null
          conversation_id: string
          created_at: string
          granted_at: string
          granted_by: string
          id: string
          user_id: string
        }
        Insert: {
          can_delete_messages?: boolean | null
          can_mute_users?: boolean | null
          can_remove_users?: boolean | null
          conversation_id: string
          created_at?: string
          granted_at?: string
          granted_by: string
          id?: string
          user_id: string
        }
        Update: {
          can_delete_messages?: boolean | null
          can_mute_users?: boolean | null
          can_remove_users?: boolean | null
          conversation_id?: string
          created_at?: string
          granted_at?: string
          granted_by?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_moderators_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      cities: {
        Row: {
          created_at: string
          id: string
          is_active: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          region: string
          slug: string | null
          zoom_level: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          region: string
          slug?: string | null
          zoom_level?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          region?: string
          slug?: string | null
          zoom_level?: number | null
        }
        Relationships: []
      }
      conversations: {
        Row: {
          conversation_type: string | null
          created_at: string
          created_by: string | null
          description: string | null
          event_id: string | null
          id: string
          is_active: boolean | null
          last_message_at: string | null
          title: string | null
          updated_at: string
          user1_id: string | null
          user2_id: string | null
        }
        Insert: {
          conversation_type?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_id?: string | null
          id?: string
          is_active?: boolean | null
          last_message_at?: string | null
          title?: string | null
          updated_at?: string
          user1_id?: string | null
          user2_id?: string | null
        }
        Update: {
          conversation_type?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          event_id?: string | null
          id?: string
          is_active?: boolean | null
          last_message_at?: string | null
          title?: string | null
          updated_at?: string
          user1_id?: string | null
          user2_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "conversations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      email_events: {
        Row: {
          clicked_at: string | null
          created_at: string
          delivered_at: string | null
          email_address: string
          email_type: string
          failure_reason: string | null
          id: string
          max_retries: number
          next_retry_at: string | null
          notification_id: string | null
          opened_at: string | null
          resend_message_id: string | null
          retry_count: number
          sent_at: string | null
          status: string
          subject: string
          template_data: Json | null
          template_name: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          email_address: string
          email_type: string
          failure_reason?: string | null
          id?: string
          max_retries?: number
          next_retry_at?: string | null
          notification_id?: string | null
          opened_at?: string | null
          resend_message_id?: string | null
          retry_count?: number
          sent_at?: string | null
          status?: string
          subject: string
          template_data?: Json | null
          template_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          clicked_at?: string | null
          created_at?: string
          delivered_at?: string | null
          email_address?: string
          email_type?: string
          failure_reason?: string | null
          id?: string
          max_retries?: number
          next_retry_at?: string | null
          notification_id?: string | null
          opened_at?: string | null
          resend_message_id?: string | null
          retry_count?: number
          sent_at?: string | null
          status?: string
          subject?: string
          template_data?: Json | null
          template_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_events_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      email_queue: {
        Row: {
          created_at: string
          email_event_id: string
          id: string
          processing: boolean
          scheduled_for: string
        }
        Insert: {
          created_at?: string
          email_event_id: string
          id?: string
          processing?: boolean
          scheduled_for?: string
        }
        Update: {
          created_at?: string
          email_event_id?: string
          id?: string
          processing?: boolean
          scheduled_for?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_queue_email_event_id_fkey"
            columns: ["email_event_id"]
            isOneToOne: false
            referencedRelation: "email_events"
            referencedColumns: ["id"]
          },
        ]
      }
      email_suppressions: {
        Row: {
          created_at: string
          email_address: string
          id: string
          reason: string | null
          suppressed_at: string
          suppression_type: string
        }
        Insert: {
          created_at?: string
          email_address: string
          id?: string
          reason?: string | null
          suppressed_at?: string
          suppression_type: string
        }
        Update: {
          created_at?: string
          email_address?: string
          id?: string
          reason?: string | null
          suppressed_at?: string
          suppression_type?: string
        }
        Relationships: []
      }
      event_activity_requests: {
        Row: {
          activity_id: string
          created_at: string
          event_id: string
          id: string
          request_message: string | null
          requested_by: string
          responded_at: string | null
          responded_by: string | null
          response_message: string | null
          status: string
        }
        Insert: {
          activity_id: string
          created_at?: string
          event_id: string
          id?: string
          request_message?: string | null
          requested_by: string
          responded_at?: string | null
          responded_by?: string | null
          response_message?: string | null
          status?: string
        }
        Update: {
          activity_id?: string
          created_at?: string
          event_id?: string
          id?: string
          request_message?: string | null
          requested_by?: string
          responded_at?: string | null
          responded_by?: string | null
          response_message?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_activity_requests_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "event_activity_requests_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_activity_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "event_activity_requests_responded_by_fkey"
            columns: ["responded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      event_participants: {
        Row: {
          amount_paid: number | null
          currency: string | null
          event_id: string
          id: string
          joined_at: string
          payment_status: string | null
          status: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string
        }
        Insert: {
          amount_paid?: number | null
          currency?: string | null
          event_id: string
          id?: string
          joined_at?: string
          payment_status?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id: string
        }
        Update: {
          amount_paid?: number | null
          currency?: string | null
          event_id?: string
          id?: string
          joined_at?: string
          payment_status?: string | null
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          activity_address: string | null
          activity_id: string | null
          activity_lat: number | null
          activity_lng: number | null
          activity_name: string | null
          address: string | null
          approval_status: string | null
          approved_at: string | null
          approved_by: string | null
          cancellation_reason: string | null
          cancelled_at: string | null
          connect_account_required: boolean | null
          cover_image_url: string | null
          created_at: string
          description: string
          enable_group_chat: boolean | null
          end_at: string | null
          end_date: string | null
          event_status: string | null
          event_type: Database["public"]["Enums"]["event_type"]
          group_chat_enabled_at: string | null
          id: string
          is_paid: boolean
          lat: number | null
          lng: number | null
          location_address: string
          location_city: string | null
          location_coordinates: Json | null
          location_name: string
          max_participants: number | null
          meeting_link: string | null
          min_participants: number | null
          organizer_wants_group_chat: boolean | null
          payment_instructions: string | null
          payment_method: string | null
          price_amount: number | null
          price_type: string | null
          publish_status: Database["public"]["Enums"]["publish_status"] | null
          rejected_at: string | null
          rejected_reason: string | null
          rejection_reason: string | null
          requested_by: string | null
          start_at: string | null
          start_date: string
          ticket_price: number | null
          title: string
          updated_at: string
          user_id: string
          venue_mode: Database["public"]["Enums"]["venue_mode"] | null
        }
        Insert: {
          activity_address?: string | null
          activity_id?: string | null
          activity_lat?: number | null
          activity_lng?: number | null
          activity_name?: string | null
          address?: string | null
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          connect_account_required?: boolean | null
          cover_image_url?: string | null
          created_at?: string
          description: string
          enable_group_chat?: boolean | null
          end_at?: string | null
          end_date?: string | null
          event_status?: string | null
          event_type: Database["public"]["Enums"]["event_type"]
          group_chat_enabled_at?: string | null
          id?: string
          is_paid?: boolean
          lat?: number | null
          lng?: number | null
          location_address: string
          location_city?: string | null
          location_coordinates?: Json | null
          location_name: string
          max_participants?: number | null
          meeting_link?: string | null
          min_participants?: number | null
          organizer_wants_group_chat?: boolean | null
          payment_instructions?: string | null
          payment_method?: string | null
          price_amount?: number | null
          price_type?: string | null
          publish_status?: Database["public"]["Enums"]["publish_status"] | null
          rejected_at?: string | null
          rejected_reason?: string | null
          rejection_reason?: string | null
          requested_by?: string | null
          start_at?: string | null
          start_date: string
          ticket_price?: number | null
          title: string
          updated_at?: string
          user_id: string
          venue_mode?: Database["public"]["Enums"]["venue_mode"] | null
        }
        Update: {
          activity_address?: string | null
          activity_id?: string | null
          activity_lat?: number | null
          activity_lng?: number | null
          activity_name?: string | null
          address?: string | null
          approval_status?: string | null
          approved_at?: string | null
          approved_by?: string | null
          cancellation_reason?: string | null
          cancelled_at?: string | null
          connect_account_required?: boolean | null
          cover_image_url?: string | null
          created_at?: string
          description?: string
          enable_group_chat?: boolean | null
          end_at?: string | null
          end_date?: string | null
          event_status?: string | null
          event_type?: Database["public"]["Enums"]["event_type"]
          group_chat_enabled_at?: string | null
          id?: string
          is_paid?: boolean
          lat?: number | null
          lng?: number | null
          location_address?: string
          location_city?: string | null
          location_coordinates?: Json | null
          location_name?: string
          max_participants?: number | null
          meeting_link?: string | null
          min_participants?: number | null
          organizer_wants_group_chat?: boolean | null
          payment_instructions?: string | null
          payment_method?: string | null
          price_amount?: number | null
          price_type?: string | null
          publish_status?: Database["public"]["Enums"]["publish_status"] | null
          rejected_at?: string | null
          rejected_reason?: string | null
          rejection_reason?: string | null
          requested_by?: string | null
          start_at?: string | null
          start_date?: string
          ticket_price?: number | null
          title?: string
          updated_at?: string
          user_id?: string
          venue_mode?: Database["public"]["Enums"]["venue_mode"] | null
        }
        Relationships: [
          {
            foreignKeyName: "events_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "events_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
          {
            foreignKeyName: "events_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      events_backup: {
        Row: {
          cover_image_url: string | null
          created_at: string | null
          description: string | null
          end_date: string | null
          id: string | null
          location_address: string | null
          location_name: string | null
          max_participants: number | null
          start_date: string | null
          title: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string | null
          location_address?: string | null
          location_name?: string | null
          max_participants?: number | null
          start_date?: string | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          end_date?: string | null
          id?: string | null
          location_address?: string | null
          location_name?: string | null
          max_participants?: number | null
          start_date?: string | null
          title?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      faculties: {
        Row: {
          created_at: string
          id: string
          name: string
          university_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          university_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          university_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "faculties_university_id_fkey"
            columns: ["university_id"]
            isOneToOne: false
            referencedRelation: "universities"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          category: string | null
          created_at: string
          email: string
          id: string
          is_read: boolean | null
          message: string
          name: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string
          email: string
          id?: string
          is_read?: boolean | null
          message: string
          name: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string
          email?: string
          id?: string
          is_read?: boolean | null
          message?: string
          name?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      friendships: {
        Row: {
          accepted_at: string | null
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        Insert: {
          accepted_at?: string | null
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          accepted_at?: string | null
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      global_notifications: {
        Row: {
          created_at: string | null
          data: Json | null
          id: string
          is_active: boolean | null
          message: string
          notification_type: string | null
          scheduled_at: string | null
          sender_id: string | null
          target_audience: Json | null
          title: string
          updated_at: string | null
        }
        Insert: {
          created_at?: string | null
          data?: Json | null
          id?: string
          is_active?: boolean | null
          message: string
          notification_type?: string | null
          scheduled_at?: string | null
          sender_id?: string | null
          target_audience?: Json | null
          title: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          data?: Json | null
          id?: string
          is_active?: boolean | null
          message?: string
          notification_type?: string | null
          scheduled_at?: string | null
          sender_id?: string | null
          target_audience?: Json | null
          title?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      group_chat_participants: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          is_muted: boolean | null
          joined_at: string
          muted_by: string | null
          muted_until: string | null
          user_id: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          is_muted?: boolean | null
          joined_at?: string
          muted_by?: string | null
          muted_until?: string | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          is_muted?: boolean | null
          joined_at?: string
          muted_by?: string | null
          muted_until?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_chat_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["user_id"]
          },
        ]
      }
      guest_cookie_preferences: {
        Row: {
          created_at: string
          id: string
          preferences: Json
          session_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          preferences?: Json
          session_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          preferences?: Json
          session_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      message_reads: {
        Row: {
          created_at: string
          id: string
          message_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          deleted_at: string | null
          deleted_by: string | null
          id: string
          is_deleted: boolean | null
          link_title: string | null
          link_url: string | null
          message_type: string
          sender_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_deleted?: boolean | null
          link_title?: string | null
          link_url?: string | null
          message_type?: string
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          deleted_at?: string | null
          deleted_by?: string | null
          id?: string
          is_deleted?: boolean | null
          link_title?: string | null
          link_url?: string | null
          message_type?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_cache: {
        Row: {
          block_categories: Json | null
          block_reason: string | null
          content_hash: string
          content_type: string
          context: string
          created_at: string
          expires_at: string
          id: string
          is_blocked: boolean
        }
        Insert: {
          block_categories?: Json | null
          block_reason?: string | null
          content_hash: string
          content_type: string
          context: string
          created_at?: string
          expires_at?: string
          id?: string
          is_blocked: boolean
        }
        Update: {
          block_categories?: Json | null
          block_reason?: string | null
          content_hash?: string
          content_type?: string
          context?: string
          created_at?: string
          expires_at?: string
          id?: string
          is_blocked?: boolean
        }
        Relationships: []
      }
      moderation_logs: {
        Row: {
          block_reason: string | null
          content: string | null
          content_context: string
          content_type: string
          created_at: string
          id: string
          image_url: string | null
          is_blocked: boolean
          moderation_result: Json
          updated_at: string
          user_id: string
        }
        Insert: {
          block_reason?: string | null
          content?: string | null
          content_context: string
          content_type: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_blocked?: boolean
          moderation_result: Json
          updated_at?: string
          user_id: string
        }
        Update: {
          block_reason?: string | null
          content?: string | null
          content_context?: string
          content_type?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_blocked?: boolean
          moderation_result?: Json
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          data: Json | null
          id: string
          is_read: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      official_announcements: {
        Row: {
          announcement_type: string
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          link_title: string | null
          link_url: string | null
          message: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          announcement_type?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_title?: string | null
          link_url?: string | null
          message: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          announcement_type?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          link_title?: string | null
          link_url?: string | null
          message?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      organization_opening_hours: {
        Row: {
          close_time: string | null
          created_at: string
          id: string
          is_closed: boolean
          open_time: string | null
          organization_id: string
          slot_index: number
          updated_at: string
          weekday: number
        }
        Insert: {
          close_time?: string | null
          created_at?: string
          id?: string
          is_closed?: boolean
          open_time?: string | null
          organization_id: string
          slot_index?: number
          updated_at?: string
          weekday: number
        }
        Update: {
          close_time?: string | null
          created_at?: string
          id?: string
          is_closed?: boolean
          open_time?: string | null
          organization_id?: string
          slot_index?: number
          updated_at?: string
          weekday?: number
        }
        Relationships: []
      }
      profiles: {
        Row: {
          activity_category: string | null
          activity_description: string | null
          activity_name: string | null
          activity_type: string | null
          address_city: string | null
          address_coordinates: Json | null
          address_number: string | null
          address_street: string | null
          availability_schedule: Json | null
          avatar_url: string | null
          bio: string | null
          can_send_global_notifications: boolean | null
          city: string | null
          contact_email: string | null
          contact_phone: string | null
          cookie_preferences: Json | null
          course: string | null
          created_at: string
          display_name: string | null
          email_chat_notifications: boolean | null
          email_event_notifications: boolean | null
          email_marketing: boolean | null
          email_notifications_enabled: boolean | null
          email_official_announcements: boolean | null
          enrollment_year: number | null
          experience_certifications: string | null
          faculty: string | null
          first_name: string | null
          followers_count: number | null
          full_address: string | null
          full_name: string | null
          hourly_rate: number | null
          id: string
          interests: string[] | null
          is_official: boolean | null
          is_tutor_active: boolean | null
          is_verified: boolean | null
          last_name: string | null
          nickname: string | null
          offers_online_lessons: boolean | null
          opening_hours: Json | null
          phone: string | null
          price_range: string | null
          privacy_accepted_at: string | null
          privacy_settings: Json | null
          profile_image: string | null
          roles: string[] | null
          social_contact: string | null
          social_links: Json | null
          specialization: string | null
          subjects_taught: string[] | null
          terms_accepted_at: string | null
          tutor_bio: string | null
          tutor_degree: string | null
          tutor_hourly_rate: number | null
          tutor_social_contact: string | null
          tutor_university: string | null
          tutor_website: string | null
          university: string | null
          updated_at: string
          user_id: string
          user_type: Database["public"]["Enums"]["user_type"]
          website: string | null
        }
        Insert: {
          activity_category?: string | null
          activity_description?: string | null
          activity_name?: string | null
          activity_type?: string | null
          address_city?: string | null
          address_coordinates?: Json | null
          address_number?: string | null
          address_street?: string | null
          availability_schedule?: Json | null
          avatar_url?: string | null
          bio?: string | null
          can_send_global_notifications?: boolean | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          cookie_preferences?: Json | null
          course?: string | null
          created_at?: string
          display_name?: string | null
          email_chat_notifications?: boolean | null
          email_event_notifications?: boolean | null
          email_marketing?: boolean | null
          email_notifications_enabled?: boolean | null
          email_official_announcements?: boolean | null
          enrollment_year?: number | null
          experience_certifications?: string | null
          faculty?: string | null
          first_name?: string | null
          followers_count?: number | null
          full_address?: string | null
          full_name?: string | null
          hourly_rate?: number | null
          id?: string
          interests?: string[] | null
          is_official?: boolean | null
          is_tutor_active?: boolean | null
          is_verified?: boolean | null
          last_name?: string | null
          nickname?: string | null
          offers_online_lessons?: boolean | null
          opening_hours?: Json | null
          phone?: string | null
          price_range?: string | null
          privacy_accepted_at?: string | null
          privacy_settings?: Json | null
          profile_image?: string | null
          roles?: string[] | null
          social_contact?: string | null
          social_links?: Json | null
          specialization?: string | null
          subjects_taught?: string[] | null
          terms_accepted_at?: string | null
          tutor_bio?: string | null
          tutor_degree?: string | null
          tutor_hourly_rate?: number | null
          tutor_social_contact?: string | null
          tutor_university?: string | null
          tutor_website?: string | null
          university?: string | null
          updated_at?: string
          user_id: string
          user_type: Database["public"]["Enums"]["user_type"]
          website?: string | null
        }
        Update: {
          activity_category?: string | null
          activity_description?: string | null
          activity_name?: string | null
          activity_type?: string | null
          address_city?: string | null
          address_coordinates?: Json | null
          address_number?: string | null
          address_street?: string | null
          availability_schedule?: Json | null
          avatar_url?: string | null
          bio?: string | null
          can_send_global_notifications?: boolean | null
          city?: string | null
          contact_email?: string | null
          contact_phone?: string | null
          cookie_preferences?: Json | null
          course?: string | null
          created_at?: string
          display_name?: string | null
          email_chat_notifications?: boolean | null
          email_event_notifications?: boolean | null
          email_marketing?: boolean | null
          email_notifications_enabled?: boolean | null
          email_official_announcements?: boolean | null
          enrollment_year?: number | null
          experience_certifications?: string | null
          faculty?: string | null
          first_name?: string | null
          followers_count?: number | null
          full_address?: string | null
          full_name?: string | null
          hourly_rate?: number | null
          id?: string
          interests?: string[] | null
          is_official?: boolean | null
          is_tutor_active?: boolean | null
          is_verified?: boolean | null
          last_name?: string | null
          nickname?: string | null
          offers_online_lessons?: boolean | null
          opening_hours?: Json | null
          phone?: string | null
          price_range?: string | null
          privacy_accepted_at?: string | null
          privacy_settings?: Json | null
          profile_image?: string | null
          roles?: string[] | null
          social_contact?: string | null
          social_links?: Json | null
          specialization?: string | null
          subjects_taught?: string[] | null
          terms_accepted_at?: string | null
          tutor_bio?: string | null
          tutor_degree?: string | null
          tutor_hourly_rate?: number | null
          tutor_social_contact?: string | null
          tutor_university?: string | null
          tutor_website?: string | null
          university?: string | null
          updated_at?: string
          user_id?: string
          user_type?: Database["public"]["Enums"]["user_type"]
          website?: string | null
        }
        Relationships: []
      }
      rate_limit_logs: {
        Row: {
          attempt_count: number | null
          created_at: string
          endpoint: string
          id: string
          ip_address: unknown | null
          retry_attempt: number | null
          status_code: number | null
          user_id: string | null
          wait_time_ms: number | null
        }
        Insert: {
          attempt_count?: number | null
          created_at?: string
          endpoint: string
          id?: string
          ip_address?: unknown | null
          retry_attempt?: number | null
          status_code?: number | null
          user_id?: string | null
          wait_time_ms?: number | null
        }
        Update: {
          attempt_count?: number | null
          created_at?: string
          endpoint?: string
          id?: string
          ip_address?: unknown | null
          retry_attempt?: number | null
          status_code?: number | null
          user_id?: string | null
          wait_time_ms?: number | null
        }
        Relationships: []
      }
      subjects: {
        Row: {
          category: string | null
          created_at: string
          id: string
          name: string
        }
        Insert: {
          category?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          category?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      tutor_availability: {
        Row: {
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          start_time: string
          timezone: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          day_of_week: number
          end_time: string
          id?: string
          start_time: string
          timezone?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          start_time?: string
          timezone?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tutor_payments: {
        Row: {
          charges_enabled: boolean | null
          created_at: string
          details_submitted: boolean | null
          id: string
          onboarding_status: string
          payouts_enabled: boolean | null
          stripe_account_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          charges_enabled?: boolean | null
          created_at?: string
          details_submitted?: boolean | null
          id?: string
          onboarding_status?: string
          payouts_enabled?: boolean | null
          stripe_account_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          charges_enabled?: boolean | null
          created_at?: string
          details_submitted?: boolean | null
          id?: string
          onboarding_status?: string
          payouts_enabled?: boolean | null
          stripe_account_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      tutor_pricing: {
        Row: {
          created_at: string
          currency: string | null
          hourly_rate_cents: number
          id: string
          is_active: boolean | null
          session_duration_minutes: number
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          currency?: string | null
          hourly_rate_cents: number
          id?: string
          is_active?: boolean | null
          session_duration_minutes?: number
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string | null
          hourly_rate_cents?: number
          id?: string
          is_active?: boolean | null
          session_duration_minutes?: number
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      universities: {
        Row: {
          city: string | null
          created_at: string
          id: string
          name: string
          region: string | null
        }
        Insert: {
          city?: string | null
          created_at?: string
          id?: string
          name: string
          region?: string | null
        }
        Update: {
          city?: string | null
          created_at?: string
          id?: string
          name?: string
          region?: string | null
        }
        Relationships: []
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      user_chat_visibility: {
        Row: {
          conversation_id: string
          created_at: string
          hidden_at: string | null
          id: string
          is_hidden: boolean | null
          user_id: string
        }
        Insert: {
          conversation_id: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          is_hidden?: boolean | null
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          is_hidden?: boolean | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_chat_visibility_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      user_followers: {
        Row: {
          activity_user_id: string
          created_at: string
          followed_at: string
          id: string
          user_id: string
        }
        Insert: {
          activity_user_id: string
          created_at?: string
          followed_at?: string
          id?: string
          user_id: string
        }
        Update: {
          activity_user_id?: string
          created_at?: string
          followed_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_privacy_terms: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      activate_tutor_role: {
        Args: { tutor_data: Json; user_profile_id: string }
        Returns: boolean
      }
      approve_event_hosting_request: {
        Args: {
          p_approver_id: string
          p_event_id: string
          p_request_id: string
          p_response_message?: string
        }
        Returns: Json
      }
      bytea_to_text: {
        Args: { data: string }
        Returns: string
      }
      can_access_contact_details: {
        Args: { target_user_id: string }
        Returns: boolean
      }
      can_send_global_notifications: {
        Args: { user_id_param: string }
        Returns: boolean
      }
      check_event_min_participants: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_moderation_cache: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_guest_preferences: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      count_created_events: {
        Args: { user_id_param: string }
        Returns: number
      }
      count_events_in_bounds: {
        Args: {
          city_filter?: string
          east_lng: number
          event_type_filter?: string
          is_paid_filter?: boolean
          north_lat: number
          south_lat: number
          west_lng: number
        }
        Returns: number
      }
      count_hosting_requests: {
        Args: { activity_id_param: string }
        Returns: number
      }
      count_participating_events: {
        Args: { user_id_param: string }
        Returns: number
      }
      count_public_events: {
        Args: {
          date_from_filter?: string
          date_to_filter?: string
          event_type_filter?: string
          is_paid_filter?: boolean
          location_city_filter?: string
          max_participants_filter?: number
          min_participants_filter?: number
        }
        Returns: number
      }
      create_event_group_chat: {
        Args: { event_id_param: string }
        Returns: string
      }
      disable_expired_event_chats: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      get_activity_followers_count: {
        Args: { activity_user_id_param: string }
        Returns: number
      }
      get_booking_payment_status: {
        Args: { booking_id_param: string }
        Returns: {
          amount_euros: number
          currency: string
          id: string
          payment_completed: boolean
          session_date: string
          status: string
        }[]
      }
      get_booking_summary: {
        Args: { user_id_param: string }
        Returns: {
          amount_euros: number
          created_at: string
          currency: string
          duration_minutes: number
          id: string
          is_student: boolean
          other_user_name: string
          session_date: string
          session_end: string
          status: string
          subject: string
        }[]
      }
      get_discoverable_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          activity_category: string
          activity_description: string
          activity_name: string
          address_city: string
          avatar_url: string
          bio: string
          created_at: string
          display_name: string
          hourly_rate: number
          id: string
          is_tutor_active: boolean
          price_range: string
          roles: string[]
          specialization: string
          subjects_taught: string[]
          tutor_bio: string
          tutor_degree: string
          tutor_hourly_rate: number
          tutor_university: string
          user_type: Database["public"]["Enums"]["user_type"]
        }[]
      }
      get_event_participants: {
        Args: { event_id_param: string }
        Returns: {
          avatar_url: string
          display_name: string
          joined_at: string
          nickname: string
          status: string
          user_id: string
        }[]
      }
      get_events_in_bounds: {
        Args: {
          city_filter?: string
          east_lng: number
          event_type_filter?: string
          is_paid_filter?: boolean
          max_events: number
          north_lat: number
          south_lat: number
          west_lng: number
          zoom_level: number
        }
        Returns: {
          cluster_count: number
          cover_image_url: string
          event_status: string
          event_type: string
          id: string
          is_paid: boolean
          lat: number
          lng: number
          location_city: string
          location_name: string
          max_participants: number
          organizer_display_name: string
          participant_count: number
          start_date: string
          ticket_price: number
          title: string
        }[]
      }
      get_events_with_participants: {
        Args:
          | Record<PropertyKey, never>
          | { exclude_organizer_events?: boolean }
        Returns: {
          cover_image_url: string
          created_at: string
          creator_avatar: string
          creator_name: string
          description: string
          end_date: string
          event_status: string
          event_type: Database["public"]["Enums"]["event_type"]
          id: string
          is_paid: boolean
          location_address: string
          location_name: string
          max_participants: number
          participant_count: number
          payment_instructions: string
          payment_method: string
          start_date: string
          ticket_price: number
          title: string
          updated_at: string
          user_id: string
        }[]
      }
      get_filtered_profile_data: {
        Args:
          | {
              profile_row: Database["public"]["Tables"]["profiles"]["Row"]
              requesting_user_id: string
            }
          | { profile_user_id: string }
        Returns: {
          activity_category: string
          activity_description: string
          activity_name: string
          address_city: string
          avatar_url: string
          bio: string
          contact_email: string
          contact_phone: string
          display_name: string
          followers_count: number
          is_official: boolean
          is_tutor_active: boolean
          is_verified: boolean
          price_range: string
          social_contact: string
          subjects_taught: string[]
          tutor_bio: string
          tutor_degree: string
          tutor_university: string
          user_id: string
          user_type: Database["public"]["Enums"]["user_type"]
          website: string
        }[]
      }
      get_friendship_status: {
        Args: { other_user_id: string }
        Returns: {
          friendship_id: string
          is_requester: boolean
          status: string
        }[]
      }
      get_official_announcements: {
        Args: { profile_user_id: string }
        Returns: {
          announcement_type: string
          created_at: string
          id: string
          image_url: string
          link_title: string
          link_url: string
          message: string
          title: string
          updated_at: string
        }[]
      }
      get_official_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          bio: string
          display_name: string
          followers_count: number
          is_verified: boolean
          nickname: string
          user_id: string
        }[]
      }
      get_or_create_conversation: {
        Args: { other_user_id: string }
        Returns: string
      }
      get_paginated_created_events: {
        Args: {
          page_limit?: number
          page_offset?: number
          user_id_param: string
        }
        Returns: {
          approved_at: string
          cancellation_reason: string
          cancelled_at: string
          confirmed_count: number
          cover_image_url: string
          created_at: string
          description: string
          end_date: string
          event_status: string
          event_type: Database["public"]["Enums"]["event_type"]
          id: string
          is_paid: boolean
          location_address: string
          location_name: string
          max_participants: number
          min_participants: number
          pending_count: number
          publish_status: Database["public"]["Enums"]["publish_status"]
          rejected_at: string
          rejection_reason: string
          start_date: string
          ticket_price: number
          title: string
          updated_at: string
          user_id: string
          waitlist_count: number
        }[]
      }
      get_paginated_hosting_requests: {
        Args: {
          activity_id_param: string
          page_limit: number
          page_offset: number
        }
        Returns: {
          activity_id: string
          activity_name: string
          approval_status: string
          cover_image_url: string
          created_at: string
          description: string
          end_date: string
          event_status: string
          event_type: Database["public"]["Enums"]["event_type"]
          hosting_request_status: string
          id: string
          is_paid: boolean
          location_address: string
          location_city: string
          location_name: string
          max_participants: number
          request_created_at: string
          request_id: string
          request_message: string
          requested_by: string
          requester_name: string
          response_message: string
          start_date: string
          ticket_price: number
          title: string
          user_id: string
        }[]
      }
      get_paginated_participating_events: {
        Args: {
          page_limit?: number
          page_offset?: number
          user_id_param: string
        }
        Returns: {
          cancellation_reason: string
          cancelled_at: string
          cover_image_url: string
          created_at: string
          description: string
          end_date: string
          event_status: string
          event_type: Database["public"]["Enums"]["event_type"]
          id: string
          is_paid: boolean
          joined_at: string
          location_address: string
          location_name: string
          max_participants: number
          organizer_avatar_url: string
          organizer_display_name: string
          participation_status: string
          payment_status: string
          publish_status: Database["public"]["Enums"]["publish_status"]
          start_date: string
          ticket_price: number
          title: string
          updated_at: string
          user_id: string
        }[]
      }
      get_paginated_public_events: {
        Args: {
          date_from_filter?: string
          date_to_filter?: string
          event_type_filter?: string
          is_paid_filter?: boolean
          location_city_filter?: string
          max_participants_filter?: number
          min_participants_filter?: number
          page_limit?: number
          page_offset?: number
        }
        Returns: {
          activity_name: string
          approval_status: string
          cancellation_reason: string
          cancelled_at: string
          cover_image_url: string
          created_at: string
          description: string
          enable_group_chat: boolean
          end_at: string
          end_date: string
          event_status: string
          event_type: Database["public"]["Enums"]["event_type"]
          group_chat_enabled_at: string
          id: string
          is_paid: boolean
          location_address: string
          location_city: string
          location_coordinates: Json
          location_name: string
          max_participants: number
          meeting_link: string
          min_participants: number
          organizer_avatar_url: string
          organizer_display_name: string
          participant_count: number
          payment_instructions: string
          payment_method: string
          price_amount: number
          price_type: string
          publish_status: Database["public"]["Enums"]["publish_status"]
          start_at: string
          start_date: string
          ticket_price: number
          title: string
          total_count: number
          updated_at: string
          user_id: string
          venue_mode: Database["public"]["Enums"]["venue_mode"]
        }[]
      }
      get_public_event_details: {
        Args: { event_id_param: string }
        Returns: {
          cancellation_reason: string
          cancelled_at: string
          cover_image_url: string
          created_at: string
          description: string
          enable_group_chat: boolean
          end_date: string
          event_status: string
          event_type: Database["public"]["Enums"]["event_type"]
          group_chat_enabled_at: string
          id: string
          is_paid: boolean
          location_address: string
          location_city: string
          location_name: string
          max_participants: number
          min_participants: number
          organizer_avatar_url: string
          organizer_display_name: string
          participant_count: number
          payment_instructions: string
          payment_method: string
          start_date: string
          ticket_price: number
          title: string
          user_id: string
        }[]
      }
      get_public_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          cover_image_url: string
          created_at: string
          description: string
          end_date: string
          event_status: string
          event_type: Database["public"]["Enums"]["event_type"]
          id: string
          is_paid: boolean
          location_city: string
          location_name: string
          max_participants: number
          organizer_display_name: string
          start_date: string
          ticket_price: number
          title: string
        }[]
      }
      get_public_tutors: {
        Args: Record<PropertyKey, never>
        Returns: {
          address_city: string
          avatar_url: string
          display_name: string
          offers_online_lessons: boolean
          price_range: string
          subjects_taught: string[]
          tutor_bio: string
          tutor_degree: string
          tutor_hourly_rate: number
          tutor_university: string
          user_id: string
        }[]
      }
      get_safe_public_profile: {
        Args: { profile_user_id: string }
        Returns: {
          activity_category: string
          activity_description: string
          activity_name: string
          address_city: string
          avatar_url: string
          bio: string
          display_name: string
          followers_count: number
          is_official: boolean
          is_tutor_active: boolean
          is_verified: boolean
          price_range: string
          subjects_taught: string[]
          tutor_bio: string
          tutor_degree: string
          tutor_university: string
          user_id: string
          user_type: Database["public"]["Enums"]["user_type"]
          website: string
        }[]
      }
      get_secure_public_events: {
        Args: Record<PropertyKey, never>
        Returns: {
          activity_name: string
          approval_status: string
          cancellation_reason: string
          cancelled_at: string
          cover_image_url: string
          created_at: string
          description: string
          enable_group_chat: boolean
          end_at: string
          end_date: string
          event_status: string
          event_type: string
          group_chat_enabled_at: string
          id: string
          is_paid: boolean
          location_address: string
          location_city: string
          location_coordinates: Json
          location_name: string
          max_participants: number
          meeting_link: string
          min_participants: number
          organizer_avatar_url: string
          organizer_display_name: string
          participant_count: number
          payment_instructions: string
          payment_method: string
          price_amount: number
          price_type: string
          publish_status: string
          start_at: string
          start_date: string
          ticket_price: number
          title: string
          updated_at: string
          user_id: string
          venue_mode: string
        }[]
      }
      get_user_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          conversation_id: string
          conversation_type: string
          event_id: string
          is_active: boolean
          last_message_content: string
          last_message_created_at: string
          last_message_sender_id: string
          other_user_avatar_url: string
          other_user_display_name: string
          other_user_id: string
          title: string
          unread_count: number
        }[]
      }
      get_user_event_status: {
        Args: { event_id_param: string }
        Returns: {
          is_participating: boolean
          status: string
        }[]
      }
      get_user_followed_activities: {
        Args: { user_id_param: string }
        Returns: {
          activity_category: string
          activity_description: string
          activity_id: string
          activity_name: string
          address_city: string
          avatar_url: string
          followed_at: string
          followers_count: number
        }[]
      }
      get_user_followed_profiles: {
        Args: { user_id_param: string }
        Returns: {
          activity_category: string
          activity_description: string
          activity_name: string
          address_city: string
          avatar_url: string
          bio: string
          display_name: string
          followed_at: string
          followed_user_id: string
          followers_count: number
          is_verified: boolean
          user_type: Database["public"]["Enums"]["user_type"]
        }[]
      }
      get_user_followers_count: {
        Args: { target_user_id_param: string }
        Returns: number
      }
      handle_stripe_payment_status: {
        Args: { payment_status_param: string; session_id_param: string }
        Returns: undefined
      }
      http: {
        Args: { request: Database["public"]["CompositeTypes"]["http_request"] }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_delete: {
        Args:
          | { content: string; content_type: string; uri: string }
          | { uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_get: {
        Args: { data: Json; uri: string } | { uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_head: {
        Args: { uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_header: {
        Args: { field: string; value: string }
        Returns: Database["public"]["CompositeTypes"]["http_header"]
      }
      http_list_curlopt: {
        Args: Record<PropertyKey, never>
        Returns: {
          curlopt: string
          value: string
        }[]
      }
      http_patch: {
        Args: { content: string; content_type: string; uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_post: {
        Args:
          | { content: string; content_type: string; uri: string }
          | { data: Json; uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_put: {
        Args: { content: string; content_type: string; uri: string }
        Returns: Database["public"]["CompositeTypes"]["http_response"]
      }
      http_reset_curlopt: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      http_set_curlopt: {
        Args: { curlopt: string; value: string }
        Returns: boolean
      }
      is_activity_name_available: {
        Args: { activity_name_to_check: string }
        Returns: boolean
      }
      is_current_user_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      is_following_activity: {
        Args: { activity_user_id_param: string; user_id_param: string }
        Returns: boolean
      }
      is_following_user: {
        Args: { target_user_id_param: string; user_id_param: string }
        Returns: boolean
      }
      is_nickname_available: {
        Args: { nickname_to_check: string }
        Returns: boolean
      }
      is_official_profile: {
        Args: { user_id_param: string }
        Returns: boolean
      }
      is_valid_session_id: {
        Args: { session_id: string }
        Returns: boolean
      }
      manage_event_participation: {
        Args: {
          action_param: string
          event_id_param: string
          participant_user_id_param: string
        }
        Returns: Json
      }
      manage_participant_status: {
        Args: {
          event_id_param: string
          new_status_param: string
          participant_id_param: string
        }
        Returns: Json
      }
      mark_messages_as_read: {
        Args: { conversation_id_param: string }
        Returns: undefined
      }
      prevent_unauthorized_access: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      promote_from_waitlist: {
        Args: { event_id_param: string }
        Returns: undefined
      }
      reject_event_hosting_request: {
        Args: {
          p_approver_id: string
          p_event_id: string
          p_request_id: string
          p_response_message?: string
        }
        Returns: Json
      }
      remove_friendship: {
        Args: { friendship_id_param: string }
        Returns: Json
      }
      respond_to_friendship_request: {
        Args: { friendship_id_param: string; response: string }
        Returns: Json
      }
      search_tutors: {
        Args: {
          search_term?: string
          subject_filter?: string
          university_filter?: string
        }
        Returns: {
          avatar_url: string
          created_at: string
          display_name: string
          id: string
          price_range: string
          subjects_taught: string[]
          tutor_bio: string
          tutor_degree: string
          tutor_hourly_rate: number
          tutor_social_contact: string
          tutor_university: string
        }[]
      }
      send_friendship_request: {
        Args: { addressee_user_id: string }
        Returns: Json
      }
      text_to_bytea: {
        Args: { data: string }
        Returns: string
      }
      toggle_chat_visibility: {
        Args: { conversation_id_param: string; hide_chat: boolean }
        Returns: boolean
      }
      toggle_event_participation: {
        Args: { event_id_param: string }
        Returns: Json
      }
      toggle_tutor_status: {
        Args: { enable_tutor: boolean; tutor_data?: Json }
        Returns: undefined
      }
      update_cookie_preferences: {
        Args: { preferences_param: Json }
        Returns: undefined
      }
      update_hosting_request_status: {
        Args: {
          new_status: string
          request_activity_id: string
          request_event_id: string
          responded_by_user_id?: string
          response_msg?: string
        }
        Returns: boolean
      }
      upsert_direct_conversation: {
        Args: { other_user_id: string }
        Returns: string
      }
      urlencode: {
        Args: { data: Json } | { string: string } | { string: string }
        Returns: string
      }
      user_can_access_booking: {
        Args: { booking_id_param: string }
        Returns: boolean
      }
      user_can_access_conversation: {
        Args: { conversation_id_param: string }
        Returns: boolean
      }
      user_can_access_group_chat: {
        Args: { conversation_id_param: string }
        Returns: boolean
      }
      user_can_view_profile: {
        Args: { target_user_id: string }
        Returns: boolean
      }
      user_has_created_events: {
        Args: { user_id_param: string }
        Returns: boolean
      }
      user_has_stripe_connect: {
        Args: { user_id_param: string }
        Returns: boolean
      }
      validate_sensitive_operation: {
        Args: { operation_type: string }
        Returns: boolean
      }
    }
    Enums: {
      event_type:
        | "gruppo_studio"
        | "aperitivo"
        | "party"
        | "tour_visita"
        | "passeggiata"
        | "sport_allenamento"
        | "workshop_laboratorio"
        | "conferenza_talk"
        | "proiezione_film"
        | "gioco_tavolo"
        | "musica_concerto"
        | "networking"
        | "volontariato"
        | "altro"
      publish_status:
        | "DRAFT"
        | "PENDING_APPROVAL"
        | "APPROVED"
        | "REJECTED"
        | "PUBLIC"
        | "CANCELLED"
        | "ARCHIVED"
      user_type: "student" | "activity" | "tutor" | "official"
      venue_mode: "activity" | "manual" | "online"
    }
    CompositeTypes: {
      http_header: {
        field: string | null
        value: string | null
      }
      http_request: {
        method: unknown | null
        uri: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content_type: string | null
        content: string | null
      }
      http_response: {
        status: number | null
        content_type: string | null
        headers: Database["public"]["CompositeTypes"]["http_header"][] | null
        content: string | null
      }
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      event_type: [
        "gruppo_studio",
        "aperitivo",
        "party",
        "tour_visita",
        "passeggiata",
        "sport_allenamento",
        "workshop_laboratorio",
        "conferenza_talk",
        "proiezione_film",
        "gioco_tavolo",
        "musica_concerto",
        "networking",
        "volontariato",
        "altro",
      ],
      publish_status: [
        "DRAFT",
        "PENDING_APPROVAL",
        "APPROVED",
        "REJECTED",
        "PUBLIC",
        "CANCELLED",
        "ARCHIVED",
      ],
      user_type: ["student", "activity", "tutor", "official"],
      venue_mode: ["activity", "manual", "online"],
    },
  },
} as const
