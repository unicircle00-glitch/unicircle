-- Fix RLS policy for group conversations access
-- Add policy to allow users to view group conversations they participate in

CREATE POLICY "Users can view group conversations they participate in" 
ON public.conversations 
FOR SELECT 
USING (
  conversation_type = 'group' 
  AND EXISTS (
    SELECT 1 FROM public.group_chat_participants gcp
    WHERE gcp.conversation_id = conversations.id 
    AND gcp.user_id = auth.uid()
  )
);