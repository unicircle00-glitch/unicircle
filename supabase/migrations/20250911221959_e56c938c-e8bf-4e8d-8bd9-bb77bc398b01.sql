-- Create a sample official profile (UniCircle)
DO $$
DECLARE
    unicircle_user_id UUID := 'f47ac10b-58cc-4372-a567-0e02b2c3d479'; -- Sample UUID for UniCircle
BEGIN
    -- Insert or update the official profile
    INSERT INTO public.profiles (
        user_id,
        user_type,
        display_name,
        nickname,
        bio,
        is_official,
        is_verified,
        can_send_global_notifications,
        avatar_url,
        website,
        created_at,
        updated_at
    ) VALUES (
        unicircle_user_id,
        'official',
        'UniCircle',
        'unicircle',
        'La piattaforma ufficiale per connettere studenti, attività e tutor universitari. Scopri eventi, trova amici e accedi a servizi di tutoraggio di qualità.',
        true,
        true,
        true,
        null,
        'https://unicircle.com',
        now(),
        now()
    ) ON CONFLICT (user_id) DO UPDATE SET
        user_type = EXCLUDED.user_type,
        display_name = EXCLUDED.display_name,
        nickname = EXCLUDED.nickname,
        bio = EXCLUDED.bio,
        is_official = EXCLUDED.is_official,
        is_verified = EXCLUDED.is_verified,
        can_send_global_notifications = EXCLUDED.can_send_global_notifications,
        website = EXCLUDED.website,
        updated_at = now();

    -- Create sample official announcements
    INSERT INTO public.official_announcements (
        user_id,
        title,
        message,
        announcement_type,
        link_url,
        link_title,
        created_at,
        updated_at
    ) VALUES 
    (
        unicircle_user_id,
        'Benvenuti in UniCircle!',
        'Siamo entusiasti di presentarvi UniCircle, la nuova piattaforma che connette studenti, attività universitarie e tutor. Esplorate tutte le funzionalità disponibili e iniziate a costruire la vostra rete universitaria!',
        'welcome',
        'https://unicircle.com/guida',
        'Scopri come iniziare',
        now() - interval '2 days',
        now() - interval '2 days'
    ),
    (
        unicircle_user_id,
        'Nuove Funzionalità: Profili Ufficiali',
        'Abbiamo introdotto i profili ufficiali verificati! Ora università, organizzazioni studentesche e altri enti possono avere profili verificati con badge ufficiale e la possibilità di pubblicare comunicazioni dedicate.',
        'feature',
        null,
        null,
        now() - interval '1 day',
        now() - interval '1 day'
    ),
    (
        unicircle_user_id,
        'Sistema di Notifiche Migliorato',
        'Il nostro sistema di notifiche è stato potenziato! Ora riceverete aggiornamenti in tempo reale per eventi, messaggi e comunicazioni ufficiali. Personalizzate le vostre preferenze nelle impostazioni.',
        'update',
        'https://unicircle.com/notifiche',
        'Gestisci notifiche',
        now() - interval '6 hours',
        now() - interval '6 hours'
    ) ON CONFLICT DO NOTHING;
    
END $$;