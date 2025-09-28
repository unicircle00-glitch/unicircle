-- Trigger per creare notifiche automatiche quando arriva un nuovo messaggio
CREATE OR REPLACE FUNCTION public.handle_new_message_notification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  sender_profile RECORD;
  recipient_user_id UUID;
  conversation_record RECORD;
BEGIN
  -- Get conversation details
  SELECT * INTO conversation_record
  FROM public.conversations 
  WHERE id = NEW.conversation_id;
  
  -- Only create notifications for direct messages (not group chats)
  IF conversation_record.conversation_type = 'direct' THEN
    -- Determine recipient
    IF conversation_record.user1_id = NEW.sender_id THEN
      recipient_user_id := conversation_record.user2_id;
    ELSE
      recipient_user_id := conversation_record.user1_id;
    END IF;
    
    -- Get sender profile
    SELECT display_name, nickname INTO sender_profile
    FROM public.profiles 
    WHERE user_id = NEW.sender_id;
    
    -- Create notification for recipient
    INSERT INTO public.notifications (
      user_id, 
      type, 
      title, 
      message, 
      data
    )
    VALUES (
      recipient_user_id,
      'new_message',
      'Nuovo messaggio',
      format('💬 Nuovo messaggio da %s', COALESCE(sender_profile.display_name, sender_profile.nickname, 'Un utente')),
      jsonb_build_object(
        'conversation_id', NEW.conversation_id,
        'message_id', NEW.id,
        'sender_id', NEW.sender_id,
        'sender_name', COALESCE(sender_profile.display_name, sender_profile.nickname, 'Un utente')
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger for message notifications
DROP TRIGGER IF EXISTS on_message_inserted ON public.messages;
CREATE TRIGGER on_message_inserted
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_message_notification();

-- Improve the get_user_conversations function to handle unread counts better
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
STABLE
SECURITY DEFINER
SET search_path = 'public'
AS $$
  WITH user_direct_conversations AS (
    SELECT 
      c.id,
      CASE 
        WHEN c.user1_id = auth.uid() THEN c.user2_id
        ELSE c.user1_id
      END as other_user_id,
      c.last_message_at,
      c.created_at,
      c.conversation_type,
      c.title,
      c.event_id,
      c.is_active
    FROM public.conversations c
    LEFT JOIN public.user_chat_visibility ucv ON c.id = ucv.conversation_id AND ucv.user_id = auth.uid()
    WHERE c.conversation_type = 'direct'
    AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    AND (ucv.is_hidden IS NULL OR ucv.is_hidden = false)
  ),
  user_group_conversations AS (
    SELECT 
      c.id,
      NULL::uuid as other_user_id,
      c.last_message_at,
      c.created_at,
      c.conversation_type,
      c.title,
      c.event_id,
      c.is_active
    FROM public.conversations c
    INNER JOIN public.group_chat_participants gcp ON c.id = gcp.conversation_id
    LEFT JOIN public.user_chat_visibility ucv ON c.id = ucv.conversation_id AND ucv.user_id = auth.uid()
    WHERE c.conversation_type = 'group'
    AND gcp.user_id = auth.uid()
    AND (ucv.is_hidden IS NULL OR ucv.is_hidden = false)
  ),
  all_user_conversations AS (
    SELECT * FROM user_direct_conversations
    UNION ALL
    SELECT * FROM user_group_conversations
  ),
  last_messages AS (
    SELECT DISTINCT ON (m.conversation_id)
      m.conversation_id,
      m.content,
      m.sender_id,
      m.created_at
    FROM public.messages m
    INNER JOIN all_user_conversations uc ON m.conversation_id = uc.id
    WHERE m.is_deleted = false OR m.is_deleted IS NULL
    ORDER BY m.conversation_id, m.created_at DESC
  ),
  unread_counts AS (
    SELECT 
      m.conversation_id,
      COUNT(*) as unread_count
    FROM public.messages m
    INNER JOIN all_user_conversations uc ON m.conversation_id = uc.id
    LEFT JOIN public.message_reads mr ON m.id = mr.message_id AND mr.user_id = auth.uid()
    WHERE m.sender_id != auth.uid()
    AND mr.id IS NULL -- Message not read yet
    AND (m.is_deleted = false OR m.is_deleted IS NULL)
    GROUP BY m.conversation_id
  )
  SELECT 
    uc.id as conversation_id,
    uc.other_user_id,
    CASE 
      WHEN uc.conversation_type = 'group' THEN uc.title
      ELSE p.display_name
    END as other_user_display_name,
    CASE 
      WHEN uc.conversation_type = 'group' THEN NULL
      ELSE p.avatar_url
    END as other_user_avatar_url,
    COALESCE(lm.content, '') as last_message_content,
    lm.sender_id as last_message_sender_id,
    COALESCE(lm.created_at, uc.created_at) as last_message_created_at,
    COALESCE(unc.unread_count, 0) as unread_count,
    uc.conversation_type,
    uc.title,
    uc.event_id,
    COALESCE(uc.is_active, true) as is_active
  FROM all_user_conversations uc
  LEFT JOIN public.profiles p ON p.user_id = uc.other_user_id AND uc.conversation_type = 'direct'
  LEFT JOIN last_messages lm ON lm.conversation_id = uc.id
  LEFT JOIN unread_counts unc ON unc.conversation_id = uc.id
  ORDER BY COALESCE(lm.created_at, uc.created_at) DESC;
$$;

-- Ensure conversations are visible immediately when hidden chats receive new messages
CREATE OR REPLACE FUNCTION public.unhide_conversation_on_new_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
DECLARE
  conversation_record RECORD;
  recipient_user_id UUID;
BEGIN
  -- Get conversation details
  SELECT * INTO conversation_record
  FROM public.conversations 
  WHERE id = NEW.conversation_id;
  
  -- Only for direct messages
  IF conversation_record.conversation_type = 'direct' THEN
    -- Determine recipient
    IF conversation_record.user1_id = NEW.sender_id THEN
      recipient_user_id := conversation_record.user2_id;
    ELSE
      recipient_user_id := conversation_record.user1_id;
    END IF;
    
    -- Unhide conversation for recipient if it was hidden
    INSERT INTO public.user_chat_visibility (user_id, conversation_id, is_hidden)
    VALUES (recipient_user_id, NEW.conversation_id, false)
    ON CONFLICT (user_id, conversation_id) 
    DO UPDATE SET is_hidden = false, hidden_at = NULL;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create trigger to unhide conversations on new messages
DROP TRIGGER IF EXISTS on_message_unhide_conversation ON public.messages;
CREATE TRIGGER on_message_unhide_conversation
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.unhide_conversation_on_new_message();