-- Create table to track read messages
CREATE TABLE IF NOT EXISTS public.message_reads (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL,
  user_id UUID NOT NULL,
  read_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(message_id, user_id)
);

-- Enable RLS on message_reads
ALTER TABLE public.message_reads ENABLE ROW LEVEL SECURITY;

-- Create policies for message_reads
CREATE POLICY "Users can create their own message reads"
ON public.message_reads
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view their own message reads"
ON public.message_reads
FOR SELECT
USING (auth.uid() = user_id);

-- Update the get_user_conversations function to calculate unread count correctly
CREATE OR REPLACE FUNCTION public.get_user_conversations()
RETURNS TABLE(
  conversation_id UUID,
  other_user_id UUID,
  other_user_display_name TEXT,
  other_user_avatar_url TEXT,
  last_message_content TEXT,
  last_message_sender_id UUID,
  last_message_created_at TIMESTAMP WITH TIME ZONE,
  unread_count BIGINT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH user_conversations AS (
    SELECT 
      c.id,
      CASE 
        WHEN c.user1_id = auth.uid() THEN c.user2_id
        ELSE c.user1_id
      END as other_user_id,
      c.last_message_at,
      c.created_at
    FROM public.conversations c
    WHERE c.user1_id = auth.uid() OR c.user2_id = auth.uid()
  ),
  last_messages AS (
    SELECT DISTINCT ON (m.conversation_id)
      m.conversation_id,
      m.content,
      m.sender_id,
      m.created_at
    FROM public.messages m
    INNER JOIN user_conversations uc ON m.conversation_id = uc.id
    ORDER BY m.conversation_id, m.created_at DESC
  ),
  unread_counts AS (
    SELECT 
      m.conversation_id,
      COUNT(*) as unread_count
    FROM public.messages m
    INNER JOIN user_conversations uc ON m.conversation_id = uc.id
    LEFT JOIN public.message_reads mr ON m.id = mr.message_id AND mr.user_id = auth.uid()
    WHERE m.sender_id != auth.uid()
    AND mr.id IS NULL -- Message not read yet
    GROUP BY m.conversation_id
  )
  SELECT 
    uc.id as conversation_id,
    uc.other_user_id,
    p.display_name as other_user_display_name,
    p.avatar_url as other_user_avatar_url,
    COALESCE(lm.content, '') as last_message_content,
    lm.sender_id as last_message_sender_id,
    COALESCE(lm.created_at, uc.created_at) as last_message_created_at,
    COALESCE(unc.unread_count, 0) as unread_count
  FROM user_conversations uc
  LEFT JOIN public.profiles p ON p.user_id = uc.other_user_id
  LEFT JOIN last_messages lm ON lm.conversation_id = uc.id
  LEFT JOIN unread_counts unc ON unc.conversation_id = uc.id
  ORDER BY COALESCE(lm.created_at, uc.created_at) DESC;
$$;

-- Create function to mark messages as read
CREATE OR REPLACE FUNCTION public.mark_messages_as_read(conversation_id_param UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Insert read records for all unread messages from others in this conversation
  INSERT INTO public.message_reads (message_id, user_id)
  SELECT m.id, auth.uid()
  FROM public.messages m
  LEFT JOIN public.message_reads mr ON m.id = mr.message_id AND mr.user_id = auth.uid()
  WHERE m.conversation_id = conversation_id_param
  AND m.sender_id != auth.uid()
  AND mr.id IS NULL
  ON CONFLICT (message_id, user_id) DO NOTHING;
END;
$$;