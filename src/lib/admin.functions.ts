import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bindings, now } from "./cloudflare.server";
import { sessionUser } from "./auth.server";
import { hashPassword } from "./auth.server";
import { slugify } from "./format";
import {
  publishDueSocialPosts,
  queueSocialPublications,
  SOCIAL_PLATFORMS,
} from "./social-publishing.server";
import { notifyIndexNow } from "./indexnow.server";
import { articlePath, isSeoProblem, runSeoLinkAudit } from "./seo-health.server";

async function adminDb() {
  const user = await sessionUser();
  if (user?.role !== "admin") throw new Error("Acesso não autorizado.");
  return bindings().DB;
}

async function newsDb() {
  const user = await sessionUser();
  if (!user || (user.role !== "admin" && user.portal_access !== "abc24horas")) throw new Error("Acesso não autorizado.");
  return { db: bindings().DB, portal: user.role === "admin" ? null : "abc24horas" };
}
const portalInput = (d:unknown) => z.object({portal:z.enum(["investebtc","abc24horas"]).default("investebtc")}).parse(d??{});

const isHttpUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};
// Images stored in the private R2 bucket are served through this same-origin route.
// They are valid browser URLs even though they are not absolute URLs.
const bannerImageUrl = z
  .string()
  .trim()
  .min(1)
  .max(1000)
  .refine(
    (value) => value.startsWith("/api/media?key=") || isHttpUrl(value),
    "Envie uma imagem do painel ou informe uma URL http(s) válida.",
  );
const bannerDestinationUrl = z
  .string()
  .trim()
  .min(1)
  .max(1000)
  .refine(isHttpUrl, "Informe uma URL http(s) válida.");
const bannerPosition = z.enum([
  "topo",
  "abaixo-manchetes",
  "entre-noticias",
  "lateral",
  "materia-meio",
  "materia-final",
  "rodape",
]);

export type SocialLink = {
  platform: "instagram" | "facebook" | "x" | "youtube" | "linkedin" | "tiktok";
  url: string;
  enabled: number;
  sort_order: number;
};

export const getAdminSocialLinks = createServerFn({ method: "GET" }).inputValidator((d: unknown) => z.object({portal:z.enum(["investebtc","abc24horas"]).default("investebtc")}).parse(d ?? {})).handler(
  async ({ data }) =>
    (
      await (
        await adminDb()
      )
        .prepare(`SELECT platform,url,enabled,sort_order FROM ${data.portal === "abc24horas" ? "abc_social_links" : "social_links"} ORDER BY sort_order`)
        .all<SocialLink>()
    ).results,
);

export const saveAdminSocialLink = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        platform: z.enum(["instagram", "facebook", "x", "youtube", "linkedin", "tiktok"]),
        url: z.string().trim().max(500),
        enabled: z.boolean(),
        sort_order: z.number().int().min(0).max(99),
        portal: z.enum(["investebtc", "abc24horas"]).default("investebtc"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await adminDb();
    await db
      .prepare(`UPDATE ${data.portal === "abc24horas" ? "abc_social_links" : "social_links"} SET url=?,enabled=?,sort_order=?,updated_at=? WHERE platform=?`)
      .bind(data.url, Number(data.enabled), data.sort_order, now(), data.platform)
      .run();
  });

export type AdminPage = {
  id: string;
  slug: string;
  title: string;
  content: string;
  placement: "footer" | "fixed";
  sort_order: number;
  updated_at: string;
};
export const getAdminPages = createServerFn({ method: "GET" }).handler(
  async () =>
    (
      await (
        await adminDb()
      )
        .prepare(
          "SELECT id,slug,title,content,placement,sort_order,updated_at FROM pages ORDER BY placement,sort_order,title",
        )
        .all<AdminPage>()
    ).results,
);

export const saveAdminPage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1).max(120),
        title: z.string().trim().min(2).max(180),
        content: z.string().max(100_000),
        placement: z.enum(["footer", "fixed"]),
        sortOrder: z.number().int().min(0).max(999),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await (
      await adminDb()
    )
      .prepare(
        "UPDATE pages SET title=?,content=?,placement=?,sort_order=?,updated_at=? WHERE id=?",
      )
      .bind(data.title, data.content, data.placement, data.sortOrder, now(), data.id)
      .run();
  });

export const createAdminPage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        title: z.string().trim().min(2).max(180),
        slug: z.string().trim().min(2).max(100),
        placement: z.enum(["footer", "fixed"]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await adminDb();
    const slug = slugify(data.slug);
    const existing = await db.prepare("SELECT id FROM pages WHERE slug=?").bind(slug).first();
    if (existing) throw new Error("Já existe uma página com esse endereço.");
    const page: AdminPage = {
      id: crypto.randomUUID(),
      slug,
      title: data.title,
      content: "<p></p>",
      placement: data.placement,
      sort_order: 99,
      updated_at: now(),
    };
    await db
      .prepare(
        "INSERT INTO pages (id,slug,title,content,placement,sort_order,updated_at) VALUES (?,?,?,?,?,?,?)",
      )
      .bind(
        page.id,
        page.slug,
        page.title,
        page.content,
        page.placement,
        page.sort_order,
        page.updated_at,
      )
      .run();
    return page;
  });
