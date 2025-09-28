-- Add function to upsert direct conversation (create if not exists, return if exists)
CREATE OR REPLACE FUNCTION public.upsert_direct_conversation(other_user_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  conversation_id UUID;
  current_user_id UUID;
  local_user1_id UUID;
  local_user2_id UUID;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RAISE EXCEPTION 'User not authenticated';
  END IF;
  
  IF current_user_id = other_user_id THEN
    RAISE EXCEPTION 'Cannot create conversation with yourself';
  END IF;
  
  -- Check if other user is blocked or has blocked current user
  IF EXISTS (
    SELECT 1 FROM public.user_blocks 
    WHERE (blocker_id = current_user_id AND blocked_id = other_user_id)
       OR (blocker_id = other_user_id AND blocked_id = current_user_id)
  ) THEN
    RAISE EXCEPTION 'Cannot create conversation: user is blocked';
  END IF;
  
  -- Ensure user1_id < user2_id for consistency
  IF current_user_id < other_user_id THEN
    local_user1_id := current_user_id;
    local_user2_id := other_user_id;
  ELSE
    local_user1_id := other_user_id;
    local_user2_id := current_user_id;
  END IF;
  
  -- Try to get existing conversation
  SELECT id INTO conversation_id
  FROM public.conversations
  WHERE conversations.user1_id = local_user1_id 
    AND conversations.user2_id = local_user2_id
    AND conversations.conversation_type = 'direct';
  
  -- Create new conversation if not exists
  IF conversation_id IS NULL THEN
    INSERT INTO public.conversations (user1_id, user2_id, conversation_type)
    VALUES (local_user1_id, local_user2_id, 'direct')
    RETURNING id INTO conversation_id;
    
    -- Ensure both users see this conversation in their list
    -- by making it visible for both
    INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden)
    VALUES 
      (current_user_id, conversation_id, false),
      (other_user_id, conversation_id, false)
    ON CONFLICT (user_id, conversation_id) 
    DO UPDATE SET is_hidden = false, hidden_at = NULL;
  ELSE
    -- If conversation exists, make sure it's visible for both users
    INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden)
    VALUES 
      (current_user_id, conversation_id, false),
      (other_user_id, conversation_id, false)
    ON CONFLICT (user_id, conversation_id) 
    DO UPDATE SET is_hidden = false, hidden_at = NULL;
  END IF;
  
  RETURN conversation_id;
END;
$function$;