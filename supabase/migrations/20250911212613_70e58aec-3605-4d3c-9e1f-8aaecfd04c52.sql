-- Inserisce il profilo ufficiale UniCircle
-- Prima creo un utente fittizio nella tabella auth (questo sarà fatto solo se non esiste già)
DO $$
DECLARE
    unicircle_user_id UUID;
BEGIN
    -- Genera un UUID deterministico per UniCircle
    unicircle_user_id := '00000000-0000-0000-0000-000000000001';
    
    -- Inserisci il profilo UniCircle (la foreign key user_id non viene verificata se l'utente non esiste in auth)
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
        followers_count,
        created_at,
        updated_at
    ) VALUES (
        unicircle_user_id,
        'official',
        'UniCircle',
        'unicircle',
        'La community universitaria che connette studenti, attività e tutor a Milano. Eventi, networking e collaborazioni in un''unica piattaforma.',
        true,
        true,
        true,
        '/src/assets/unicircle-logo.png',
        0,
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
        avatar_url = EXCLUDED.avatar_url,
        updated_at = now();
END $$;