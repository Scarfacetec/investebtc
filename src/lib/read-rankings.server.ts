import { now, type D1Database } from "./cloudflare.server";

const windows = [1, 7, 30] as const;

const dateBefore = (day: string, days: number) => {
  const value = new Date(`${day}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() - days);
  return value.toISOString().slice(0, 10);
};

/**
 * Builds read rankings once per UTC day from the already aggregated daily
 * counters. It never scans the legacy per-view table.
 */
export async function refreshDailyReadRankings(db: D1Database, timestamp = now()) {
  const day = timestamp.slice(0, 10);
  for (const windowDays of windows) {
    const alreadyBuilt = await db
      .prepare(
        "SELECT 1 FROM post_read_ranking_runs WHERE ranking_day=? AND window_days=? LIMIT 1",
      )
      .bind(day, windowDays)
      .first();
    if (alreadyBuilt) continue;

    const since = dateBefore(day, windowDays);
    await db.batch([
      db
        .prepare("DELETE FROM post_read_rankings_daily WHERE ranking_day=? AND window_days=?")
        .bind(day, windowDays),
      db
        .prepare(
          "INSERT INTO post_read_rankings_daily(ranking_day,window_days,post_id,views) SELECT ?,?,p.id,COALESCE(SUM(v.views),0) FROM post_view_daily v JOIN posts p ON p.id=v.post_id WHERE v.day>=? AND v.day<? AND p.status IN ('published','scheduled') AND p.published_at IS NOT NULL AND p.published_at<=? GROUP BY p.id ORDER BY views DESC LIMIT 20",
        )
        .bind(day, windowDays, since, day, timestamp),
      db
        .prepare(
          "INSERT OR IGNORE INTO post_read_ranking_runs(ranking_day,window_days,calculated_at) VALUES (?,?,?)",
        )
        .bind(day, windowDays, timestamp),
    ]);
  }
}

export const currentRankingDay = () => now().slice(0, 10);
