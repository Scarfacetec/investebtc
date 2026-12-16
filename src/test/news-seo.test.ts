import { describe, it, expect } from "vitest";
import {
  articleSchema,
  homeSchema,
  collectionSchema,
  schemaDate,
  serializeJsonLd,
} from "../lib/news-seo";
const input = {
  title: "Título visível",
  description: "Descrição",
  url: "https://investebtc.com.br/noticias/teste",
  image: "https://investebtc.com.br/social.jpg",
  author: "Redação InvesteBTC",
  published: "2026-12-01T09:00:00-03:00",
  modified: "2026-12-01T13:00:00Z",
  category: { name: "Economia", slug: "economia" },
};
describe("News structured data", () => {
  it("links article, publisher, web page and visible breadcrumbs", () => {
    const graph = articleSchema(input)["@graph"];
    const article = graph.find((node) => node["@type"] === "NewsArticle")!;
    expect(article).toMatchObject({
      headline: input.title,
      datePublished: "2026-12-01T12:00:00.000Z",
      author: { "@type": "Organization", name: input.author },
      articleSection: "Economia",
      publisher: { "@id": "https://investebtc.com.br/#organization" },
    });
    expect(graph.find((node) => node["@type"] === "BreadcrumbList")).toMatchObject({
      itemListElement: [
        expect.objectContaining({ position: 1 }),
        expect.objectContaining({ name: "Economia" }),
        expect.objectContaining({ name: input.title }),
      ],
    });
  });
  it("keeps real person authors and omits unknown authors", () => {
    expect(JSON.stringify(articleSchema({ ...input, author: "Maria Silva" }))).toContain("Person");
    expect(JSON.stringify(articleSchema({ ...input, author: "" }))).not.toContain('"author"');
  });
  it("does not infer time zones or invalid dates, or claim edits before publication", () => {
    expect(schemaDate("2026-12-01T09:00:00")).toBe("2026-12-01");
    expect(schemaDate("2026-02-30")).toBeUndefined();
    expect(schemaDate("invalid")).toBeUndefined();
    expect(
      JSON.stringify(articleSchema({ ...input, modified: "2026-11-01T00:00:00Z" })),
    ).not.toContain("dateModified");
  });
  it("serializes untrusted titles without closing a script element", () => {
    const title = "</script><script>alert(1)</script>&";
    const json = serializeJsonLd({ title });
    expect(json).not.toContain("<");
    expect(JSON.parse(json)).toEqual({ title });
  });
  it("describes the real portal and only the supplied visible listing", () => {
    expect(JSON.stringify(homeSchema("Descrição"))).toContain("NewsMediaOrganization");
    const result = collectionSchema("Economia", "https://investebtc.com.br/categoria/economia", [
      { slug: "ação", title: "Uma notícia" },
    ]);
    expect(JSON.stringify(result)).toContain("/noticias/a%C3%A7%C3%A3o");
    expect(JSON.stringify(result)).not.toContain("SearchAction");
  });
  it("keeps ABC publisher separate", () => {
    expect(
      JSON.stringify(
        articleSchema({
          ...input,
          abc: true,
          url: "https://abc24horas.investebtc.com.br/noticias/teste",
        }),
      ),
    ).toContain("https://abc24horas.investebtc.com.br/#organization");
  });
});
