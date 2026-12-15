import {beforeEach, describe, expect, it, vi} from "vitest";
const mocks = vi.hoisted(() => ({social: vi.fn(), quotes: vi.fn(), notify: vi.fn(), rankings: vi.fn(), audit: vi.fn()}));
vi.mock("../lib/public.functions", () => ({collectMarketQuotes: mocks.quotes}));
vi.mock("../lib/social-publishing.server", () => ({publishDueSocialPosts: mocks.social}));
vi.mock("../lib/indexnow.server", () => ({notifyRecentlyPublished: mocks.notify}));
vi.mock("../lib/read-rankings.server", () => ({refreshDailyReadRankings: mocks.rankings}));
vi.mock("../lib/seo-health.server", () => ({runSeoLinkAudit: mocks.audit}));
import server from "../server";

beforeEach(() => vi.clearAllMocks());
describe("Separate social recovery schedule", () => {
  it("drains social deliveries every five minutes without collecting quotes or running SEO tasks", async () => {
    const tasks: Promise<unknown>[] = [];
    await server.scheduled({cron: "*/5 * * * *", scheduledTime: Date.parse("2026-12-06T03:00:00Z")} as ScheduledEvent, {DB: {}}, {waitUntil: p => tasks.push(p)} as ExecutionContext);
    await Promise.all(tasks);
    expect(mocks.social).toHaveBeenCalledOnce();
    for (const fn of [mocks.quotes, mocks.notify, mocks.rankings, mocks.audit]) expect(fn).not.toHaveBeenCalled();
  });
  it("preserves hourly market updates and does not send social publications twice at the top of the hour", async () => {
    const tasks: Promise<unknown>[] = [];
    await server.scheduled({cron: "0 * * * *", scheduledTime: Date.parse("2026-12-03T12:00:00Z")} as ScheduledEvent, {DB: {}}, {waitUntil: p => tasks.push(p)} as ExecutionContext);
    await Promise.all(tasks);
    expect(mocks.quotes).toHaveBeenCalledOnce();
    expect(mocks.notify).toHaveBeenCalledOnce();
    expect(mocks.social).not.toHaveBeenCalled();
  });
});
