// Lovable Vite configuration — keep this wrapper so the project builds in Lovable.
// Cloudflare-specific bindings live in `wrangler.jsonc` and are read per request.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    server: { entry: "server" },
  },
});