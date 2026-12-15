import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bindings, now } from "./cloudflare.server";
import { cachedPublic } from "./public-cache.server";
import { currentRankingDay } from "./read-rankings.server";
import { getRequest } from "@tanstack/react-start/server";

const id = () => crypto.randomUUID();

export const subscribeNewsletter = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ email: z.string().email().max(255) }).parse(d))
  .handler(async ({ data }) => {
    await bindings()
      .DB.prepare(
        "INSERT INTO newsletter_subscribers (id,email,consent,unsubscribed,created_at) VALUES (?,?,1,0,?) ON CONFLICT(email) DO UPDATE SET consent=1,unsubscribed=0",
      )
      .bind(id(), data.email.toLowerCase(), now())
      .run();
    return { ok: true };
  });

export const sendContactMessage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        kind: z.enum(["contato", "denuncia", "sugestao", "publicidade"]),
        name: z.string().trim().min(2).max(120),
        email: z.string().email().max(255).nullable(),
        phone: z.string().max(30).nullable(),
        message: z.string().trim().min(10).max(5000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await bindings()
      .DB.prepare(
        "INSERT INTO contact_messages (id,kind,name,email,phone,message,read,created_at) VALUES (?,?,?,?,?,?,0,?)",
      )
      .bind(id(), data.kind, data.name, data.email, data.phone, data.message, now())
      .run();
    return { ok: true };
  });

export const getMostRead = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) =>
    z
      .object({
        days: z.number().int().min(1).max(365),
        limit: z.number().int().min(1).max(20).default(5),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const rankingDay = currentRankingDay();
    const host=getRequest().headers.get("x-investe-original-host") ?? new URL(getRequest().url).hostname;
    const portal=host === "abc24horas.investebtc.com.br" ? "abc24horas" : "investebtc";
    return cachedPublic(`most-read-${rankingDay}-${data.days}-${data.limit}`, 86_400, async () => {
      const rows = await bindings()
        .DB.prepare(
          "SELECT p.id,p.title,p.slug,p.cover_url,r.views FROM post_read_rankings_daily r JOIN posts p ON p.id=r.post_id WHERE r.ranking_day=? AND r.window_days=? AND p.status IN ('published','scheduled') AND p.published_at<=? AND p.portal=? ORDER BY r.views DESC LIMIT ?",
        )
        .bind(rankingDay, data.days, now(), portal,data.limit)
        .all();
      return rows.results ?? [];
    }, 172_800);
  });

export const getBanners = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) =>
    z.object({ position: z.string().min(1).max(80).optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    return cachedPublic(
      data.position ? `banners-${encodeURIComponent(data.position)}` : "banners-all",
      600,
      async () => {
        const current = now();
        const rows = data.position
          ? await bindings()
              .DB.prepare(
                "SELECT * FROM banners WHERE position=? AND status='active' AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?) ORDER BY sort_order",
              )
              .bind(data.position, current, current)
              .all()
          : await bindings()
              .DB.prepare(
                "SELECT * FROM banners WHERE status='active' AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?) ORDER BY sort_order",
              )
              .bind(current, current)
              .all();
        return rows.results ?? [];
      },
    );
  });

export const registerPostView = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ postId: z.string().min(1).max(100) }).parse(d))
  .handler(async ({ data }) => {
    const db = bindings().DB;
    const current = now();
    const post = await db
      .prepare(
        "SELECT id FROM posts WHERE id=? AND status IN ('published','scheduled') AND published_at<=?",
      )
      .bind(data.postId, current)
      .first();
    if (post)
      await db
        .prepare(
          "INSERT INTO post_view_daily(day,post_id,views) VALUES (?,?,1) ON CONFLICT(day,post_id) DO UPDATE SET views=views+1",
        )
        .bind(current.slice(0, 10), data.postId)
        .run();
    return { ok: true };
  });

export const registerBannerEvent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({ bannerId: z.string().min(1).max(100), kind: z.enum(["impression", "click"]) })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const column = data.kind === "click" ? "clicks" : "impressions";
    const current = now();
    await bindings()
      .DB.prepare(
        `UPDATE banners SET ${column}=${column}+1 WHERE id=? AND status='active' AND (starts_at IS NULL OR starts_at<=?) AND (ends_at IS NULL OR ends_at>?)`,
      )
      .bind(data.bannerId, current, current)
      .run();
    return { ok: true };
  });
