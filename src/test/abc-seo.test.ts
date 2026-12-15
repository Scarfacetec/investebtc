import { describe, it, expect } from "vitest";
import { abcSeoResponse } from "../lib/abc-sitemap.server";
import type { D1Database } from "../lib/cloudflare.server";

const request=(path:string)=>new Request(`https://abc24horas.investebtc.com.br${path}`);
const db={prepare:()=>({bind(){return this},all:async()=>({results:[]}),first:async()=>({total:0})})} as unknown as D1Database;
describe("ABC regional SEO",()=>{
  it("announces its own sitemap and protects administrative routes",async()=>{
    const text=await (await abcSeoResponse(request("/robots.txt"),db))!.text();
    expect(text).toContain("Sitemap: https://abc24horas.investebtc.com.br/sitemap-index.xml");
    expect(text).toContain("Disallow: /admin");
  });
  it("lists all seven city archives on the ABC domain",async()=>{
    const text=await (await abcSeoResponse(request("/sitemap.xml"),db))!.text();
    const xml=new DOMParser().parseFromString(text,"application/xml");
    expect(xml.querySelector("parsererror")).toBeNull();
    expect(xml.querySelectorAll("loc")).toHaveLength(8);
    expect(text).toContain("/cidades/ribeirao-pires");
    expect(text).toContain("/cidades/rio-grande-da-serra");
    expect(text).not.toContain("https://investebtc.com.br/");
  });
});
