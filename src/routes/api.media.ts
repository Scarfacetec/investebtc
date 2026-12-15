import { createFileRoute } from "@tanstack/react-router";
import { bindings } from "@/lib/cloudflare.server";
import { sessionUser } from "@/lib/auth.server";

const allowed = new Set(["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "video/mp4", "video/webm", "video/quicktime"]);
const maxBytes = 50 * 1024 * 1024;
const imageWidths = new Set([320, 480, 640, 768, 960, 1200, 1600, 1920]);

function requestedWidth(request: Request) {
  const raw = Number(new URL(request.url).searchParams.get("w"));
  return imageWidths.has(raw) ? raw : null;
}

function isTransformableImage(contentType?: string) {
  return Boolean(contentType && /^(image\/jpeg|image\/png|image\/webp)$/.test(contentType));
}

export const Route = createFileRoute("/api/media")({
  server: {
    handlers: {
      HEAD: async ({ request }) => {
        const key = new URL(request.url).searchParams.get("key");
        if (!key || key.includes("..")) return new Response(null, {status: 404});
        const object = await bindings().MEDIA.head(key);
        if (!object) return new Response(null, {status: 404});
        return new Response(null, {headers: {
          "content-type": object.httpMetadata?.contentType ?? "application/octet-stream",
          "cache-control": object.httpMetadata?.cacheControl ?? "public, max-age=31536000, immutable",
          "content-length": String(object.size),
          etag: object.etag,
        }});
      },
      GET: async ({ request }) => {
        const key = new URL(request.url).searchParams.get("key");
        if (!key || key.includes("..")) return new Response("Not found", { status: 404 });
        const width = requestedWidth(request);
        // Cloudflare caches each responsive rendition.  The inner request is
        // intentionally served as the original R2 object to avoid a loop.
        if (width && !/image-resizing/i.test(request.headers.get("via") ?? "")) {
          const metadata = await bindings().MEDIA.head(key);
          if (!metadata) return new Response("Not found", { status: 404 });
          if (isTransformableImage(metadata.httpMetadata?.contentType)) {
          const original = new URL(request.url);
          original.searchParams.delete("w");
          const resized = await fetch(original, {
            cf: { image: { width, fit: "scale-down", format: "webp", quality: 72 } },
          });
          if (resized.ok) {
            const headers = new Headers(resized.headers);
            headers.set("cache-control", "public, max-age=31536000, immutable");
            headers.set("vary", "Accept");
            return new Response(resized.body, { status: resized.status, headers });
          }
          }
        }
        const object = await bindings().MEDIA.get(key);
        if (!object) return new Response("Not found", { status: 404 });
        const contentType = object.httpMetadata?.contentType ?? "application/octet-stream";
        const cacheControl = object.httpMetadata?.cacheControl ?? "public, max-age=31536000, immutable";
        return new Response(object.body, { headers: {
          "content-type": contentType,
          "content-length": String(object.size),
          "cache-control": key.startsWith("instagram/jpeg/") ? `${cacheControl}, no-transform` : cacheControl,
          etag: object.etag, vary: "Accept",
        } });
      },
      PUT: async ({ request }) => {
        const user = await sessionUser();
        if (!user) return new Response("Unauthorized", { status: 401 });
        const key = new URL(request.url).searchParams.get("key");
        const type = request.headers.get("content-type")?.split(";")[0] ?? "";
        const length = Number(request.headers.get("content-length") ?? 0);
        if (!key || key.includes("..") || !allowed.has(type) || length > maxBytes || !request.body) return new Response("Invalid upload", { status: 400 });
        if (type === "image/svg+xml") {
          if (!key.startsWith("parceiros/")) return new Response("SVG allowed only for partner logos", { status: 400 });
          const svg = await request.text();
          if (/<script\b|<foreignobject\b|\son\w+\s*=|javascript\s*:/i.test(svg)) return new Response("Unsafe SVG", { status: 400 });
          await bindings().MEDIA.put(key, svg, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
          return Response.json({ url: `/api/media?key=${encodeURIComponent(key)}` });
        }
        await bindings().MEDIA.put(key, request.body, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
        return Response.json({ url: `/api/media?key=${encodeURIComponent(key)}` });
      },
    },
  },
});

