\set ON_ERROR_STOP on
-- Rehearsal only. The final rollback is intentional.
BEGIN ISOLATION LEVEL SERIALIZABLE;
SELECT id AS locked_owner FROM users WHERE id = :'owner'::uuid FOR UPDATE \gset
CREATE TEMP TABLE reset_nodes (id text PRIMARY KEY, kind text NOT NULL CHECK (kind IN ('world','experiment','boss','quest')));
INSERT INTO reset_nodes
SELECT entry->>'id', entry->>'kind'
FROM jsonb_array_elements(:'approved_nodes'::jsonb) entry;
WITH removed AS (
  DELETE FROM reward_events event USING reset_nodes node
  WHERE event.user_id = :'owner'::uuid AND event.source_id = node.id
  AND ((node.kind = 'experiment' AND event.reward_key IN
      ('medal:bronze:' || node.id, 'medal:silver:' || node.id, 'medal:gold:' || node.id))
    OR (node.kind IN ('boss','quest') AND event.reward_key = node.kind || ':' || node.id))
  RETURNING xp_delta
)
SELECT count(*) AS XP_events_removed, coalesce(sum(xp_delta),0) AS XP_removed FROM removed;
WITH removed AS (
  DELETE FROM medals medal USING reset_nodes node
  WHERE medal.user_id = :'owner'::uuid AND node.kind = 'experiment'
    AND medal.experiment_id = node.id RETURNING 1
)
SELECT count(*) AS medals_removed FROM removed;
WITH removed AS (
  DELETE FROM progress step USING reset_nodes node
  WHERE step.user_id = :'owner'::uuid AND step.node_id = node.id RETURNING 1
)
SELECT count(*) AS progress_removed FROM removed;
SELECT coalesce(sum(xp_delta),0) AS remaining_xp FROM reward_events WHERE user_id = :'owner'::uuid;
ROLLBACK;
