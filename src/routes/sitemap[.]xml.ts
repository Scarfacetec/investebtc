import { createFileRoute } from "@tanstack/react-router";
import { bindings, now } from "@/lib/cloudflare.server";
import {
  SITEMAP_URL_LIMIT,
  generalSitemapCount,
  generalSitemapPart,
  sitemapHeaders,
  sitemapIndex,
  staticSitemapUrls,
  urlset,
} from "@/lib/sitemap.server";
import { absoluteUrl } from "@/lib/format";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const db = bindings().DB;
        const current = now();
        const staticUrls = await staticSitemapUrls(db);
        const total = await generalSitemapCount(db, current, staticUrls.length);
        if (total > SITEMAP_URL_LIMIT) {
          const parts = Math.ceil(total / SITEMAP_URL_LIMIT);
          return new Response(
            sitemapIndex(
              Array.from({ length: parts }, (_, index) => absoluteUrl(`/sitemap-${index + 1}.xml`)),
            ),
            { headers: sitemapHeaders(3600) },
          );
        }
        return new Response(urlset(await generalSitemapPart(db, current, 1, staticUrls)), {
          headers: sitemapHeaders(3600),
        });
      },
    },
  },
});
