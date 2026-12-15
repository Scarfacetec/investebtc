import {expect, it, vi} from "vitest";
const scheduled = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock("nitro", () => ({definePlugin: (plugin: unknown) => plugin}));
vi.mock("../server", () => ({default: {scheduled}}));
import plugin from "../../plugins/cloudflare-scheduled";

it("connects the deployed Nitro scheduled hook to the application scheduler", async () => {
  const hook = vi.fn();
  await plugin({hooks: {hook}} as any);
  expect(hook).toHaveBeenCalledWith("cloudflare:scheduled", expect.any(Function));
  const controller = {cron: "*/5 * * * *"}, env = {DB: {}}, context = {waitUntil: vi.fn()};
  await hook.mock.calls[0][1]({controller, env, context});
  expect(scheduled).toHaveBeenCalledWith(controller, env, context);
});
