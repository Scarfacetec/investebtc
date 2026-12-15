import { describe, expect, it } from "vitest";
import { crawlableLinks } from "@/lib/seo-health.server";

describe("SEO link audit", () => {
  it("keeps only crawlable HTTP links and categorizes internal URLs", () => {
    const links = crawlableLinks({
      id: "post-1",
      content: '<p><a href="/noticias/teste">interno</a><a href="https://fonte.example/noticia">fonte</a><img src="data:image/png;base64,a" /></p>',
      cover_url: "/api/media?key=covers/test.webp",
      sources_json: JSON.stringify([{ url: "https://outra-fonte.example/referencia" }]),
    });
    expect(links).toEqual(expect.arrayContaining([
      expect.objectContaining({ url: "https://investebtc.com.br/noticias/teste", kind: "internal" }),
      expect.objectContaining({ url: "https://fonte.example/noticia", kind: "external" }),
    ]));
    expect(links).toHaveLength(3);
  });
});
