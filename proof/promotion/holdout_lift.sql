-- How many extra purchases did the promotion cause, and how sure is that?
WITH totals AS (
  SELECT
    SUM(CASE WHEN saw_promotion = 1 THEN 1 ELSE 0 END) * 1.0 AS n_shown,
    SUM(CASE WHEN saw_promotion = 0 THEN 1 ELSE 0 END) * 1.0 AS n_held_out,
    SUM(CASE WHEN saw_promotion = 1 THEN purchased ELSE 0 END) * 1.0 AS buys_shown,
    SUM(CASE WHEN saw_promotion = 0 THEN purchased ELSE 0 END) * 1.0 AS buys_held_out
  FROM users
),
ratio AS (
  SELECT
    (buys_shown / n_shown) / (buys_held_out / n_held_out) AS rr,
    SQRT(1 / buys_shown - 1 / n_shown + 1 / buys_held_out - 1 / n_held_out) AS se
  FROM totals
)
SELECT
  ROUND(CAST(100 * (rr - 1) AS NUMERIC), 1)                    AS lift_pct,
  ROUND(CAST(100 * (rr * EXP(-1.96 * se) - 1) AS NUMERIC), 1)  AS low_95,
  ROUND(CAST(100 * (rr * EXP( 1.96 * se) - 1) AS NUMERIC), 1)  AS high_95
FROM ratio;
