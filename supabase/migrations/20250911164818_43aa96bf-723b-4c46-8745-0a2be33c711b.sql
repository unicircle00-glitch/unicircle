-- Fix infinite recursion in conversations RLS policies

-- Drop ALL existing policies on conversations table
DROP POLICY IF EXISTS "Users can view group conversations they participate in" ON public.conversations;
DROP POLICY IF EXISTS "Users can view their own conversations" ON public.conversations;
DROP POLICY IF EXISTS "Users can create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Users can update their conversations" ON public.conversations;

-- Create security definer function to avoid recursion
CREATE OR REPLACE FUNCTION public.user_can_access_conversation(conversation_id_param uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_user_id uuid;
  conversation_rec record;
BEGIN
  current_user_id := auth.uid();
  
  IF current_user_id IS NULL THEN
    RETURN false;
  END IF;
  
  -- Get conversation details
  SELECT conversation_type, user1_id, user2_id INTO conversation_rec
  FROM public.conversations 
  WHERE id = conversation_id_param;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Check direct conversation access
  IF conversation_rec.conversation_type = 'direct' THEN
    RETURN (current_user_id = conversation_rec.user1_id OR current_user_id = conversation_rec.user2_id);
  END IF;
  
  -- Check group conversation access
  IF conversation_rec.conversation_type = 'group' THEN
    RETURN EXISTS (
      SELECT 1 FROM public.group_chat_participants 
      WHERE conversation_id = conversation_id_param 
      AND user_id = current_user_id
    );
  END IF;
  
  RETURN false;
END;
$$;

-- Create new policies using the security definer function
CREATE POLICY "Users can view accessible conversations" 
ON public.conversations 
FOR SELECT 
USING (public.user_can_access_conversation(id));

CREATE POLICY "Users can create conversations" 
ON public.conversations 
FOR INSERT 
WITH CHECK ((auth.uid() = user1_id) OR (auth.uid() = user2_id) OR (auth.uid() = created_by));

CREATE POLICY "Users can update their conversations" 
ON public.conversations 
FOR UPDATE 
USING (public.user_can_access_conversation(id));