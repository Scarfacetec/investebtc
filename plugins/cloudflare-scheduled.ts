import { definePlugin } from "nitro";

// Nitro owns the deployed Worker entry. TanStack's custom server entry only
// receives HTTP requests unless platform events are explicitly forwarded.
export default definePlugin((nitro) => {
  nitro.hooks.hook("cloudflare:scheduled", async ({controller, env, context}) => {
    const {default: server} = await import("../src/server");
    await server.scheduled(controller, env, context);
  });
});
