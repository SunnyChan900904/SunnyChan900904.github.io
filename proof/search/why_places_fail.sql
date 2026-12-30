-- Why does a typed place fail to match? One row per reason.
WITH attempted AS (            -- both sides filled in, so a match was possible
  SELECT search_id, typed_from, typed_to
  FROM searches
  WHERE typed_from <> '' AND typed_to <> ''
),
typed_places AS (
  SELECT search_id, typed_from AS typed FROM attempted
  UNION ALL
  SELECT search_id, typed_to FROM attempted
),
labeled AS (
  SELECT t.search_id,
    CASE
      WHEN p.place_id IS NOT NULL THEN 'Matches the list'
      WHEN a.place_id IS NOT NULL THEN 'Real place, written another way'
      WHEN b.typed IS NOT NULL    THEN 'Too broad to be one place'
      ELSE 'Not recognized'
    END AS reason
  FROM typed_places t
  LEFT JOIN places p        ON p.label = t.typed
  LEFT JOIN place_aliases a ON a.typed = t.typed
  LEFT JOIN broad_terms b   ON b.typed = t.typed
)
SELECT reason,
       COUNT(*) AS entries,
       ROUND(100.0 * COUNT(*) / SUM(COUNT(*)) OVER (), 1) AS pct
FROM labeled
GROUP BY reason
ORDER BY entries DESC;
