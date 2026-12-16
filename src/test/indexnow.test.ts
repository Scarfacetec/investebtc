import { afterEach, describe, it, expect, vi } from "vitest";
import { notifyIndexNow, notifyRecentlyPublished, INDEXNOW_KEY } from "../lib/indexnow.server";
import type { D1Database } from "../lib/cloudflare.server";
afterEach(() => vi.unstubAllGlobals());
describe("IndexNow publisher routing", () => {
  it("submits changes using the actual portal and its ownership proof", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetcher);
    await notifyIndexNow("/noticias/teste", "abc24horas");
    const body = JSON.parse(fetcher.mock.calls[0]![1].body);
    expect(body).toEqual({
      host: "abc24horas.investebtc.com.br",
      key: INDEXNOW_KEY,
      keyLocation: "https://abc24horas.investebtc.com.br/" + INDEXNOW_KEY + ".txt",
      urlList: ["https://abc24horas.investebtc.com.br/noticias/teste"],
    });
    expect(fetcher.mock.calls[0]![1].signal).toBeDefined();
  });
  it("does not submit foreign hosts or non-article URLs", async () => {
    const fetcher = vi.fn();
    vi.stubGlobal("fetch", fetcher);
    await notifyIndexNow("https://example.com/noticias/teste");
    await notifyIndexNow("/admin");
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("batches scheduled stories by portal", async () => {
    const fetcher = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetcher);
    const statement = {
      bind: vi.fn().mockReturnThis(),
      all: vi.fn().mockResolvedValue({
        results: [
          { slug: "btc", portal: "investebtc" },
          { slug: "abc", portal: "abc24horas" },
          { slug: "btc", portal: "investebtc" },
        ],
      }),
    };
    const db = { prepare: vi.fn().mockReturnValue(statement) };
    await notifyRecentlyPublished(db as unknown as D1Database, "2026-12-01T00:00:00Z");
    expect(fetcher).toHaveBeenCalledTimes(2);
    const bodies = fetcher.mock.calls.map((call) => JSON.parse(call[1].body));
    expect(bodies.find((body) => body.host === "investebtc.com.br").urlList).toEqual([
      "https://investebtc.com.br/noticias/btc",
    ]);
  });
  it("does not interrupt publishing when a provider is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("unavailable")));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(notifyIndexNow("/noticias/teste")).resolves.toBeUndefined();
    warn.mockRestore();
  });
});
