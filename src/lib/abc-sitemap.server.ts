import type { D1Database } from "./cloudflare.server";
import { ABC_URL, ABC_CITIES } from "./abc-seo";
import { newsUrlset, sitemapDate, sitemapHeaders, sitemapIndex, urlset } from "./sitemap.server";

export async function abcSeoResponse(request: Request, db: D1Database): Promise<Response | null> {
  const path = new URL(request.url).pathname;
  if (path === "/robots.txt") return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /auth\nAllow: /api/media\nDisallow: /api/\nDisallow: /_serverFn/\nDisallow: /busca\nSitemap: ${ABC_URL}/sitemap-index.xml\n`, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=300" } });
  if (!/^\/sitemap(?:-index|-news|-\d+)?\.xml$/.test(path)) return null;
  const current = new Date().toISOString();
  const live = "p.status IN ('published','scheduled') AND p.published_at<=? AND c.portal='abc24horas'";
  const from = "FROM posts p JOIN categories c ON c.id=p.category_id";
  const since = new Date(Date.now()-48*60*60*1000).toISOString();
  if (path === "/sitemap-index.xml") {
    const eligible = await db.prepare(`SELECT 1 ${from} WHERE ${live} AND p.published_at>=? LIMIT 1`).bind(current,since).first();
    return new Response(sitemapIndex([`${ABC_URL}/sitemap.xml`, ...(eligible ? [`${ABC_URL}/sitemap-news.xml`] : [])]), {headers:sitemapHeaders(300)});
  }
  if (path === "/sitemap-news.xml") {
    const rows = await db.prepare(`SELECT p.slug,p.title,p.published_at ${from} WHERE ${live} AND p.published_at>=? ORDER BY p.published_at DESC LIMIT 1000`).bind(current,since).all<{slug:string;title:string;published_at:string}>();
    return new Response(newsUrlset(rows.results.map(p=>({loc:`${ABC_URL}/noticias/${encodeURIComponent(p.slug)}`,title:p.title,publicationDate:sitemapDate(p.published_at)!})), "ABC 24 Horas"), {headers:sitemapHeaders(300)});
  }
  const cats = await db.prepare(`SELECT c.slug ${from} WHERE ${live} GROUP BY c.id`).bind(current).all<{slug:string}>();
  const staticUrls = [{loc:`${ABC_URL}/`}, ...ABC_CITIES.map(c=>({loc:`${ABC_URL}/cidades/${c.slug}`})), ...cats.results.map(c=>({loc:`${ABC_URL}/categoria/${encodeURIComponent(c.slug)}`}))];
  const count = await db.prepare(`SELECT count(*) AS total ${from} WHERE ${live}`).bind(current).first<{total:number}>();
  const total = (count?.total??0)+staticUrls.length;
  const limit = 50000;
  if (path === "/sitemap.xml" && total > limit) return new Response(sitemapIndex(Array.from({length:Math.ceil(total/limit)},(_,i)=>`${ABC_URL}/sitemap-${i+1}.xml`)),{headers:sitemapHeaders(3600)});
  const part = path === "/sitemap.xml" ? 1 : Number(/sitemap-(\d+)/.exec(path)?.[1]);
  if (!part || part>Math.max(1,Math.ceil(total/limit))) return new Response("Not found",{status:404});
  const rows = await db.prepare(`SELECT p.slug,p.updated_at ${from} WHERE ${live} ORDER BY p.published_at DESC LIMIT ? OFFSET ?`).bind(current, part===1?limit-staticUrls.length:limit, part===1?0:(part-1)*limit-staticUrls.length).all<{slug:string;updated_at:string}>();
  return new Response(urlset([...(part===1?staticUrls:[]),...rows.results.map(p=>({loc:`${ABC_URL}/noticias/${encodeURIComponent(p.slug)}`,lastmod:sitemapDate(p.updated_at)}))]), {headers:sitemapHeaders(3600)});
}
