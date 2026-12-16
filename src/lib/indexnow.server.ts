import { SITE_URL } from "./format";
import type { D1Database } from "./cloudflare.server";
/** Public proof key, served from /<key>.txt on both portals. */
export const INDEXNOW_KEY = "b6d88f40771fd590c5d4f68a05da7164";
async function notify(paths: string[], portal = "investebtc") {
  const base = portal === "abc24horas" ? "https://abc24horas.investebtc.com.br" : SITE_URL;
  const urls = [
    ...new Set(
      paths
        .map((path) => new URL(path, base))
        .filter((url) => url.origin === base && url.pathname.startsWith("/noticias/"))
        .map((url) => url.href),
    ),
  ];
  if (!urls.length) return;
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        host: new URL(base).host,
        key: INDEXNOW_KEY,
        keyLocation: base + "/" + INDEXNOW_KEY + ".txt",
        urlList: urls,
      }),
    });
    if (!response.ok) console.warn("IndexNow notification was rejected", response.status, base);
  } catch (error) {
    console.warn("IndexNow notification failed", base, error);
  }
}
/** A search-provider outage must never prevent an editor from publishing. */
export async function notifyIndexNow(path: string, portal = "investebtc") {
  await notify([path], portal);
}
/** Batch scheduled stories by their actual publisher, with at most two requests. */
export async function notifyRecentlyPublished(db: D1Database, publishedAfter: string) {
  const rows = (
    await db
      .prepare(
        "SELECT slug,portal FROM posts WHERE status IN ('published','scheduled') AND published_at>? AND published_at<=? ORDER BY published_at ASC LIMIT 100",
      )
      .bind(publishedAfter, new Date().toISOString())
      .all<{ slug: string; portal: string }>()
  ).results;
  await Promise.all(
    ["investebtc", "abc24horas"].map((portal) =>
      notify(
        rows
          .filter((row) => (row.portal ?? "investebtc") === portal)
          .map((row) => "/noticias/" + encodeURIComponent(row.slug)),
        portal,
      ),
    ),
  );
}
