import { createFileRoute } from "@tanstack/react-router";
import { bindings, now } from "@/lib/cloudflare.server";
import { newsSitemapUrls, newsUrlset, newsWindowStart, sitemapHeaders } from "@/lib/sitemap.server";

export const Route = createFileRoute("/sitemap-news.xml")({
  server: {
    handlers: {
      GET: async () => {
        const current = now();
        return new Response(
          newsUrlset(
            await newsSitemapUrls(bindings().DB, current, newsWindowStart(new Date(current))),
          ),
          { headers: sitemapHeaders(300) },
        );
      },
    },
  },
});