export const deleteAdminPage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    await (await adminDb()).prepare("DELETE FROM pages WHERE id=?").bind(data.id).run();
  });

export type Partner = {
  id: string;
  name: string;
  logo_url: string | null;
  link_url: string;
  enabled: number;
  sort_order: number;
};
export const getAdminPartners = createServerFn({ method: "GET" }).handler(
  async () =>
    (
      await (
        await adminDb()
      )
        .prepare(
          "SELECT id,name,logo_url,link_url,enabled,sort_order FROM partners ORDER BY sort_order,name",
        )
        .all<Partner>()
    ).results,
);
export const createAdminPartner = createServerFn({ method: "POST" }).handler(async () => {
  const db = await adminDb();
  const id = crypto.randomUUID();
  const timestamp = now();
  await db
    .prepare(
      "INSERT INTO partners (id,name,logo_url,link_url,enabled,sort_order,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?)",
    )
    .bind(id, "Novo parceiro", null, "https://", 0, 99, timestamp, timestamp)
    .run();
  return { id };
});
export const saveAdminPartner = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1).max(120),
        name: z.string().trim().min(2).max(120),
        logoUrl: z.string().max(1000).nullable(),
        linkUrl: z.string().trim().url().max(500),
        enabled: z.boolean(),
        sortOrder: z.number().int().min(0).max(999),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    await (
      await adminDb()
    )
      .prepare(
        "UPDATE partners SET name=?,logo_url=?,link_url=?,enabled=?,sort_order=?,updated_at=? WHERE id=?",
      )
      .bind(
        data.name,
        data.logoUrl,
        data.linkUrl,
        Number(data.enabled),
        data.sortOrder,
        now(),
        data.id,
      )
      .run();
  });
export const deleteAdminPartner = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    await (await adminDb()).prepare("DELETE FROM partners WHERE id=?").bind(data.id).run();
  });

export type AuthorUser = {
  id: string;
  email: string;
  role: "admin" | "editor";
  display_name: string | null;
  job_title: string | null;
  instagram_url: string | null;
  avatar_url: string | null;
};
export const getAdminUsers = createServerFn({ method: "GET" }).handler(
  async () =>
    (
      await (
        await adminDb()
      )
        .prepare(
          "SELECT id,email,role,display_name,job_title,instagram_url,avatar_url FROM users ORDER BY created_at DESC",
        )
        .all<AuthorUser>()
    ).results,
);
export const createAdminUser = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        email: z.string().email().max(255),
        password: z.string().min(8).max(200),
        displayName: z.string().trim().min(2).max(120),
        jobTitle: z.string().trim().max(120),
        instagramUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
        avatarUrl: z.string().max(1000).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await adminDb();
    const id = crypto.randomUUID();
    try {
      await db
        .prepare(
          "INSERT INTO users (id,email,password_hash,role,display_name,job_title,instagram_url,avatar_url,created_at) VALUES (?,?,?,?,?,?,?,?,?)",
        )
        .bind(
          id,
          data.email.toLowerCase(),
          await hashPassword(data.password),
          "editor",
          data.displayName,
          data.jobTitle || null,
          data.instagramUrl || null,
          data.avatarUrl,
          now(),
        )
        .run();
    } catch {
      throw new Error("Já existe um usuário com este e-mail.");
    }
    return { id };
  });
export const updateAdminUser = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({
    id: z.string().min(1).max(120),
    email: z.string().trim().email().max(255),
    displayName: z.string().trim().min(2).max(120),
    jobTitle: z.string().trim().max(120),
    instagramUrl: z.string().trim().max(500).refine(value => !value || isHttpUrl(value), "Informe um link http(s) válido para o Instagram."),
    avatarUrl: bannerImageUrl.nullable(),
    password: z.string().min(8).max(200).optional().or(z.literal("")),
  }).parse(d))
  .handler(async ({ data }) => {
    const db = await adminDb();
    const existing = await db.prepare("SELECT id FROM users WHERE id=?").bind(data.id).first();
    if (!existing) throw new Error("Autor não encontrado.");
    const values = [data.email.toLowerCase(), data.displayName, data.jobTitle || null, data.instagramUrl || null, data.avatarUrl];
    let passwordClause = "";
    if (data.password) {
      passwordClause = ",password_hash=?";
      values.push(await hashPassword(data.password));
    }
    try {
      // Keep the ID, role and portal permissions, including existing signature links.
      await db.prepare(`UPDATE users SET email=?,display_name=?,job_title=?,instagram_url=?,avatar_url=?${passwordClause} WHERE id=?`)
        .bind(...values, data.id).run();
    } catch (error) {
      if (/UNIQUE constraint failed: users\.email/i.test(String(error instanceof Error ? error.message : error)))
        throw new Error("Já existe um usuário com este e-mail.");
      throw new Error("Não foi possível atualizar o autor. Tente novamente.");
    }
    return { id: data.id };
  });
export const getMyAuthorProfile = createServerFn({ method: "GET" }).handler(async () => {
  const user = await sessionUser();
  if (!user) throw new Error("Acesso não autorizado.");
  return await bindings()
    .DB.prepare("SELECT id,display_name,job_title,instagram_url,avatar_url FROM users WHERE id=?")
    .bind(user.id)
    .first<
      Pick<AuthorUser, "id" | "display_name" | "job_title" | "instagram_url" | "avatar_url">
    >();
});
export type SignatureAuthor = Pick<
  AuthorUser,
  "id" | "email" | "display_name" | "job_title" | "instagram_url" | "avatar_url"
