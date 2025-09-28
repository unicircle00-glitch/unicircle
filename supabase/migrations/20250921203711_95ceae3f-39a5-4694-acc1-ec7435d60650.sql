-- Create moderation cache table for deduplication
CREATE TABLE public.moderation_cache (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  content_hash VARCHAR(64) NOT NULL UNIQUE, -- SHA-256 hash of content
  content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('text', 'image')),
  context VARCHAR(50) NOT NULL,
  is_blocked BOOLEAN NOT NULL,
  block_reason TEXT,
  block_categories JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE DEFAULT (now() + INTERVAL '24 hours') NOT NULL
);

-- Create index for fast lookups
CREATE INDEX idx_moderation_cache_hash ON public.moderation_cache (content_hash);
CREATE INDEX idx_moderation_cache_expires ON public.moderation_cache (expires_at);

-- Create rate limiting logs table
CREATE TABLE public.rate_limit_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  ip_address INET,
  endpoint VARCHAR(50) NOT NULL,
  attempt_count INTEGER DEFAULT 1,
  status_code INTEGER,
  retry_attempt INTEGER DEFAULT 0,
  wait_time_ms INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL
);

-- Create indexes for rate limiting queries
CREATE INDEX idx_rate_limit_logs_user_time ON public.rate_limit_logs (user_id, created_at);
CREATE INDEX idx_rate_limit_logs_ip_time ON public.rate_limit_logs (ip_address, created_at);

-- Create function to cleanup expired cache entries
CREATE OR REPLACE FUNCTION cleanup_moderation_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM public.moderation_cache WHERE expires_at < now();
END;
$$ LANGUAGE plpgsql;

-- Enable RLS on new tables
ALTER TABLE public.moderation_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rate_limit_logs ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for moderation_cache (internal use only)
CREATE POLICY "Service role can manage moderation cache" 
ON public.moderation_cache 
FOR ALL 
USING (false) -- No user access, only service role
WITH CHECK (false);

-- Create RLS policies for rate_limit_logs (internal use only)
CREATE POLICY "Service role can manage rate limit logs" 
ON public.rate_limit_logs 
FOR ALL 
USING (false) -- No user access, only service role
WITH CHECK (false);