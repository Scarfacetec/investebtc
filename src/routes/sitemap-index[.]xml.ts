import { createFileRoute } from "@tanstack/react-router";
import { bindings, now } from "@/lib/cloudflare.server";
import {
  hasEligibleNews,
  newsWindowStart,
  sitemapHeaders,
  sitemapIndex,
} from "@/lib/sitemap.server";
import { absoluteUrl } from "@/lib/format";

export const Route = createFileRoute("/sitemap-index.xml")({
  server: {
    handlers: {
      GET: async () => {
        const current = now();
        const db = bindings().DB;
        const locations = [absoluteUrl("/sitemap.xml")];
        if (await hasEligibleNews(db, current, newsWindowStart(new Date(current))))
          locations.push(absoluteUrl("/sitemap-news.xml"));
        return new Response(sitemapIndex(locations), { headers: sitemapHeaders(300) });
      },
    },
  },
});
