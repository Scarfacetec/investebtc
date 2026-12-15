import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { collectMarketQuotes } from "./lib/public.functions";
import { publishDueSocialPosts } from "./lib/social-publishing.server";
import { refreshDailyReadRankings } from "./lib/read-rankings.server";
import { runSeoLinkAudit } from "./lib/seo-health.server";
import { notifyRecentlyPublished } from "./lib/indexnow.server";
import { abcSeoResponse } from "./lib/abc-sitemap.server";
import type { CloudflareBindings } from "./lib/cloudflare.server";
import { privacyRegionResponse } from "./lib/privacy-region";
import { protectPrivateResponse } from "./lib/private-response";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

const sitemapCachePath = (path: string) =>
  path === "/sitemap.xml" || /^\/sitemap-(?:news|index|\d+)\.xml$/.test(path);

async function withSitemapCache(request: Request, fetchResponse: () => Promise<Response>) {
  if (request.method !== "GET" || !sitemapCachePath(new URL(request.url).pathname))
    return fetchResponse();
  const cache = caches.default;
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetchResponse();
  if (response.ok && response.headers.get("content-type")?.includes("application/xml"))
    await cache.put(request, response.clone());
  return response;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    try {
      if (new URL(request.url).pathname === "/api/privacy-region") {
        const cfRequest = request as Request & { cf?: { country?: string } };
        return privacyRegionResponse(cfRequest.cf?.country ?? request.headers.get("cf-ipcountry"));
      }
      const handler = await getServerEntry();
      const abc = (request.headers.get("x-investe-original-host") ?? new URL(request.url).hostname) === "abc24horas.investebtc.com.br";
      const cacheUrl = new URL(request.url);
      if (abc) cacheUrl.searchParams.set("__seo_portal", "abc24horas-v1");
      else if (sitemapCachePath(cacheUrl.pathname)) cacheUrl.searchParams.set("__seo_version", "institutional-v2");
      const response = await withSitemapCache(new Request(cacheUrl, request), async () => {
        if (abc && (/^\/sitemap(?:-index|-news|-\d+)?\.xml$/.test(new URL(request.url).pathname) || new URL(request.url).pathname === "/robots.txt")) {
          const runtime = request as Request & { runtime?: { cloudflare?: { env?: CloudflareBindings } } };
          const database = (env as CloudflareBindings | undefined)?.DB ?? runtime.runtime?.cloudflare?.env?.DB;
          if (!database) throw new Error("Cloudflare database binding unavailable for SEO routes.");
          const seo = await abcSeoResponse(request, database);
          if (seo) return seo;
        }
        return handler.fetch(request, env, ctx);
      });
      return protectPrivateResponse(request, await normalizeCatastrophicSsrResponse(response));
    } catch (error) {
      console.error(error);
      return protectPrivateResponse(request, new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      }));
    }
  },
  async scheduled(_event: ScheduledEvent, env: unknown, ctx: ExecutionContext) {
    const socialEnv = env as Parameters<typeof publishDueSocialPosts>[0];
    const db = socialEnv.DB;
    // The five-minute trigger only drains social deliveries. Market quotes,
    // rankings and SEO retain the existing hourly/daily/weekly schedules.
    if (_event.cron === "*/5 * * * *") {
      if (db) ctx.waitUntil(publishDueSocialPosts(socialEnv));
      return;
    }
    if (db)
      ctx.waitUntil(
        Promise.all([
          collectMarketQuotes(db as Parameters<typeof collectMarketQuotes>[0]),
          notifyRecentlyPublished(
            db,
            new Date(_event.scheduledTime - 65 * 60 * 1000).toISOString(),
          ),
          new Date(_event.scheduledTime).getUTCHours() === 0
            ? refreshDailyReadRankings(db)
            : Promise.resolve(),
          // Weekly, bounded audit: Sunday 03:00 UTC. It does not run during
          // reader traffic and never scans the entire editorial archive.
          new Date(_event.scheduledTime).getUTCDay() === 0 &&
          new Date(_event.scheduledTime).getUTCHours() === 3
            ? runSeoLinkAudit(db)
            : Promise.resolve(),
        ]),
      );
  },
};
