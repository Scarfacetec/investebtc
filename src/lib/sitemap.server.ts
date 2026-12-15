import { absoluteUrl } from "./format";
import { WEEKLY_CRYPTO_TAG } from "./format";
import type { D1Database } from "./cloudflare.server";

export const SITEMAP_URL_LIMIT = 50_000;
export const NEWS_URL_LIMIT = 1_000;
const SITE_NAME = "Investe BTC";
const NEWS_WINDOW_MS = 48 * 60 * 60 * 1000;

type PostRow = { slug: string; title: string; published_at: string; updated_at: string | null };
type StaticRow = { slug: string; updated_at?: string | null };
export type SitemapUrl = {
  loc: string;
  lastmod?: string;
  changefreq?: "daily" | "weekly" | "monthly";
};

const xml = (value: string) =>
  value.replace(
    /[<>&'"]/g,
    (char) =>
      ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[char] ?? char,
  );
const cleanTitle = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 110);
const route = (...parts: string[]) =>
  absoluteUrl(`/${parts.map((part) => encodeURIComponent(part)).join("/")}`);

/** SQL timestamps without a timezone are intentionally reduced to a date. */
export function sitemapDate(value?: string | null) {
  if (!value) return undefined;
  const isoWithZone = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/;
  if (isoWithZone.test(value)) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(value.slice(0, 10)) ? value.slice(0, 10) : undefined;
}

function newsDate(value: string) {
  const parsed = new Date(value);
  return /^\d{4}-\d{2}-\d{2}T/.test(value) && !Number.isNaN(parsed.getTime())
    ? parsed.toISOString()
    : undefined;
}

const visible =
  "status IN ('published','scheduled') AND published_at IS NOT NULL AND published_at<=? AND (category_id IS NULL OR category_id NOT IN (SELECT id FROM categories WHERE portal='abc24horas'))";

export async function staticSitemapUrls(db: D1Database, current = new Date().toISOString()): Promise<SitemapUrl[]> {
  const [categories, cities, pages, weeklyCrypto] = await Promise.all([
    db
      .prepare("SELECT slug FROM categories c WHERE active=1 AND c.portal='investebtc' AND EXISTS (SELECT 1 FROM posts p WHERE p.category_id=c.id AND status IN ('published','scheduled') AND published_at IS NOT NULL AND published_at<=?) ORDER BY sort_order,slug")
      .bind(current)
      .all<StaticRow>(),
    db.prepare("SELECT slug FROM cities c WHERE active=1 AND c.portal='investebtc' AND EXISTS (SELECT 1 FROM posts p WHERE p.city_id=c.id AND status IN ('published','scheduled') AND published_at IS NOT NULL AND published_at<=?) ORDER BY sort_order,slug").bind(current).all<StaticRow>(),
    db.prepare("SELECT slug,updated_at FROM pages WHERE portal='investebtc' ORDER BY sort_order,slug").all<StaticRow>(),
    db.prepare(`SELECT 1 FROM posts WHERE ${visible} AND tag=? LIMIT 1`).bind(current, WEEKLY_CRYPTO_TAG).first(),
  ]);
  return [
    { loc: absoluteUrl("/"), changefreq: "daily" },
    { loc: absoluteUrl("/contato"), changefreq: "monthly" },
    ...(categories.results ?? []).map((row) => ({
      loc: route("categoria", row.slug),
      changefreq: "daily" as const,
    })),
    ...(cities.results ?? []).map((row) => ({
      loc: route("mercado", row.slug),
      changefreq: "daily" as const,
    })),
    ...(pages.results ?? []).map((row) => ({
      loc: route("pagina", row.slug),
      lastmod: sitemapDate(row.updated_at),
      changefreq: "monthly" as const,
    })),
    ...(weeklyCrypto ? [{ loc: absoluteUrl("/analises/cripto-semanal"), changefreq: "weekly" as const }] : []),
  ];
}

export async function generalSitemapCount(db: D1Database, current: string, staticCount: number) {
  const row = await db
    .prepare(`SELECT COUNT(*) AS total FROM posts WHERE ${visible}`)
    .bind(current)
    .first<{ total: number }>();
  return staticCount + Number(row?.total ?? 0);
}

export async function generalSitemapPart(
  db: D1Database,
  current: string,
  part: number,
  staticUrls: SitemapUrl[],
) {
  const staticOffset = part === 1 ? staticUrls.length : 0;
  const postOffset = part === 1 ? 0 : (part - 1) * SITEMAP_URL_LIMIT - staticUrls.length;
  const available = SITEMAP_URL_LIMIT - staticOffset;
  const posts = await db
    .prepare(
      `SELECT slug,updated_at FROM posts WHERE ${visible} ORDER BY published_at DESC LIMIT ? OFFSET ?`,
    )
    .bind(current, available, Math.max(0, postOffset))
    .all<Pick<PostRow, "slug" | "updated_at">>();
  return [
    ...(part === 1 ? staticUrls : []),
    ...(posts.results ?? []).map((row) => ({
      loc: route("noticias", row.slug),
      lastmod: sitemapDate(row.updated_at),
      changefreq: "weekly" as const,
    })),
  ];
}

export async function hasEligibleNews(db: D1Database, current: string, since: string) {
  return Boolean(
    await db
      .prepare(`SELECT 1 FROM posts WHERE ${visible} AND published_at>=? LIMIT 1`)
      .bind(current, since)
      .first(),
  );
}

export async function newsSitemapUrls(db: D1Database, current: string, since: string) {
  const result = await db
    .prepare(
      `SELECT slug,title,published_at,updated_at FROM posts WHERE ${visible} AND published_at>=? ORDER BY published_at DESC LIMIT ?`,
    )
    .bind(current, since, NEWS_URL_LIMIT)
    .all<PostRow>();
  return (result.results ?? []).flatMap((post) => {
    const publicationDate = newsDate(post.published_at);
    return publicationDate
      ? [{ loc: route("noticias", post.slug), title: cleanTitle(post.title), publicationDate }]
      : [];
  });
}

export const newsWindowStart = (current = new Date()) =>
  new Date(current.getTime() - NEWS_WINDOW_MS).toISOString();

export function urlset(urls: SitemapUrl[]) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((item) => `<url><loc>${xml(item.loc)}</loc>${item.lastmod ? `<lastmod>${xml(item.lastmod)}</lastmod>` : ""}${item.changefreq ? `<changefreq>${item.changefreq}</changefreq>` : ""}</url>`).join("")}</urlset>`;
}

export function newsUrlset(urls: Array<{ loc: string; title: string; publicationDate: string }>, publicationName = SITE_NAME) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">${urls.map((item) => `<url><loc>${xml(item.loc)}</loc><news:news><news:publication><news:name>${xml(publicationName)}</news:name><news:language>pt</news:language></news:publication><news:publication_date>${xml(item.publicationDate)}</news:publication_date><news:title>${xml(cleanTitle(item.title))}</news:title></news:news></url>`).join("")}</urlset>`;
}

export function sitemapIndex(locations: string[]) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locations.map((location) => `<sitemap><loc>${xml(location)}</loc></sitemap>`).join("")}</sitemapindex>`;
}

export const sitemapHeaders = (maxAge: number) => ({
  "content-type": "application/xml; charset=utf-8",
  "cache-control": `public, max-age=${maxAge}, s-maxage=${maxAge}`,
});