>;
/** Administrators can insert any registered author's signature; editors see only their own. */
export const getSignatureAuthors = createServerFn({ method: "GET" }).handler(async () => {
  const user = await sessionUser();
  if (!user) throw new Error("Acesso não autorizado.");
  const db = bindings().DB;
  const query =
    user.role === "admin"
      ? db.prepare(
          "SELECT id,email,display_name,job_title,instagram_url,avatar_url FROM users ORDER BY display_name,email",
        )
      : db
          .prepare(
            "SELECT id,email,display_name,job_title,instagram_url,avatar_url FROM users WHERE id=?",
          )
          .bind(user.id);
  return (await query.all<SignatureAuthor>()).results ?? [];
});

export const getAdminContentMeta = createServerFn({ method: "GET" }).inputValidator(portalInput).handler(async ({data}) => {
  const { db, portal:restricted } = await newsDb();
  const portal=restricted ?? data?.portal ?? "investebtc";
  const [cats, cities] = await Promise.all([
    db.prepare(`SELECT id,name,portal FROM categories ${portal ? "WHERE portal=?" : ""} ORDER BY sort_order,name`).bind(...(portal ? [portal] : [])).all(),
    db.prepare(`SELECT id,name,portal,region FROM cities ${portal ? "WHERE portal=?" : ""} ORDER BY sort_order,name`).bind(...(portal ? [portal] : [])).all(),
  ]);
  return { cats: cats.results ?? [], cities: cities.results ?? [] };
});

export type AdminPost = {
  id: string;
  title: string;
  slug: string;
  status: "draft" | "published" | "scheduled";
  published_at: string | null;
  updated_at: string;
  view_count: number;
  category_id: string | null;
  city_id: string | null;
  category_name: string | null;
  city_name: string | null;
  facebook_status: string | null;
  facebook_error: string | null;
  instagram_status: string | null;
  instagram_error: string | null;
};
export const getAdminPosts = createServerFn({ method: "GET" }).inputValidator(portalInput).handler(
  async ({data}) => {
    const { db, portal:restricted } = await newsDb(); const portal=restricted ?? data?.portal ?? "investebtc"; return (
      await (
        db
      )
        .prepare(
          `SELECT p.id,p.title,p.slug,p.status,p.published_at,p.updated_at,p.view_count,p.category_id,p.city_id,c.name AS category_name,ci.name AS city_name,fb.status AS facebook_status,fb.error_message AS facebook_error,ig.status AS instagram_status,ig.error_message AS instagram_error FROM posts p LEFT JOIN categories c ON c.id=p.category_id LEFT JOIN cities ci ON ci.id=p.city_id LEFT JOIN social_publications fb ON fb.post_id=p.id AND fb.platform='facebook' LEFT JOIN social_publications ig ON ig.post_id=p.id AND ig.platform='instagram' ${portal ? "WHERE p.portal=?" : ""} ORDER BY p.updated_at DESC LIMIT 100`,
        )
        .bind(...(portal ? [portal] : []))
        .all<AdminPost>()
    ).results ?? []; },
);
export const deleteAdminPost = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const { db, portal } = await newsDb();
    const post = await db
      .prepare(`SELECT slug,status,published_at,portal FROM posts WHERE id=? ${portal ? "AND portal=?" : ""}`)
      .bind(data.id, ...(portal ? [portal] : []))
      .first<{ slug: string; status: string; published_at: string | null; portal:string }>();
    if (!post) throw new Error("Notícia não encontrada ou acesso não autorizado.");
    await db.batch([
      db.prepare("DELETE FROM posts_search WHERE post_id=?").bind(data.id),
      db.prepare("DELETE FROM posts WHERE id=?").bind(data.id),
    ]);
    if (post && post.status !== "draft" && post.published_at && new Date(post.published_at) <= new Date())
      await notifyIndexNow(articlePath(post.slug),post.portal);
  });
export const toggleAdminPost = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1).max(120),
        status: z.enum(["draft", "published", "scheduled"]),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const published = data.status === "draft";
    const { db, portal } = await newsDb();
    await (
      db
    )
      .prepare(`UPDATE posts SET status=?,published_at=?,updated_at=? WHERE id=? ${portal ? "AND portal=?" : ""}`)
      .bind(published ? "published" : "draft", published ? now() : null, now(), data.id, ...(portal ? [portal] : []))
      .run();
  });
export const duplicateAdminPost = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const { db, portal } = await newsDb();
    const post = await db
      .prepare(`SELECT * FROM posts WHERE id=? ${portal ? "AND portal=?" : ""}`)
      .bind(data.id, ...(portal ? [portal] : []))
      .first<Record<string, unknown>>();
    if (!post) throw new Error("Notícia não encontrada.");
    const id = crypto.randomUUID();
    const timestamp = now();
    const slug = `${String(post.slug)}-copia-${Date.now().toString(36)}`;
    await db
      .prepare(
        "INSERT INTO posts (id,title,subtitle,slug,excerpt,content,cover_url,instagram_image_url,cover_video_url,cover_credit,cover_caption,author,category_id,city_id,status,published_at,tag,featured_position,featured_until,seo_title,seo_description,view_count,created_at,updated_at,portal) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'draft',NULL,?,?,NULL,?,?,0,?,?,?)",
      )
      .bind(
        id,
        `${post.title} (cópia)`,
        post.subtitle,
        slug,
        post.excerpt,
        post.content,
        post.cover_url,
        post.instagram_image_url,
        post.cover_video_url,
        post.cover_credit,
        post.cover_caption,
        post.author,
        post.category_id,
        post.city_id,
        post.tag,
        null,
        post.seo_title,
        post.seo_description,
        timestamp,
        timestamp,
        post.portal ?? portal ?? "investebtc",
      )
      .run();
    return { id };
  });
