-- Fix profile visibility for chat conversations
-- Drop the overly restrictive policies
DROP POLICY IF EXISTS "Block direct public access to profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow access via security definer functions" ON public.profiles;

-- Create a more appropriate policy that allows viewing profiles in conversations
CREATE POLICY "Users can view profiles in their conversations" 
ON public.profiles 
FOR SELECT 
USING (
  auth.uid() = user_id 
  OR 
  EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE (c.user1_id = auth.uid() OR c.user2_id = auth.uid())
    AND (c.user1_id = profiles.user_id OR c.user2_id = profiles.user_id)
  )
  OR
  EXISTS (
    SELECT 1 FROM public.group_chat_participants gcp1
    JOIN public.group_chat_participants gcp2 ON gcp1.conversation_id = gcp2.conversation_id
    WHERE gcp1.user_id = auth.uid() AND gcp2.user_id = profiles.user_id
  )
);