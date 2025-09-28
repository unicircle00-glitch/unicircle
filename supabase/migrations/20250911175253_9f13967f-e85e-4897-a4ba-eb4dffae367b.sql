-- Correct the FK so PostgREST can infer relationship to profiles
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_schema = 'public' 
      AND table_name = 'group_chat_participants' 
      AND constraint_name = 'group_chat_participants_user_id_fkey'
  ) THEN
    ALTER TABLE public.group_chat_participants 
      DROP CONSTRAINT group_chat_participants_user_id_fkey;
  END IF;
END $$;

-- Add the proper FK to profiles.user_id (preferred for app-level relationships)
ALTER TABLE public.group_chat_participants 
ADD CONSTRAINT group_chat_participants_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;

-- Optional: ensure supporting index for performance (no-op if exists)
CREATE INDEX IF NOT EXISTS idx_gcp_conversation_id ON public.group_chat_participants(conversation_id);
CREATE INDEX IF NOT EXISTS idx_gcp_user_id ON public.group_chat_participants(user_id);