export const getAdminPostDetail = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(d))
  .handler(
    async ({ data }) => { const { db, portal } = await newsDb(); return await (
        db
      )
        .prepare(`SELECT * FROM posts WHERE id=? ${portal ? "AND portal=?" : ""}`)
        .bind(data.id, ...(portal ? [portal] : []))
        .first<Record<string, unknown>>(); },
  );

/** Exact duplicate titles are an editorial warning, never a publishing block. */
export const getAdminTitleMatches = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) =>
    z.object({ title: z.string().trim().max(300), excludeId: z.string().max(120).optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    if (data.title.length < 5) return [] as Array<{ id: string; title: string; slug: string }>;
    const { db, portal } = await newsDb();
    return (
      await (
        db
      )
        .prepare(`SELECT id,title,slug FROM posts WHERE lower(trim(title))=lower(?) AND id<>? ${portal ? "AND portal=?" : ""} LIMIT 3`)
        .bind(data.title, data.excludeId ?? "", ...(portal ? [portal] : []))
        .all<{ id: string; title: string; slug: string }>()
    ).results ?? [];
  });
export const getAdminPostSocialPublications = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(d))
  .handler(
    async ({ data }) => { const {db,portal} = await newsDb(); if (portal) return []; return (
        await (
          db
        )
          .prepare(
            "SELECT platform,status,error_message,published_at FROM social_publications WHERE post_id=? ORDER BY platform",
          )
          .bind(data.id)
          .all<{
            platform: "facebook" | "instagram" | "x";
            status: string;
            error_message: string | null;
            published_at: string | null;
          }>()
      ).results ?? []; },
  );
export const processAdminPostSocialQueue = createServerFn({method: "POST"})
  .inputValidator((data: unknown) => z.object({id: z.string().min(1).max(120)}).parse(data))
  .handler(async ({data}) => {
    const {portal} = await newsDb();
    if (portal) throw new Error("Publicação nas redes sociais reservada ao administrador.");
    // Drain queued entries only: unlike explicit republication this must never
    // reset a delivered post, even if the browser is showing an older status.
    await publishDueSocialPosts(bindings(), data.id);
  });
export const republishAdminPostSocialPublication = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1).max(120),
        platform: z.enum(SOCIAL_PLATFORMS),
        instagramImageUrl: z.string().max(2048).startsWith("/api/media?key=instagram%2Fjpeg%2F").optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { db, portal } = await newsDb();
    if (portal) throw new Error("Publicação nas redes sociais reservada ao administrador.");
    const post = await db
      .prepare("SELECT status,published_at FROM posts WHERE id=?")
      .bind(data.id)
      .first<{ status: string; published_at: string | null }>();
    if (!post || post.status !== "published" || !post.published_at || new Date(post.published_at) > new Date())
      throw new Error("A notícia precisa estar publicada antes de reenviar para uma rede social.");

    const timestamp = now();
    if (data.platform === "instagram" && data.instagramImageUrl)
      await db.prepare("UPDATE posts SET instagram_image_url=? WHERE id=?")
        .bind(data.instagramImageUrl, data.id).run();
    await db
      .prepare(
        "INSERT INTO social_publications(id,post_id,platform,status,error_message,external_id,published_at,created_at,updated_at) VALUES (?,?,?,'queued',NULL,NULL,NULL,?,?) ON CONFLICT(post_id,platform) DO UPDATE SET status='queued',error_message=NULL,external_id=NULL,published_at=NULL,updated_at=excluded.updated_at",
      )
      .bind(crypto.randomUUID(), data.id, data.platform, timestamp, timestamp)
      .run();
    await publishDueSocialPosts(bindings(), data.id);
  });
