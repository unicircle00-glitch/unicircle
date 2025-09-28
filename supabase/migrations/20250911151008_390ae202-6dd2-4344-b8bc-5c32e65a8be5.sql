-- Ensure only one active friendship (pending or accepted) per unordered user pair
CREATE UNIQUE INDEX IF NOT EXISTS ux_friendships_pair_active
ON public.friendships ((LEAST(requester_id, addressee_id)), (GREATEST(requester_id, addressee_id)))
WHERE status IN ('pending','accepted');