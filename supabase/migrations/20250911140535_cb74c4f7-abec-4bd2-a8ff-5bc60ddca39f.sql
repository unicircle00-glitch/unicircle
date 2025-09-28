-- Fix infinite recursion in group_chat_participants policies by creating security definer function
CREATE OR REPLACE FUNCTION public.user_can_access_group_chat(conversation_id_param UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Check if user is a participant in this group chat
  RETURN EXISTS (
    SELECT 1 FROM public.group_chat_participants gcp
    WHERE gcp.conversation_id = conversation_id_param 
    AND gcp.user_id = auth.uid()
  );
END;
$$;

-- Drop ALL existing policies for group_chat_participants
DROP POLICY IF EXISTS "Users can view participants in their group chats" ON public.group_chat_participants;
DROP POLICY IF EXISTS "Event organizers can manage participants" ON public.group_chat_participants;

-- Drop ALL existing policies for messages
DROP POLICY IF EXISTS "Users can view messages in direct conversations" ON public.messages;
DROP POLICY IF EXISTS "Users can send messages in their conversations" ON public.messages;

-- Create new policies for group_chat_participants using the security definer function
CREATE POLICY "Users can view participants in their group chats" 
ON public.group_chat_participants 
FOR SELECT 
USING (public.user_can_access_group_chat(conversation_id));

CREATE POLICY "Event organizers can manage participants" 
ON public.group_chat_participants 
FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM public.conversations c
    JOIN public.events e ON c.event_id = e.id
    WHERE c.id = conversation_id AND e.user_id = auth.uid()
  )
);

-- Create new policies for messages using the security definer function
CREATE POLICY "Users can view messages in direct conversations" 
ON public.messages 
FOR SELECT 
USING (
  (EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id 
    AND c.conversation_type = 'direct'
    AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
  )) 
  OR 
  (EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = conversation_id 
    AND c.conversation_type = 'group'
    AND public.user_can_access_group_chat(c.id)
  ))
);

CREATE POLICY "Users can send messages in their conversations" 
ON public.messages 
FOR INSERT 
WITH CHECK (
  auth.uid() = sender_id 
  AND (
    (EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id 
      AND c.conversation_type = 'direct'
      AND (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    )) 
    OR 
    (EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id 
      AND c.conversation_type = 'group'
      AND c.is_active = true
      AND public.user_can_access_group_chat(c.id)
      AND NOT EXISTS (
        SELECT 1 FROM public.group_chat_participants gcp
        WHERE gcp.conversation_id = c.id 
        AND gcp.user_id = auth.uid()
        AND (gcp.is_muted = true OR (gcp.muted_until IS NOT NULL AND gcp.muted_until > now()))
      )
    ))
  )
);