import { createFileRoute } from "@tanstack/react-router";
import { bindings, now } from "@/lib/cloudflare.server";
import {
  SITEMAP_URL_LIMIT,
  generalSitemapCount,
  generalSitemapPart,
  sitemapHeaders,
  staticSitemapUrls,
  urlset,
} from "@/lib/sitemap.server";

export const Route = createFileRoute("/sitemap-$part.xml")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const part = Number(params.part);
        if (!Number.isInteger(part) || part < 1) return new Response("Not found", { status: 404 });
        const db = bindings().DB;
        const current = now();
        const staticUrls = await staticSitemapUrls(db);
        const total = await generalSitemapCount(db, current, staticUrls.length);
        const partCount = Math.ceil(total / SITEMAP_URL_LIMIT);
        if (total <= SITEMAP_URL_LIMIT || part > partCount)
          return new Response("Not found", { status: 404 });
        return new Response(urlset(await generalSitemapPart(db, current, part, staticUrls)), {
          headers: sitemapHeaders(3600),
        });
      },
    },
  },
});
