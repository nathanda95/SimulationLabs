\set ON_ERROR_STOP on
BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY;
WITH catalog AS (
  SELECT :'installed'::jsonb AS old, :'candidate'::jsonb AS new
), kinds(kind) AS (
  VALUES ('worlds'), ('experiments'), ('bosses'), ('quests')
), ids AS (
  SELECT 'installed' AS side, kind, entry->>'id' AS id
  FROM catalog CROSS JOIN kinds CROSS JOIN LATERAL jsonb_array_elements(old->kind) entry
  UNION ALL
  SELECT 'candidate', kind, entry->>'id'
  FROM catalog CROSS JOIN kinds CROSS JOIN LATERAL jsonb_array_elements(new->kind) entry
), refs AS (
  SELECT 'progress' AS category, node_id AS ref, user_id, 0 AS xp FROM progress
  UNION ALL SELECT 'medals', experiment_id, user_id, 0 FROM medals
  UNION ALL SELECT 'reward_events', source_id, user_id, xp_delta FROM reward_events
  UNION ALL SELECT 'research_notes', experiment_id, user_id, 0 FROM research_notes
  UNION ALL SELECT 'museum_items', experiment_id, user_id, 0 FROM museum_items
  UNION ALL SELECT 'museum_versions', item.experiment_id, item.user_id, 0
    FROM museum_versions version JOIN museum_items item ON item.id = version.item_id
), classified AS (
  SELECT refs.*, CASE
    WHEN ref IS NULL THEN 'sans référence'
    WHEN EXISTS (SELECT 1 FROM ids WHERE side = 'candidate' AND id = ref) THEN 'présent au candidat'
    WHEN EXISTS (SELECT 1 FROM ids WHERE side = 'installed' AND id = ref)
      THEN 'installé seulement / orphelin potentiel'
    ELSE 'référence inconnue'
  END AS classification,
  (SELECT kind FROM ids WHERE side = 'installed' AND id = ref LIMIT 1) AS installed_kind
  FROM refs
)
SELECT category, classification, installed_kind, count(*) AS rows,
       count(DISTINCT user_id) AS accounts, sum(xp) AS xp
FROM classified
GROUP BY category, classification, installed_kind
ORDER BY category, classification, installed_kind;

SELECT count(*) AS accounts FROM users;
SELECT activity.kind, p.status, count(*) FROM progress p
JOIN LATERAL (
  SELECT 'boss' AS kind FROM jsonb_array_elements((:'installed'::jsonb)->'bosses') entry WHERE entry->>'id'=p.node_id
  UNION ALL SELECT 'quest' FROM jsonb_array_elements((:'installed'::jsonb)->'quests') entry WHERE entry->>'id'=p.node_id
) activity ON true
WHERE p.status IN ('completed','mastered')
GROUP BY activity.kind, p.status
ORDER BY activity.kind, p.status;

WITH definitions AS (
  SELECT family, entry->'rule' AS rule
  FROM (VALUES ('achievements'), ('skills')) AS families(family)
  CROSS JOIN LATERAL jsonb_array_elements(coalesce((:'installed'::jsonb)->family,'[]'::jsonb)) entry
), unlocks AS (
  SELECT family, (
    SELECT count(DISTINCT event.user_id) FROM reward_events event
    WHERE event.reward_key = CASE WHEN rule->>'event' IN ('boss','quest')
      THEN rule->>'event' ELSE 'medal:' || (rule->>'event') END || ':' || event.source_id
    AND (rule->>'nodeId' IS NULL OR rule->>'nodeId' = event.source_id)
    AND EXISTS (
      SELECT 1 FROM jsonb_array_elements((:'installed'::jsonb)->CASE rule->>'event'
        WHEN 'boss' THEN 'bosses' WHEN 'quest' THEN 'quests' ELSE 'experiments' END) activity
      WHERE activity->>'id'=event.source_id
    )
  ) AS unlocked
  FROM definitions
)
SELECT family, count(*) AS definitions, sum(unlocked) AS unlocks FROM unlocks GROUP BY family ORDER BY family;
SELECT count(*) FILTER (WHERE artifact_ref IS NOT NULL) AS versions_with_artifact,
       count(*) FILTER (WHERE preview_asset IS NOT NULL) AS versions_with_preview
FROM museum_versions;
COMMIT;
