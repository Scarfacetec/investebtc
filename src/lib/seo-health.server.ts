import type { D1Database } from "./cloudflare.server";
import { absoluteUrl, SITE_URL } from "./format";

type AuditPost = { id: string; content: string; cover_url: string | null; sources_json: string | null };
type AuditItem = { postId: string; url: string; kind: "internal" | "external" | "image" };

const URL_PATTERN = /(?:href|src)=["']([^"']+)["']/gi;

function normalUrl(value: string) {
  try {
    return new URL(value, SITE_URL).href;
  } catch {
    return null;
  }
}

function isRuntimeOrSocialUrl(url: URL) {
  // These endpoints are rendered by the portal or protected by social networks.
  // Probing them from a Worker creates false negatives without helping editors.
  if (url.origin === SITE_URL && url.pathname.startsWith("/api/")) return true;
  return ["instagram.com", "www.instagram.com", "facebook.com", "www.facebook.com", "x.com", "twitter.com"].includes(url.hostname);
}

/** Extracts only crawlable http(s) links; data/blob/mailto links are irrelevant to SEO health. */
export function crawlableLinks(post: AuditPost): AuditItem[] {
  const urls = new Map<string, AuditItem>();
  const add = (raw: string | null | undefined, kind: AuditItem["kind"]) => {
    if (!raw || raw.startsWith("data:") || raw.startsWith("blob:")) return;
    const url = normalUrl(raw);
    if (!url || !url.startsWith("http")) return;
    const parsed = new URL(url);
    if (isRuntimeOrSocialUrl(parsed)) return;
    urls.set(url, { postId: post.id, url, kind: parsed.origin === SITE_URL ? "internal" : kind });
  };
  let match: RegExpExecArray | null;
  while ((match = URL_PATTERN.exec(post.content))) add(match[1], "external");
  add(post.cover_url, "image");
  try {
    const sources = JSON.parse(post.sources_json ?? "[]") as Array<{ url?: unknown }>;
    for (const source of sources) if (typeof source.url === "string") add(source.url, "external");
  } catch {
    // Invalid legacy source data should not abort the weekly audit.
  }
  return [...urls.values()];
}

async function inspect(url: string) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8_000);
  try {
    let response = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal });
    if (response.status === 405 || response.status === 403)
      response = await fetch(url, { method: "GET", redirect: "follow", signal: controller.signal });
    return { status: response.status, error: response.ok ? null : `HTTP ${response.status}` };
  } catch {
    return { status: null, error: "Não foi possível acessar o endereço" };
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Bounded weekly audit. It samples the newest 30 public stories and at most 80
 * URLs, which keeps scheduled execution and D1 writes predictable.
 */
export async function runSeoLinkAudit(db: D1Database) {
  const now = new Date().toISOString();
  const posts = (
    await db
      .prepare(
        "SELECT id,content,cover_url,sources_json FROM posts WHERE status IN ('published','scheduled') AND published_at IS NOT NULL AND published_at<=? ORDER BY published_at DESC LIMIT 30",
      )
      .bind(now)
      .all<AuditPost>()
  ).results;
  const items = posts.flatMap(crawlableLinks).slice(0, 80);
  const statements = [];
  for (const item of items) {
    const result = await inspect(item.url);
    statements.push(
      db
        .prepare(
          "INSERT INTO seo_link_audits(post_id,url,kind,http_status,error_message,checked_at) VALUES (?,?,?,?,?,?) ON CONFLICT(post_id,url) DO UPDATE SET kind=excluded.kind,http_status=excluded.http_status,error_message=excluded.error_message,checked_at=excluded.checked_at",
        )
        .bind(item.postId, item.url, item.kind, result.status, result.error, now),
    );
  }
  if (statements.length) await db.batch(statements);
  return { checked: items.length, checkedAt: now };
}

/** HTTP 429 means the source rate-limited the audit, not that its URL is broken. */
export const isSeoProblem = (status: number | null, error: string | null) =>
  Boolean(error) || status === null || (status >= 400 && status !== 429);

export const articlePath = (slug: string) => `/noticias/${encodeURIComponent(slug)}`;
