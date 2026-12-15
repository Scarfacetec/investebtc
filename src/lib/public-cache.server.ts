import { getRequest } from "@tanstack/react-start/server";

type CacheEnvelope<T> = { cachedAt: number; value: T };

/**
 * Edge cache for anonymous read models. Values keep a short fresh window and
 * a longer stale window: if D1 is temporarily unavailable, readers still get
 * the most recently cached public data instead of an error page.
 */
export async function cachedPublic<T>(
  key: string,
  maxAgeSeconds: number,
  load: () => Promise<T>,
  staleIfErrorSeconds = 86_400,
) {
  let stale: T | undefined;
  let cacheKey: Request | undefined;
  let cache: Cache | undefined;

  try {
    const url = new URL(getRequest().url);
    const portal = getRequest().headers.get("x-investe-original-host") === "abc24horas.investebtc.com.br" || url.hostname === "abc24horas.investebtc.com.br" ? "abc24horas" : "investebtc";
    url.pathname = `/__public-cache/v4/${portal}/${key}`;
    url.search = "";
    cacheKey = new Request(url.toString());
    cache = caches.default;
    const hit = await cache.match(cacheKey);
    if (hit) {
      const payload = (await hit.json()) as CacheEnvelope<T>;
      const age = Date.now() - payload.cachedAt;
      if (Number.isFinite(payload.cachedAt) && age <= maxAgeSeconds * 1_000) return payload.value;
      if (Number.isFinite(payload.cachedAt) && age <= staleIfErrorSeconds * 1_000) stale = payload.value;
    }
  } catch (error) {
    // Cache API is unavailable in some local environments. The database read
    // below remains the source of truth in that case.
    console.warn("Public cache unavailable", error);
  }

  try {
    const value = await load();
    if (cache && cacheKey) {
      const storageTtl = Math.max(maxAgeSeconds, staleIfErrorSeconds);
      const response = new Response(JSON.stringify({ cachedAt: Date.now(), value } satisfies CacheEnvelope<T>), {
        headers: {
          "content-type": "application/json; charset=utf-8",
          "cache-control": `public, max-age=${storageTtl}, s-maxage=${storageTtl}, stale-if-error=${staleIfErrorSeconds}`,
        },
      });
      try {
        await cache.put(cacheKey, response);
      } catch (error) {
        console.warn("Could not store public cache entry", error);
      }
    }
    return value;
  } catch (error) {
    if (stale !== undefined) return stale;
    throw error;
  }
}
