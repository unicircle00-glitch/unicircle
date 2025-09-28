-- Create missing get_user_conversations function
CREATE OR REPLACE FUNCTION public.get_user_conversations()
 RETURNS TABLE(
   conversation_id uuid,
   other_user_id uuid,
   other_user_display_name text,
   other_user_avatar_url text,
   last_message_content text,
   last_message_sender_id uuid,
   last_message_created_at timestamp with time zone,
   unread_count bigint,
   conversation_type text,
   title text,
   event_id uuid,
   is_active boolean
 )
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH user_conversations AS (
    -- Direct conversations where user is participant
    SELECT 
      c.id as conversation_id,
      CASE 
        WHEN c.user1_id = auth.uid() THEN c.user2_id
        ELSE c.user1_id
      END as other_user_id,
      c.conversation_type,
      c.title,
      c.event_id,
      c.is_active,
      c.last_message_at,
      c.created_at
    FROM public.conversations c
    WHERE c.conversation_type = 'direct'
    AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    AND c.is_active = true
    
    UNION ALL
    
    -- Group conversations where user is participant
    SELECT 
      c.id as conversation_id,
      NULL as other_user_id,
      c.conversation_type,
      c.title,
      c.event_id,
      c.is_active,
      c.last_message_at,
      c.created_at
    FROM public.conversations c
    JOIN public.group_chat_participants gcp ON c.id = gcp.conversation_id
    WHERE c.conversation_type = 'group'
    AND gcp.user_id = auth.uid()
    AND c.is_active = true
  ),
  conversation_last_messages AS (
    SELECT DISTINCT ON (m.conversation_id)
      m.conversation_id,
      m.content as last_message_content,
      m.sender_id as last_message_sender_id,
      m.created_at as last_message_created_at
    FROM public.messages m
    WHERE m.conversation_id IN (SELECT conversation_id FROM user_conversations)
    AND m.is_deleted = false
    ORDER BY m.conversation_id, m.created_at DESC
  ),
  unread_counts AS (
    SELECT 
      m.conversation_id,
      COUNT(m.id) as unread_count
    FROM public.messages m
    LEFT JOIN public.message_reads mr ON m.id = mr.message_id AND mr.user_id = auth.uid()
    WHERE m.conversation_id IN (SELECT conversation_id FROM user_conversations)
    AND m.sender_id != auth.uid()
    AND mr.id IS NULL
    AND m.is_deleted = false
    GROUP BY m.conversation_id
  ),
  conversation_visibility AS (
    SELECT 
      conversation_id,
      is_hidden
    FROM public.user_chat_visibility
    WHERE user_id = auth.uid()
  )
  SELECT 
    uc.conversation_id,
    uc.other_user_id,
    CASE 
      WHEN uc.conversation_type = 'direct' THEN 
        COALESCE(p.display_name, p.nickname, 'User')
      ELSE uc.title
    END as other_user_display_name,
    CASE 
      WHEN uc.conversation_type = 'direct' THEN p.avatar_url
      ELSE NULL
    END as other_user_avatar_url,
    COALESCE(clm.last_message_content, '') as last_message_content,
    clm.last_message_sender_id,
    COALESCE(clm.last_message_created_at, uc.last_message_at, uc.created_at) as last_message_created_at,
    COALESCE(uc_count.unread_count, 0) as unread_count,
    uc.conversation_type,
    uc.title,
    uc.event_id,
    uc.is_active
  FROM user_conversations uc
  LEFT JOIN public.profiles p ON uc.other_user_id = p.user_id
  LEFT JOIN conversation_last_messages clm ON uc.conversation_id = clm.conversation_id
  LEFT JOIN unread_counts uc_count ON uc.conversation_id = uc_count.conversation_id
  LEFT JOIN conversation_visibility cv ON uc.conversation_id = cv.conversation_id
  WHERE COALESCE(cv.is_hidden, false) = false
  ORDER BY COALESCE(clm.last_message_created_at, uc.last_message_at, uc.created_at) DESC;
$function$;

-- Create missing upsert_direct_conversation function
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
  WHERE user1_id = local_user1_id 
    AND user2_id = local_user2_id
    AND conversation_type = 'direct';
  
  -- Create new conversation if not exists
  IF conversation_id IS NULL THEN
    INSERT INTO public.conversations (user1_id, user2_id, conversation_type, is_active)
    VALUES (local_user1_id, local_user2_id, 'direct', true)
    RETURNING id INTO conversation_id;
  ELSE
    -- Ensure conversation is active
    UPDATE public.conversations 
    SET is_active = true, updated_at = now()
    WHERE id = conversation_id;
  END IF;
  
  RETURN conversation_id;
END;
$function$;