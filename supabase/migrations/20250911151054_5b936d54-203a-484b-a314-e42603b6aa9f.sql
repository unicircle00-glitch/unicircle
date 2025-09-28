-- Enable realtime on friendships table
ALTER TABLE public.friendships REPLICA IDENTITY FULL;
ALTER publication supabase_realtime ADD TABLE public.friendships;

-- Enable realtime on notifications table
ALTER TABLE public.notifications REPLICA IDENTITY FULL;  
ALTER publication supabase_realtime ADD TABLE public.notifications;