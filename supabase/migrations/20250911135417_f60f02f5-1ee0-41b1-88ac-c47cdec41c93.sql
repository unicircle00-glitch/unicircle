-- First, let's check what triggers exist on the events table
SELECT trigger_name, event_manipulation, action_statement 
FROM information_schema.triggers 
WHERE event_object_table = 'events';

-- Remove the problematic trigger if it exists
DROP TRIGGER IF EXISTS create_event_group_chat_on_create ON public.events;

-- Update the conversations table to allow null values for user1_id and user2_id when it's a group chat
ALTER TABLE public.conversations 
  ALTER COLUMN user1_id DROP NOT NULL,
  ALTER COLUMN user2_id DROP NOT NULL;

-- Add a constraint to ensure that for direct conversations, both user1_id and user2_id are present
-- And for group conversations, they can be null
ALTER TABLE public.conversations 
  ADD CONSTRAINT check_conversation_users 
  CHECK (
    (conversation_type = 'direct' AND user1_id IS NOT NULL AND user2_id IS NOT NULL) OR
    (conversation_type = 'group' AND user1_id IS NULL AND user2_id IS NULL)
  );