export const saveAdminPost = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().optional(),
        title: z.string().trim().min(5).max(300),
        subtitle: z.string().nullable(),
        slug: z.string().trim().min(2).max(200),
        excerpt: z.string().nullable(),
        content: z.string().max(200000),
        coverUrl: z.string().nullable(),
        instagramImageUrl: z.string().nullable(),
        coverVideoUrl: z.string().nullable(),
        coverCredit: z.string().nullable(),
        coverCaption: z.string().nullable(),
        author: z.string().min(2).max(160),
        categoryId: z.string().nullable(),
        cityId: z.string().nullable(),
        tag: z.string().nullable(),
        sources: z
          .array(
            z.object({
              name: z.string().trim().min(2).max(160),
              url: z.string().trim().url().max(1000).or(z.literal("")),
            }),
          )
          .max(12),
        seoTitle: z.string().nullable(),
        seoDescription: z.string().nullable(),
        featured: z.boolean(),
        featuredPosition: z.number().int().nullable(),
        status: z.enum(["draft", "published", "scheduled"]),
        publishedAt: z.string().nullable(),
        socialPlatforms: z.array(z.enum(SOCIAL_PLATFORMS)).max(3).default([]),
        portal: z.enum(["investebtc","abc24horas"]).default("investebtc"),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { db, portal } = await newsDb();
    const id = data.id ?? crypto.randomUUID();
    const previous = data.id
      ? await db
          .prepare(`SELECT slug,status,published_at,portal FROM posts WHERE id=? ${portal ? "AND portal=?" : ""}`)
          .bind(data.id, ...(portal ? [portal] : []))
          .first<{ slug: string; status: string; published_at: string | null; portal:string }>()
      : null;
    if (data.id && !previous) throw new Error("Notícia não encontrada ou acesso não autorizado.");
    const targetPortal=portal ?? previous?.portal ?? data.portal ?? "investebtc";
    if (portal) {
      if (!data.categoryId || !(await db.prepare("SELECT id FROM categories WHERE id=? AND portal=?").bind(data.categoryId, portal).first())) throw new Error("Selecione uma categoria do ABC 24 Horas.");
      if (data.socialPlatforms.length) throw new Error("Publicação nas redes sociais reservada ao administrador.");
      if (data.cityId && !(await db.prepare("SELECT id FROM cities WHERE id=? AND portal=? AND active=1").bind(data.cityId,portal).first())) throw new Error("Selecione uma cidade do ABC 24 Horas.");
    }
    if (!portal) {
      if(data.categoryId && !(await db.prepare("SELECT id FROM categories WHERE id=? AND portal=?").bind(data.categoryId,targetPortal).first())) throw new Error("A categoria deve pertencer ao portal selecionado.");
      if(data.cityId && !(await db.prepare("SELECT id FROM cities WHERE id=? AND portal=?").bind(data.cityId,targetPortal).first())) throw new Error("A cidade ou mercado deve pertencer ao portal selecionado.");
    }
    const duplicate = await db
      .prepare("SELECT id FROM posts WHERE slug=? AND id<>?")
      .bind(data.slug, data.id ?? "")
      .first();
    if (duplicate) throw new Error("Já existe uma notícia com este endereço.");
    if (data.status !== "draft" && !data.coverUrl)
      throw new Error("Envie uma imagem de capa antes de publicar ou agendar a notícia.");
    if (data.status !== "draft" && !data.sources.some((source) => source.name.trim()))
      throw new Error("Cadastre ao menos uma fonte antes de publicar ou agendar a notícia.");
    let position = data.featured ? data.featuredPosition : null;
    if (data.featured && position === null)
      position =
        Number(
          (
            await db
              .prepare("SELECT COALESCE(MAX(featured_position),0) AS value FROM posts")
              .first<{ value: number }>()
          )?.value ?? 0,
        ) + 1;
    const timestamp = now();
    await db.batch([
      db
        .prepare(
          "INSERT INTO posts (id,title,subtitle,slug,excerpt,content,cover_url,instagram_image_url,cover_video_url,cover_credit,cover_caption,author,category_id,city_id,status,published_at,tag,featured_position,sources_json,seo_title,seo_description,view_count,created_at,updated_at,portal) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, ?,0,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,subtitle=excluded.subtitle,slug=excluded.slug,excerpt=excluded.excerpt,content=excluded.content,cover_url=excluded.cover_url,instagram_image_url=excluded.instagram_image_url,cover_video_url=excluded.cover_video_url,cover_credit=excluded.cover_credit,cover_caption=excluded.cover_caption,author=excluded.author,category_id=excluded.category_id,city_id=excluded.city_id,status=excluded.status,published_at=excluded.published_at,tag=excluded.tag,featured_position=excluded.featured_position,sources_json=excluded.sources_json,seo_title=excluded.seo_title,seo_description=excluded.seo_description,updated_at=excluded.updated_at",
        )
        .bind(
          id,
          data.title,
          data.subtitle,
          data.slug,
          data.excerpt,
          data.content,
          data.coverUrl,
          data.instagramImageUrl,
          data.coverVideoUrl,
          data.coverCredit,
          data.coverCaption,
          data.author,
          data.categoryId,
          data.cityId,
          data.status,
          data.publishedAt,
          data.tag,
          position,
          JSON.stringify(data.sources),
          data.seoTitle?.trim() || data.title,
          data.seoDescription,
          timestamp,
          timestamp,
          targetPortal,
        ),
      db.prepare("DELETE FROM posts_search WHERE post_id=?").bind(id),
      db
        .prepare("INSERT INTO posts_search(post_id,title,excerpt,subtitle) VALUES (?,?,?,?)")
        .bind(id, data.title, data.excerpt ?? "", data.subtitle ?? ""),
    ]);
    if (data.socialPlatforms.length) {
      await queueSocialPublications(db, id, data.socialPlatforms);
      if (
        data.status === "published" &&
        data.publishedAt &&
        new Date(data.publishedAt) <= new Date()
      )
        await publishDueSocialPosts(bindings(), id);
    }
    const wasPublic = Boolean(
      previous && previous.status !== "draft" && previous.published_at && new Date(previous.published_at) <= new Date(),
    );
    const isPublic = data.status !== "draft" && Boolean(data.publishedAt) && new Date(data.publishedAt!) <= new Date();
    if (wasPublic && previous!.slug !== data.slug) await notifyIndexNow(articlePath(previous!.slug),previous!.portal);
    if (wasPublic || isPublic) await notifyIndexNow(articlePath(data.slug),targetPortal);
    return { id };
  });

