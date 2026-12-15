import { absoluteUrl } from "./format";
import type { D1Database } from "./cloudflare.server";

/** A public ownership key, as required by the IndexNow protocol. */
export const INDEXNOW_KEY = "b6d88f40771fd590c5d4f68a05da7164";
const KEY_LOCATION = absoluteUrl(`/${INDEXNOW_KEY}.txt`);

/**
 * Notifies IndexNow after a public article changes. The notification is
 * deliberately best-effort: an indexing provider outage must never prevent an
 * editor from publishing a story.
 */
export async function notifyIndexNow(path: string) {
  const url = absoluteUrl(path);
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(url).host,
        key: INDEXNOW_KEY,
        keyLocation: KEY_LOCATION,
        urlList: [url],
      }),
    });
    if (!response.ok)
      console.warn("IndexNow notification was rejected", response.status, url);
  } catch (error) {
    console.warn("IndexNow notification failed", url, error);
  }
}

/** Covers stories that become public automatically at their scheduled time. */
export async function notifyRecentlyPublished(db: D1Database, publishedAfter: string) {
  const rows = (
    await db
      .prepare(
        "SELECT slug FROM posts WHERE status IN ('published','scheduled') AND published_at>? AND published_at<=? ORDER BY published_at ASC LIMIT 100",
      )
      .bind(publishedAfter, new Date().toISOString())
      .all<{ slug: string }>()
  ).results;
  await Promise.all(rows.map((row) => notifyIndexNow(`/noticias/${encodeURIComponent(row.slug)}`)));
}
