# News scoring

Keep in sync with `ai-development-radar/lib/news/constants.ts` and SQL `news_impact_score`.

## Impact Score

```text
base = 0.35*R + 0.25*A + 0.25*T + 0.15*N
news_impact = min(100, base + community_bonus)  # bonus 0–10
```

- R, T, N: structured LLM
- A: from `news_sources.authority_score` (official 95, specialist 80, general 55, community 25, unknown 20)
- Community bonus: age-normalized HN pts/hour and comments/hour with log-cap (see `lib/news/score.ts`)
- LLM never writes the final Impact Score

## Breakout (fail-closed)

`news_impact >= 95` **and** ≥1 flag (exceptional velocity, major platform/hardware launch, industry-changing, high R+T, multi-source confirm).

## Bands

| Score | Status |
|-------|--------|
| 0–39 | ignore |
| 40–59 | low_priority |
| 60–74 | watch |
| 75–89 | important |
| 90–94 | must_know |
| ≥95 | must_know unless breakout |

Display: always icon + label + score. Listing floor ≥60. Indexable ≥75 + editorial complete + primary URL.

## Recency (ranking only)

Home Top Story: `rank_key = impact * 2^(-age_h/24)`, eligible if published within **48h** Madrid.

`/news` Top Story: strongest in last **7 days**.

Stored impact is **not** time-decayed.

## Revalidate if dirty

`|Δ impact| ≥ 3` OR band change OR breakout flip OR Top Story id change OR new listed story OR editorial change.