export type SeoHealth = {
  generatedAt: string;
  sitemap: { general: string; news: string; index: string; published: number; newsEligible: number };
  robots: string;
  metadata: Array<{ id: string; title: string; slug: string; cover_url: string | null; seo_title: string | null; seo_description: string | null; published_at: string | null }>;
  links: Array<{ post_id: string; title: string; url: string; kind: string; http_status: number | null; error_message: string | null; checked_at: string }>;
  lastAudit: string | null;
};

export const getAdminSeoHealth = createServerFn({ method: "GET" }).handler(async () => {
  const db = await adminDb();
  const current = now();
  const [published, newsEligible, metadata, links, lastAudit] = await Promise.all([
    db.prepare("SELECT COUNT(*) AS total FROM posts WHERE status IN ('published','scheduled') AND published_at IS NOT NULL AND published_at<=?").bind(current).first<{ total: number }>(),
    db.prepare("SELECT COUNT(*) AS total FROM posts WHERE status IN ('published','scheduled') AND published_at>=? AND published_at<=?").bind(new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(), current).first<{ total: number }>(),
    db.prepare("SELECT id,title,slug,cover_url,seo_title,seo_description,published_at FROM posts WHERE status IN ('published','scheduled') AND published_at IS NOT NULL AND published_at<=? ORDER BY published_at DESC LIMIT 20").bind(current).all<SeoHealth["metadata"][number]>(),
    db.prepare("SELECT a.post_id,p.title,a.url,a.kind,a.http_status,a.error_message,a.checked_at FROM seo_link_audits a JOIN posts p ON p.id=a.post_id WHERE (a.http_status>=400 AND a.http_status<>429) OR a.http_status IS NULL OR a.error_message IS NOT NULL ORDER BY a.checked_at DESC LIMIT 50").all<SeoHealth["links"][number]>(),
    db.prepare("SELECT MAX(checked_at) AS checked_at FROM seo_link_audits").first<{ checked_at: string | null }>(),
  ]);
  return {
    generatedAt: current,
    sitemap: {
      general: "https://investebtc.com.br/sitemap.xml",
      news: "https://investebtc.com.br/sitemap-news.xml",
      index: "https://investebtc.com.br/sitemap-index.xml",
      published: Number(published?.total ?? 0),
      newsEligible: Number(newsEligible?.total ?? 0),
    },
    robots: "https://investebtc.com.br/robots.txt",
    metadata: metadata.results ?? [],
    links: (links.results ?? []).filter((link) => isSeoProblem(link.http_status, link.error_message)),
    lastAudit: lastAudit?.checked_at ?? null,
  } satisfies SeoHealth;
});

/** Manual run remains bounded exactly like the weekly Worker audit. */
export const runAdminSeoAudit = createServerFn({ method: "POST" }).handler(async () =>
  runSeoLinkAudit(await adminDb()),
);

export type AdminBanner = {
  id: string;
  name: string;
  advertiser: string | null;
  image_url: string;
  mobile_image_url: string | null;
  link_url: string | null;
  alt_text: string;
  position: string;
  starts_at: string | null;
  ends_at: string | null;
  status: "active" | "paused";
  sort_order: number;
  notes: string | null;
  is_sponsored: number;
  new_tab: number;
  impressions: number;
  clicks: number;
};
export const getAdminBanners = createServerFn({ method: "GET" }).handler(
  async () =>
    (
      await (
        await adminDb()
      )
        .prepare("SELECT * FROM banners ORDER BY position,sort_order")
        .all<AdminBanner>()
    ).results ?? [],
);
export const saveAdminBanner = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().optional(),
        name: z.string().trim().min(2).max(180),
        advertiser: z.string().max(180).nullable(),
        imageUrl: bannerImageUrl,
        mobileImageUrl: bannerImageUrl.nullable(),
        linkUrl: bannerDestinationUrl.nullable(),
        altText: z.string().max(300),
        position: bannerPosition,
        startsAt: z.string().nullable(),
        endsAt: z.string().nullable(),
        status: z.enum(["active", "paused"]),
        sortOrder: z.number().int().min(0).max(999),
        notes: z.string().max(5000).nullable(),
        sponsored: z.boolean(),
        newTab: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (data.startsAt && !Number.isFinite(Date.parse(data.startsAt)))
      throw new Error("Data de início inválida.");
    if (data.endsAt && !Number.isFinite(Date.parse(data.endsAt)))
      throw new Error("Data de fim inválida.");
    if (data.startsAt && data.endsAt && Date.parse(data.endsAt) <= Date.parse(data.startsAt))
      throw new Error("O fim da veiculação deve ser posterior ao início.");
    const db = await adminDb();
    const id = data.id ?? crypto.randomUUID();
    await db
      .prepare(
        "INSERT INTO banners (id,name,advertiser,image_url,mobile_image_url,link_url,alt_text,position,starts_at,ends_at,status,sort_order,notes,is_sponsored,new_tab,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,advertiser=excluded.advertiser,image_url=excluded.image_url,mobile_image_url=excluded.mobile_image_url,link_url=excluded.link_url,alt_text=excluded.alt_text,position=excluded.position,starts_at=excluded.starts_at,ends_at=excluded.ends_at,status=excluded.status,sort_order=excluded.sort_order,notes=excluded.notes,is_sponsored=excluded.is_sponsored,new_tab=excluded.new_tab",
      )
      .bind(
        id,
        data.name,
        data.advertiser,
        data.imageUrl,
        data.mobileImageUrl,
        data.linkUrl,
        data.altText,
        data.position,
        data.startsAt,
        data.endsAt,
        data.status,
        data.sortOrder,
        data.notes,
        Number(data.sponsored),
        Number(data.newTab),
        now(),
      )
      .run();
    return { id };
  });
