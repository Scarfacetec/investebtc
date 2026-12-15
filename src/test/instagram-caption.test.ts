import {describe, expect, it} from "vitest";
import {instagramCaption, instagramHashtags} from "../lib/instagram-caption";

const post = {title: "Banco do Brasil reduz limites dos cartões de crédito", excerpt: "Clientes relatam mudanças. Veja os principais pontos.", content: "<p>Texto completo mais detalhado.</p>", slug: "banco-brasil-cartoes", category_name: "Economia", tag: "Destaque"};
describe("Instagram captions without AI", () => {
  it("uses the summary instead of copying the whole article and includes exactly five relevant hashtags", () => {
    const caption = instagramCaption(post), tags = instagramHashtags(post);
    expect(caption).toContain(post.excerpt);
    expect(caption).not.toContain("Texto completo mais detalhado");
    expect(tags).toContain("#BancoDoBrasil");
    expect(tags).toContain("#CartaoDeCredito");
    expect(tags).not.toContain("#Destaque");
    expect(tags).not.toContain("#Bitcoin");
    expect(tags).toHaveLength(5);
    expect(new Set(tags.map(tag => tag.toLowerCase())).size).toBe(5);
    expect(caption).toContain("Leia a matéria completa no site. Link na bio.");
    expect(caption).not.toContain("https://");
  });
  it("prioritizes the title over a different topic mentioned incidentally in the body", () => {
    const tags = instagramHashtags({...post, title: "Dólar sobe com inflação e juros nos EUA", excerpt: "Ibovespa recua.", content: "<p>Bitcoin e Ethereum também oscilam.</p>", category_name: null});
    expect(tags).toEqual(expect.arrayContaining(["#Dolar", "#Inflacao", "#Juros", "#Ibovespa"]));
    expect(tags).not.toContain("#Bitcoin");
  });
  it("handles accents, synonyms and overlapping category/tag names without duplicate hashtags", () => {
    const tags = instagramHashtags({...post, title: "ETH e Bitcoin: análise de criptomoedas", excerpt: null, category_name: "Criptomoedas", tag: "Bitcoin"});
    expect(tags).toEqual(expect.arrayContaining(["#Ethereum", "#Bitcoin", "#Criptomoedas"]));
    expect(tags.filter(tag => tag.toLowerCase() === "#bitcoin")).toHaveLength(1);
  });
  it("uses neutral fallbacks rather than inventing an investment topic", () => {
    const tags = instagramHashtags({...post, title: "Museu anuncia nova exposição", excerpt: null, content: "", category_name: "Cultura", tag: "REAL"});
    expect(tags).toContain("#Cultura");
    expect(tags).not.toContain("#Investimentos");
    expect(tags).not.toContain("#Real");
    expect(tags).toHaveLength(5);
  });
  it("recognizes other crypto assets and financial entities mentioned in the title", () => {
    const tags = instagramHashtags({...post, title: "Trump comenta ETF de XRP", excerpt: null, content: "", category_name: "Criptomoedas"});
    expect(tags).toEqual(expect.arrayContaining(["#Trump", "#ETF", "#XRP", "#Criptomoedas", "#InvesteBTC"]));
  });
  it("falls back to the first paragraphs and removes signature links, raw URLs and duplicate title", () => {
    const caption = instagramCaption({...post, title: "Bitcoin avança", excerpt: " ", content: '<p>Bitcoin avança</p><p>O ativo teve alta. Investidores acompanham os juros.</p><p><img src="/api/assinatura?autor=123" /></p><p><a href="https://www.instagram.com/autor/">Instagram de Autor</a></p><p>https://example.com/repetido #OutraTag</p>'});
    expect(caption.match(/Bitcoin avança/g)).toHaveLength(1);
    expect(caption).toContain("O ativo teve alta.");
    expect(caption).not.toMatch(/assinatura|Instagram de Autor|example.com|OutraTag|<p>/);
  });
  it("keeps long summaries readable and bounded, reserving space for the bio call to action and hashtags", () => {
    const caption = instagramCaption({...post, excerpt: "Uma frase de resumo com informação importante. ".repeat(200)});
    expect(caption.length).toBeLessThanOrEqual(2200);
    expect(caption.length).toBeLessThan(1500);
    expect(caption).toContain("Leia a matéria completa no site. Link na bio.");
    expect(caption.match(/#[A-Za-z0-9]+/g)).toHaveLength(5);
  });
  it("does not cut words when shortening a long sentence", () => {
    const caption = instagramCaption({...post, excerpt: "informação ".repeat(200)});
    const body = caption.split("\n\n")[1];
    expect(body).toMatch(/informação…$/);
  });
  it("adds a topic emoji and a single bio call to action", () => {
    const caption = instagramCaption(post);
    expect(caption).toMatch(/^🏦 Banco do Brasil/);
    expect(caption).toContain("👉 Leia a matéria completa no site. Link na bio.");
    expect(caption.match(/\p{Extended_Pictographic}/gu)).toHaveLength(2);
  });
  it("uses a neutral crypto emoji without repeating a title present in the article", () => {
    const caption = instagramCaption({...post, title: "Bitcoin avança", excerpt: null, content: "<p>Bitcoin avança</p><p>Investidores acompanham o mercado.</p>", category_name: "Criptomoedas"});
    expect(caption).toMatch(/^🪙 Bitcoin avança/);
    expect(caption.match(/Bitcoin avança/g)).toHaveLength(1);
  });
  it("keeps an emoji already supplied in the title instead of adding another", () => {
    const caption = instagramCaption({...post, title: "⚠️ Banco do Brasil altera limites"});
    expect(caption).toMatch(/^⚠️ Banco do Brasil/);
    expect(caption).not.toContain("🏦");
    expect(caption.length).toBeLessThanOrEqual(2200);
  });
});
