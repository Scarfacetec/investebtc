import { describe, expect, it } from "vitest";
import type { D1Database } from "@/lib/cloudflare.server";
import {
  generalSitemapPart,
  newsSitemapUrls,
  newsUrlset,
  sitemapDate,
  urlset,
} from "@/lib/sitemap.server";

function databaseFor(rows: Record<string, unknown>[]) {
  const queries: Array<{ sql: string; values: unknown[] }> = [];
  const db = {
    prepare(sql: string) {
      const item = { sql, values: [] as unknown[] };
      queries.push(item);
      const statement = {
        bind(...values: unknown[]) {
          item.values = values;
          return statement;
        },
        first: async () => null,
        run: async () => ({ success: true, meta: {} }),
        all: async () => ({ results: rows }),
      };
      return statement;
    },
    batch: async () => [],
  } as unknown as D1Database;
  return { db, queries };
}

describe("sitemaps", () => {
  it("escapes XML, normalizes News titles, and emits protocol-safe timestamps", () => {
    const document = newsUrlset([
      {
        loc: "https://investebtc.com.br/noticias/a?x=1&y=2",
        title: `  Mercado   &  Bitcoin ${"x".repeat(130)} `,
        publicationDate: "2026-11-03T13:43:00.000Z",
      },
    ]);
    expect(document).toContain("xmlns:news=");
    expect(document).toContain("x=1&amp;y=2");
    expect(document).toContain("Mercado &amp; Bitcoin");
    expect(document).toContain("<news:title>Mercado &amp; Bitcoin ");
    expect(document).not.toContain("Mercado   ");
    expect(document).not.toContain("x".repeat(111));
    expect(
      new DOMParser().parseFromString(document, "application/xml").querySelector("parsererror"),
    ).toBeNull();
    expect(sitemapDate("2026-11-03 14:08:08")).toBe("2026-11-03");
    expect(sitemapDate("2026-11-03T14:08:08.000Z")).toBe("2026-11-03T14:08:08.000Z");
    expect(urlset([{ loc: "https://investebtc.com.br/pagina/a&b" }])).toContain("a&amp;b");
  });

  it("keeps the future exclusion and the 48-hour News window in D1 queries", async () => {
    const { db, queries } = databaseFor([
      {
        slug: "noticia",
        title: "Título",
        published_at: "2026-11-03T13:43:00.000Z",
        updated_at: null,
      },
    ]);
    const current = "2026-11-03T14:00:00.000Z";
    const since = "2026-11-01T14:00:00.000Z";
    await newsSitemapUrls(db, current, since);
    await generalSitemapPart(db, current, 1, []);
    expect(queries[0].sql).toContain("published_at<=?");
    expect(queries[0].sql).toContain("published_at>=?");
    expect(queries[0].values).toEqual([current, since, 1000]);
    expect(queries[1].sql).toContain("published_at<=?");
    expect(queries[1].values[0]).toBe(current);
  });
});