export const deleteAdminBanner = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    await (await adminDb()).prepare("DELETE FROM banners WHERE id=?").bind(data.id).run();
  });
export const toggleAdminBanner = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().min(1).max(120), status: z.enum(["active", "paused"]) }).parse(d),
  )
  .handler(async ({ data }) => {
    await (
      await adminDb()
    )
      .prepare("UPDATE banners SET status=? WHERE id=?")
      .bind(data.status === "active" ? "paused" : "active", data.id)
      .run();
  });

export const getAdminDashboard = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ days: z.number().int().min(1).max(365) }).parse(d))
  .handler(async ({ data }) => {
    const db = await adminDb();
    const since = new Date(Date.now() - data.days * 86400000).toISOString();
    const current = now();
    const count = async (sql: string, values: unknown[] = []) =>
      Number(
        (
          await db
            .prepare(sql)
            .bind(...values)
            .first<{ total: number }>()
        )?.total ?? 0,
      );
    const [pub, drafts, sched, cats, banners, views, subs, msgs, recent, top, ads] =
      await Promise.all([
        count(
          "SELECT COUNT(*) AS total FROM posts WHERE status IN ('published','scheduled') AND published_at<=?",
          [current],
        ),
        count("SELECT COUNT(*) AS total FROM posts WHERE status='draft'"),
        count("SELECT COUNT(*) AS total FROM posts WHERE status='scheduled' AND published_at>?", [
          current,
        ]),
        count("SELECT COUNT(*) AS total FROM categories"),
        count("SELECT COUNT(*) AS total FROM banners WHERE status='active'"),
        count("SELECT COALESCE(SUM(views),0) AS total FROM post_view_daily WHERE day>=?", [
          since.slice(0, 10),
        ]),
        count("SELECT COUNT(*) AS total FROM newsletter_subscribers WHERE unsubscribed=0"),
        count("SELECT COUNT(*) AS total FROM contact_messages WHERE read=0"),
        db.prepare("SELECT id,title,updated_at FROM posts ORDER BY updated_at DESC LIMIT 8").all(),
        db
          .prepare(
            "SELECT p.id,p.title,SUM(v.views) AS views FROM post_view_daily v JOIN posts p ON p.id=v.post_id WHERE v.day>=? GROUP BY p.id ORDER BY views DESC LIMIT 8",
          )
          .bind(since.slice(0, 10))
          .all(),
        db
          .prepare(
            "SELECT id,name,position,status,impressions,clicks FROM banners ORDER BY created_at DESC LIMIT 20",
          )
          .all(),
      ]);
    return {
      pub,
      drafts,
      sched,
      cats,
      banners,
      views,
      subs,
      msgs,
      recent: recent.results ?? [],
      top: top.results ?? [],
      ads: ads.results ?? [],
    };
  });

type AdminTaxonomy = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
  active: number;
  show_on_home?: number;
  home_count?: number;
  region?: string;
};
export const getAdminTaxonomy = createServerFn({ method: "GET" }).inputValidator(portalInput).handler(async ({data}) => {
  const db = await adminDb();
  const [cats, cities] = await Promise.all([
    db
      .prepare(
        "SELECT id,name,slug,sort_order,active,show_on_home,home_count FROM categories WHERE portal=? ORDER BY sort_order,name",
      )
      .bind(data.portal)
      .all<AdminTaxonomy>(),
    db
      .prepare("SELECT id,name,slug,sort_order,active,region FROM cities WHERE portal=? ORDER BY sort_order,name")
      .bind(data.portal)
      .all<AdminTaxonomy>(),
  ]);
  return { cats: cats.results ?? [], cities: cities.results ?? [] };
});
export const saveAdminTaxonomy = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        table: z.enum(["categories", "cities"]),
        portal:z.enum(["investebtc","abc24horas"]).default("investebtc"),
        id: z.string(),
        name: z.string().trim().min(2).max(120),
        slug: z.string().trim().min(2).max(120),
        sortOrder: z.number().int().min(0).max(999),
        active: z.boolean(),
        showOnHome: z.boolean().optional(),
        homeCount: z.number().int().min(1).max(12).optional(),
        region: z.string().trim().max(120).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await adminDb();
    const slug = slugify(data.slug);
    if (data.table === "categories")
      await db
        .prepare(
          "UPDATE categories SET name=?,slug=?,sort_order=?,active=?,show_on_home=?,home_count=? WHERE id=? AND portal=?",
        )
        .bind(
          data.name,
          slug,
          data.sortOrder,
          Number(data.active),
          Number(data.showOnHome),
          data.homeCount ?? 4,
          data.id,
          data.portal,
        )
        .run();
    else
      await db
        .prepare("UPDATE cities SET name=?,slug=?,sort_order=?,active=?,region=? WHERE id=? AND portal=?")
        .bind(
          data.name,
          slug,
          data.sortOrder,
          Number(data.active),
          data.region || "Mercado global",
          data.id,
          data.portal,
        )
        .run();
  });
