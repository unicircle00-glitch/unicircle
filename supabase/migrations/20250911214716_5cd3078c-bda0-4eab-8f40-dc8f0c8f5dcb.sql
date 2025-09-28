-- Aggiorna il profilo specifico per renderlo ufficiale
UPDATE public.profiles 
SET 
  user_type = 'official',
  is_official = true,
  is_verified = true,
  can_send_global_notifications = true,
  updated_at = now()
WHERE user_id = '95c09869-86c3-43b9-886f-70cba78323aa';

-- Verifica che l'aggiornamento sia andato a buon fine
SELECT user_id, display_name, user_type, is_official, is_verified, can_send_global_notifications
FROM public.profiles 
WHERE user_id = '95c09869-86c3-43b9-886f-70cba78323aa';