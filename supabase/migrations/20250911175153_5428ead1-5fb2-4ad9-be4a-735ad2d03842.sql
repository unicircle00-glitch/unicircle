-- Fix foreign key relationship between group_chat_participants and profiles
ALTER TABLE public.group_chat_participants 
ADD CONSTRAINT group_chat_participants_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;