export const createAdminTaxonomy = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        table: z.enum(["categories", "cities"]),
        portal:z.enum(["investebtc","abc24horas"]).default("investebtc"),
        name: z.string().trim().min(2).max(120),
        sortOrder: z.number().int().min(0).max(999),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await adminDb();
    const id = crypto.randomUUID();
    const slug = `${data.portal === "abc24horas" ? "abc24-" : ""}${slugify(data.name)}`;
    if (data.table === "categories")
      await db
        .prepare("INSERT INTO categories (id,name,slug,sort_order,created_at,portal) VALUES (?,?,?,?,?,?)")
        .bind(id, data.name, slug, data.sortOrder, now(),data.portal)
        .run();
    else
      await db
        .prepare("INSERT INTO cities (id,name,slug,sort_order,created_at,portal) VALUES (?,?,?,?,?,?)")
        .bind(id, data.name, slug, data.sortOrder, now(),data.portal)
        .run();
    return { id };
  });
export const deleteAdminTaxonomy = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ table: z.enum(["categories", "cities"]), id: z.string(),portal:z.enum(["investebtc","abc24horas"]).default("investebtc") }).parse(d),
  )
  .handler(async ({ data }) => {
    await (await adminDb()).prepare(`DELETE FROM ${data.table} WHERE id=? AND portal=?`).bind(data.id,data.portal).run();
  });

export type AdminSubscriber = {
  id: string;
  email: string;
  unsubscribed: number;
  created_at: string;
};
export const getAdminSubscribers = createServerFn({ method: "GET" }).handler(
  async () =>
    (
      await (
        await adminDb()
      )
        .prepare(
          "SELECT id,email,unsubscribed,created_at FROM newsletter_subscribers ORDER BY created_at DESC",
        )
        .all<AdminSubscriber>()
    ).results ?? [],
);
export const toggleAdminSubscriber = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string(), unsubscribed: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    await (
      await adminDb()
    )
      .prepare("UPDATE newsletter_subscribers SET unsubscribed=? WHERE id=?")
      .bind(Number(data.unsubscribed), data.id)
      .run();
  });
export const deleteAdminSubscriber = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    await (
      await adminDb()
    )
      .prepare("DELETE FROM newsletter_subscribers WHERE id=?")
      .bind(data.id)
      .run();
  });
export type AdminMessage = {
  id: string;
  kind: string;
  name: string;
  email: string | null;
  phone: string | null;
  message: string;
  read: number;
  created_at: string;
};
export const getAdminMessages = createServerFn({ method: "GET" }).handler(
  async () =>
    (
      await (
        await adminDb()
      )
        .prepare("SELECT * FROM contact_messages ORDER BY created_at DESC")
        .all<AdminMessage>()
    ).results ?? [],
);
export const toggleAdminMessage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string(), read: z.boolean() }).parse(d))
  .handler(async ({ data }) => {
    await (
      await adminDb()
    )
      .prepare("UPDATE contact_messages SET read=? WHERE id=?")
      .bind(Number(data.read), data.id)
      .run();
  });
export const deleteAdminMessage = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data }) => {
    await (await adminDb()).prepare("DELETE FROM contact_messages WHERE id=?").bind(data.id).run();
  });

export type AdminHighlight = {
  id: string;
  title: string;
  tag: string | null;
  featured_position: number | null;
  featured_until: string | null;
  cover_url: string | null;
};
export const getAdminHighlights = createServerFn({ method: "GET" }).handler(
  async () =>
    (
      await (
        await adminDb()
      )
        .prepare(
          "SELECT id,title,tag,featured_position,featured_until,cover_url FROM posts WHERE featured_position IS NOT NULL ORDER BY featured_position",
        )
        .all<AdminHighlight>()
    ).results ?? [],
);
export const searchAdminHighlightPosts = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ q: z.string().max(200) }).parse(d))
  .handler(
    async ({ data }) =>
      (
        await (
          await adminDb()
        )
          .prepare(
            "SELECT id,title FROM posts WHERE status <> 'draft' AND featured_position IS NULL AND title LIKE ? ORDER BY published_at DESC LIMIT 8",
          )
          .bind(`%${data.q}%`)
          .all<{ id: string; title: string }>()
      ).results ?? [],
  );
export const updateAdminHighlight = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string(),
        tag: z.string().nullable().optional(),
        position: z.number().int().nullable().optional(),
        until: z.string().nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const db = await adminDb();
    if (data.tag !== undefined)
      await db
        .prepare("UPDATE posts SET tag=?,updated_at=? WHERE id=?")
        .bind(data.tag, now(), data.id)
        .run();
    else
      await db
        .prepare("UPDATE posts SET featured_position=?,featured_until=?,updated_at=? WHERE id=?")
        .bind(data.position ?? null, data.until ?? null, now(), data.id)
        .run();
  });
