import { defineConfig } from "nitro";

export default defineConfig({
  plugins: ["./plugins/cloudflare-scheduled.ts"],
});
