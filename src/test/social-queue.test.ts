import {afterEach, describe, expect, it, vi} from "vitest";
import {publishDueSocialPosts} from "../lib/social-publishing.server";

afterEach(() => {vi.unstubAllGlobals(); vi.useRealTimers();});
const row = (platform = "instagram") => ({id: platform, platform, post_id: "post", title: "Bitcoin", content: "<p>Notícia</p>", excerpt: null, cover_url: "/cover.jpg", instagram_image_url: "/cover.jpg", slug: "bitcoin", published_at: "2026-12-01T00:00:00Z", category_name: null, tag: null});
function database(rows: ReturnType<typeof row>[], settings: unknown[] = []) {
  const locks = new Map<string, string>(), states = new Map(rows.map(r => [r.id, "queued"]));
  const queries: Array<{sql: string; params: unknown[]}> = [];
  return {states, locks, queries, db: {
    prepare(sql: string) {
      const query = {sql, params: [] as unknown[]}; queries.push(query);
      return {
        bind(...params: unknown[]) {query.params = params; return this;},
        async all() {return {results: sql.includes("FROM social_connection_settings") ? settings : sql.includes("FROM users") ? [] : rows};},
        async first() {
          const id = String(query.params[0]);
          if (sql.startsWith("INSERT INTO social_publication_locks")) {
            if (locks.has(id)) return null;
            locks.set(id, String(query.params[1])); return {token: query.params[1]};
          }
          return {status: states.get(id)};
        },
        async run() {
          if (sql.startsWith("DELETE FROM social_publication_locks")) locks.delete(String(query.params[0]));
          if (sql.includes("SET status=?")) states.set(String(query.params[6]), String(query.params[0]));
          return {success: true, meta: {}};
        },
      };
    }, batch: vi.fn(),
  }};
}
const credentials = {META_PAGE_ID: "page", META_PAGE_ACCESS_TOKEN: "token", INSTAGRAM_ACCOUNT_ID: "instagram", INSTAGRAM_ACCESS_TOKEN: "token"};

describe("Social publication queue", () => {
  it("gives Instagram its own allowance after Facebook used most of the earlier deadline", async () => {
    vi.useFakeTimers();
    const {db, states, locks, queries} = database([row("facebook"), row()]);
    const fetcher = vi.fn(async (url: string) => {
      if (url.endsWith("/feed")) {vi.setSystemTime(Date.now() + 24_000); return Response.json({id: "facebook-post"});}
      if (url.endsWith("/media")) {vi.setSystemTime(Date.now() + 4_000); return Response.json({id: "container"});}
      if (url.includes("fields=status_code")) return Response.json({status_code: "FINISHED"});
      return Response.json({id: "instagram-post"});
    });
    vi.stubGlobal("fetch", fetcher);
    await publishDueSocialPosts({DB: db as any, ...credentials}, "post");
    expect([...states.values()]).toEqual(["published", "published"]);
    expect(locks.size).toBe(0);
    expect(queries[0].sql).toContain("AND p.id=?");
    expect(queries[0].params[1]).toBe("post");
  });
  it("allows only one concurrent sender for the same queued publication", async () => {
    const {db, states, locks} = database([row("facebook")]);
    const fetcher = vi.fn().mockResolvedValue(Response.json({id: "facebook-post"}));
    vi.stubGlobal("fetch", fetcher);
    await Promise.all([publishDueSocialPosts({DB: db as any, ...credentials}), publishDueSocialPosts({DB: db as any, ...credentials})]);
    expect(fetcher).toHaveBeenCalledOnce();
    expect(states.get("facebook")).toBe("published");
    expect(locks.size).toBe(0);
  });
  it("rechecks the saved state and never resends a publication already delivered", async () => {
    const {db, states, locks} = database([row("facebook")]);
    states.set("facebook", "published");
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    await publishDueSocialPosts({DB: db as any, ...credentials});
    expect(fetcher).not.toHaveBeenCalled();
    expect(locks.size).toBe(0);
  });
  it("does not send or silently use the legacy token when an administrator paused a connection", async () => {
    const {db, states, locks} = database([row("facebook")], [{platform: "facebook", account_id: "page", enabled: 0, token_ciphertext: null}]);
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    await publishDueSocialPosts({DB: db as any, ...credentials});
    expect(fetcher).not.toHaveBeenCalled();
    expect(states.get("facebook")).toBe("configuration_required");
    expect(locks.size).toBe(0);
  });
});
