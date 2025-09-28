import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Create Supabase admin client for privileged operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false
        }
      }
    )

    // Create regular client for user operations
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    )

    // Verify user is authenticated
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      console.error('Authentication error:', authError)
      return new Response(
        JSON.stringify({ error: 'Non autenticato' }),
        { 
          status: 401, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      )
    }

    const userId = user.id;
    console.log(`Starting account deletion for user: ${userId}`)

    // Step 1: Handle events - both as creator and as activity
    console.log('Handling user events...')
    
    // Cancel events created by the user
    const { error: eventsError } = await supabaseAdmin
      .from('events')
      .update({ 
        event_status: 'cancelled',
        cancellation_reason: 'Account eliminato dall\'organizzatore',
        cancelled_at: new Date().toISOString()
      })
      .eq('user_id', userId)

    if (eventsError) {
      console.error('Error cancelling events:', eventsError)
    }
    
    // Remove activity reference from events (set activity_id to NULL)
    console.log('Removing activity references from events...')
    const { error: activityEventsError } = await supabaseAdmin
      .from('events')
      .update({ 
        activity_id: null,
        activity_name: null,
        activity_address: null,
        activity_lat: null,
        activity_lng: null
      })
      .eq('activity_id', userId)

    if (activityEventsError) {
      console.error('Error removing activity references:', activityEventsError)
    }

    // Step 2: Remove user from all event participations
    console.log('Removing event participations...')
    const { error: participationsError } = await supabaseAdmin
      .from('event_participants')
      .delete()
      .eq('user_id', userId)

    if (participationsError) {
      console.error('Error removing participations:', participationsError)
    }

    // Step 3: Remove from all group chats
    console.log('Removing from group chats...')
    const { error: groupChatsError } = await supabaseAdmin
      .from('group_chat_participants')
      .delete()
      .eq('user_id', userId)

    if (groupChatsError) {
      console.error('Error removing from group chats:', groupChatsError)
    }

    // Step 4: Anonymize messages (set sender info to "Account eliminato")
    console.log('Anonymizing messages...')
    const { error: messagesError } = await supabaseAdmin
      .from('messages')
      .update({ 
        content: '[Messaggio da account eliminato]',
        is_deleted: true,
        deleted_at: new Date().toISOString(),
        deleted_by: userId
      })
      .eq('sender_id', userId)

    if (messagesError) {
      console.error('Error anonymizing messages:', messagesError)
    }

    // Step 5: Remove all friendships
    console.log('Removing friendships...')
    const { error: friendshipsError } = await supabaseAdmin
      .from('friendships')
      .delete()
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)

    if (friendshipsError) {
      console.error('Error removing friendships:', friendshipsError)
    }

    // Step 6: Remove user followers
    console.log('Removing user follows...')
    const { error: followersError } = await supabaseAdmin
      .from('user_followers')
      .delete()
      .or(`user_id.eq.${userId},activity_user_id.eq.${userId}`)

    if (followersError) {
      console.error('Error removing followers:', followersError)
    }

    // Step 7: Deactivate tutor profile
    console.log('Deactivating tutor profile...')
    const { error: tutorError } = await supabaseAdmin
      .from('tutor_payments')
      .delete()
      .eq('user_id', userId)

    if (tutorError) {
      console.error('Error removing tutor payments:', tutorError)
    }

    // Remove tutor pricing and availability
    const { error: pricingError } = await supabaseAdmin
      .from('tutor_pricing')
      .delete()
      .eq('user_id', userId)

    const { error: availabilityError } = await supabaseAdmin
      .from('tutor_availability')
      .delete()
      .eq('user_id', userId)

    if (pricingError) console.error('Error removing tutor pricing:', pricingError)
    if (availabilityError) console.error('Error removing tutor availability:', availabilityError)

    // Step 8: Remove bookings
    console.log('Removing bookings...')
    const { error: bookingsError } = await supabaseAdmin
      .from('bookings')
      .delete()
      .or(`student_id.eq.${userId},tutor_id.eq.${userId}`)

    if (bookingsError) {
      console.error('Error removing bookings:', bookingsError)
    }

    // Step 9: Remove notifications
    console.log('Removing notifications...')
    const { error: notificationsError } = await supabaseAdmin
      .from('notifications')
      .delete()
      .eq('user_id', userId)

    if (notificationsError) {
      console.error('Error removing notifications:', notificationsError)
    }

    // Step 10: Remove user blocks
    console.log('Removing user blocks...')
    const { error: blocksError } = await supabaseAdmin
      .from('user_blocks')
      .delete()
      .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`)

    if (blocksError) {
      console.error('Error removing blocks:', blocksError)
    }

    // Step 11: Remove chat visibility preferences
    console.log('Removing chat visibility...')
    const { error: visibilityError } = await supabaseAdmin
      .from('user_chat_visibility')
      .delete()
      .eq('user_id', userId)

    if (visibilityError) {
      console.error('Error removing chat visibility:', visibilityError)
    }

    // Step 12: Remove message reads
    console.log('Removing message reads...')
    const { error: readsError } = await supabaseAdmin
      .from('message_reads')
      .delete()
      .eq('user_id', userId)

    if (readsError) {
      console.error('Error removing message reads:', readsError)
    }

    // Step 13: Remove chat moderators
    console.log('Removing chat moderator roles...')
    const { error: moderatorsError } = await supabaseAdmin
      .from('chat_moderators')
      .delete()
      .or(`user_id.eq.${userId},granted_by.eq.${userId}`)

    if (moderatorsError) {
      console.error('Error removing moderators:', moderatorsError)
    }

    // Step 14: Remove any remaining conversations where user is involved
    console.log('Removing conversations...')
    const { error: conversationsError } = await supabaseAdmin
      .from('conversations')
      .delete()
      .or(`user1_id.eq.${userId},user2_id.eq.${userId},created_by.eq.${userId}`)

    if (conversationsError) {
      console.error('Error removing conversations:', conversationsError)
    }

    // Step 15: Handle any remaining foreign key constraints specifically
    console.log('Handling remaining foreign key constraints...')
    
    // Remove ALL references to this user from events table
    const { error: cleanEventsError } = await supabaseAdmin
      .from('events')
      .delete()
      .or(`user_id.eq.${userId},activity_id.eq.${userId},requested_by.eq.${userId},approved_by.eq.${userId}`)

    if (cleanEventsError) {
      console.error('Error cleaning events:', cleanEventsError)
      
      // If deletion fails, try nullifying the references
      console.log('Trying to nullify event references...')
      const { error: nullifyError } = await supabaseAdmin
        .from('events')
        .update({ 
          activity_id: null,
          activity_name: null,
          activity_address: null,
          activity_lat: null,
          activity_lng: null,
          event_status: 'cancelled',
          cancellation_reason: 'Account organizzatore eliminato',
          cancelled_at: new Date().toISOString()
        })
        .or(`user_id.eq.${userId},activity_id.eq.${userId},requested_by.eq.${userId},approved_by.eq.${userId}`)
        
      if (nullifyError) {
        console.error('Error nullifying events:', nullifyError)
      }
    }

    // Step 16: Final check - get user's profile to ensure it exists before deletion
    console.log('Final check - verifying user profile exists...')
    const { data: profileCheck, error: profileCheckError } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('user_id', userId)
      .single()

    if (profileCheckError && profileCheckError.code !== 'PGRST116') {
      console.error('Error checking profile:', profileCheckError)
    }

    // Step 17: Remove user profile with better error handling
    if (profileCheck) {
      console.log('Removing user profile...')
      
      // Try multiple approaches to remove the profile
      let profileError = null;
      
      // First attempt: direct delete
      const { error: directDeleteError } = await supabaseAdmin
        .from('profiles')
        .delete()
        .eq('user_id', userId)

      if (directDeleteError) {
        console.error('Direct delete failed:', directDeleteError)
        profileError = directDeleteError;
        
        // Second attempt: anonymize profile data instead of invalid enum
        console.log('Trying alternative: anonymizing profile data...')
        const { error: anonymizeError } = await supabaseAdmin
          .from('profiles')
          .update({
            display_name: '[Account eliminato]',
            activity_name: '[Eliminato]',
            bio: null,
            avatar_url: null,
            activity_description: null,
            contact_email: null,
            contact_phone: null,
            website: null,
            social_links: null,
            full_address: null,
            address_coordinates: null,
            updated_at: new Date().toISOString()
          })
          .eq('user_id', userId)
          
        if (anonymizeError) {
          console.error('Anonymize also failed:', anonymizeError)
          return new Response(
            JSON.stringify({ 
              error: 'Impossibile eliminare completamente il profilo. Contatta il supporto.',
              details: {
                direct_delete: directDeleteError,
                anonymize: anonymizeError
              }
            }),
            { 
              status: 500, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        } else {
          console.log('Profile anonymized successfully')
        }
      } else {
        console.log('Profile deleted successfully')
      }
    }

    // Step 17: Wait a moment to ensure all database operations are completed
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Step 18: Final verification - check for any remaining data
    console.log('Final verification - checking for remaining dependencies...')
    try {
      // Check if there are any remaining records that might block user deletion
      const checkTables = [
        'events', 'event_participants', 'profiles', 'messages', 
        'friendships', 'notifications', 'bookings', 'tutor_payments'
      ]
      
      for (const table of checkTables) {
        const { data: remainingData } = await supabaseAdmin
          .from(table)
          .select('id')
          .or(table === 'messages' ? `sender_id.eq.${userId}` : 
              table === 'friendships' ? `requester_id.eq.${userId},addressee_id.eq.${userId}` :
              `user_id.eq.${userId}`)
          .limit(1)
        
        if (remainingData && remainingData.length > 0) {
          console.log(`Warning: Found remaining data in ${table}:`, remainingData)
        }
      }
    } catch (verificationError) {
      console.error('Error during verification:', verificationError)
    }

    // Step 19: Delete user from auth (this must be last)
    console.log('Attempting to delete user from auth...')
    
    // Try disabling the user first to check for dependencies
    try {
      const { error: disableError } = await supabaseAdmin.auth.admin.updateUserById(userId, { 
        email_confirm: false,
        banned_until: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString() // Ban for 1 year
      })
      
      if (disableError) {
        console.error('Error disabling user before deletion:', disableError)
      } else {
        console.log('User disabled successfully, proceeding with deletion...')
      }
    } catch (disableErr) {
      console.error('Failed to disable user:', disableErr)
    }

    // Now attempt deletion
    const { error: deleteUserError } = await supabaseAdmin.auth.admin.deleteUser(userId)
    
    if (deleteUserError) {
      console.error('Detailed error deleting user:', {
        message: deleteUserError.message,
        status: deleteUserError.status,
        code: deleteUserError.code,
        details: deleteUserError
      })
      
      // Try alternative approach - just disable the user if deletion fails
      console.log('Deletion failed, attempting to permanently disable user instead...')
      try {
        const { error: permanentDisableError } = await supabaseAdmin.auth.admin.updateUserById(userId, {
          email_confirm: false,
          banned_until: '2099-12-31T23:59:59.999Z', // Effectively permanent
          user_metadata: {
            account_deleted: true,
            deleted_at: new Date().toISOString()
          }
        })
        
        if (permanentDisableError) {
          console.error('Failed to disable user permanently:', permanentDisableError)
          return new Response(
            JSON.stringify({ 
              error: 'Impossibile eliminare l\'account. Per favore contatta il supporto.',
              details: 'AUTH_DELETE_FAILED'
            }),
            { 
              status: 500, 
              headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
            }
          )
        }
        
        console.log('User permanently disabled as fallback')
        return new Response(
          JSON.stringify({ 
            success: true, 
            message: 'Account disabilitato permanentemente (eliminazione parziale completata)' 
          }),
          { 
            status: 200, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
        
      } catch (fallbackError) {
        console.error('Fallback disable also failed:', fallbackError)
        return new Response(
          JSON.stringify({ 
            error: 'Errore critico nell\'eliminazione dell\'account. Contatta il supporto immediamente.',
            details: 'AUTH_DISABLE_FAILED'
          }),
          { 
            status: 500, 
            headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
          }
        )
      }
    }

    console.log(`Account deletion completed for user: ${userId}`)

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Account eliminato con successo' 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Unexpected error during account deletion:', error)
    return new Response(
      JSON.stringify({ 
        error: 'Errore interno del server durante l\'eliminazione dell\'account' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})