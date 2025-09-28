-- Add organizer to the group chat for event 97f99752-98ea-48b0-ae55-bbcba2cb18a1
INSERT INTO group_chat_participants (conversation_id, user_id) 
VALUES ('7bf5b610-ecbc-4db4-9dde-8d85308ac869', '0fd7750d-0472-44ba-9cdf-a7f636bc52fe')
ON CONFLICT (conversation_id, user_id) DO NOTHING;

-- Add approved participants to the group chat
INSERT INTO group_chat_participants (conversation_id, user_id)
SELECT '7bf5b610-ecbc-4db4-9dde-8d85308ac869', ep.user_id
FROM event_participants ep
WHERE ep.event_id = '97f99752-98ea-48b0-ae55-bbcba2cb18a1' 
AND ep.status = 'approved'
ON CONFLICT (conversation_id, user_id) DO NOTHING;