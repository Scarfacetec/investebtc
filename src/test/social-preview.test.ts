import { describe,expect,it } from "vitest";
import { previewBrand,previewImage,socialPreviewMeta } from "../lib/social-preview";
describe("portal sharing previews",()=>{
 it("uses independent branded cards and domains",()=>{
  expect(previewBrand(false).image).toBe("https://investebtc.com.br/social/investebtc-neon-v1.jpg");
  expect(previewBrand(true).image).toBe("https://abc24horas.investebtc.com.br/social/abc24horas-v1.jpg");
 });
 it("keeps article covers and versions only safe internal media",()=>{
  const image=previewImage("/api/media?key=covers%2Fphoto.webp",true,"2026-11-15T12:00:00Z");
  expect(new URL(image).origin).toBe(previewBrand(true).base);
  expect(new URL(image).searchParams.get("v")).toBe("2026-11-15T12:00:00Z");
  const signed="https://cdn.example/cover.jpg?signature=abc&expires=123";
  expect(previewImage(signed,false,"today")).toBe(signed);
 });
 it("rejects unusable image schemes",()=>{
  for(const source of ["data:image/png;base64,a","blob:https://example/a","javascript:alert(1)"])expect(previewImage(source,true)).toBe(previewBrand(true).image);
 });
 it("preserves individual titles and does not claim dimensions for unknown covers",()=>{
  const tags=socialPreviewMeta({abc:true,title:"Notícia local",description:"Descrição individual",path:"/noticias/local",image:"https://example/cover.jpg",article:true});
  expect(tags).toContainEqual({property:"og:type",content:"article"});
  expect(tags).toContainEqual({property:"og:url",content:"https://abc24horas.investebtc.com.br/noticias/local"});
  expect(tags).toContainEqual({name:"twitter:title",content:"Notícia local"});
  expect(tags.some(tag=>tag.property==="og:image:width")).toBe(false);
 });
});
