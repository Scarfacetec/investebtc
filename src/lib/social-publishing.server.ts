import { absoluteUrl } from "./format";
import { now, type D1Database } from "./cloudflare.server";
import { resolveSocialConnectionOverrides, type SocialConnectionEnv } from "./social-connections.server";
import { instagramCaption } from "./instagram-caption";
export { instagramCaption, instagramHashtags, plainArticleText } from "./instagram-caption";

export const SOCIAL_PLATFORMS = ["facebook", "instagram", "x"] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

type SocialBindings = SocialConnectionEnv & {
  X_USER_ACCESS_TOKEN?: string;
};

type QueueRow = {
  id: string;
  platform: SocialPlatform;
  post_id: string;
  title: string;
  excerpt: string | null;
  content: string;
  cover_url: string | null;
  instagram_image_url: string | null;
  slug: string;
  published_at: string | null;
  category_name: string | null;
  tag: string | null;
};

type AuthorRow = { instagram_url: string | null };

const metaVersion = "v22.0";
const fixedInstagramCollaborators = ["grandeabc24_horas"];
const summary = (post: QueueRow) =>
  [post.title, post.excerpt, absoluteUrl(`/noticias/${encodeURIComponent(post.slug)}`)]
    .filter(Boolean)
    .join("\n\n")
    .slice(0, 2_000);
const instagramImage = (post: QueueRow) =>
  absoluteUrl(post.instagram_image_url || post.cover_url || "/investbtc-logo.png");

export const instagramUsername = (value: string | null) => {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (!/(^|\.)instagram\.com$/i.test(url.hostname)) return null;
    const handle = url.pathname.split("/").filter(Boolean)[0]?.replace(/^@/, "");
    return handle && /^[a-z0-9._]{1,30}$/i.test(handle) ? handle : null;
  } catch {
    return null;
  }
};

export class MetaApiError extends Error {
  constructor(message:string, readonly code?:number, readonly subcode?:number) { super(message); }
}

type InstagramContainerStatus = { status_code?: unknown; status?: unknown };
const delay = (milliseconds: number) => new Promise<void>(resolve => setTimeout(resolve, milliseconds));

/** Poll the same container; never recreate or publish unprocessed media. */
export async function publishReadyInstagramContainer(
  readStatus: () => Promise<InstagramContainerStatus>,
  publish: () => Promise<Record<string, unknown>>,
  wait: (milliseconds: number) => Promise<void> = delay,
) {
  let publishAttempts = 0;
  for (let check = 0; check < 5; check++) {
    if (check > 0) await wait(2000);
    const state = await readStatus();
    if (state.status_code === "ERROR") {
      const detail = typeof state.status === "string" ? `: ${state.status.slice(0, 1000)}` : ". Confira se a imagem está acessível e em um formato aceito pelo Instagram.";
      throw new Error(`O Instagram não conseguiu processar a imagem${detail}`);
    }
    if (state.status_code === "EXPIRED") throw new Error("A mídia do Instagram expirou antes da publicação. Envie novamente para criar uma nova mídia.");
    if (state.status_code === "PUBLISHED") throw new Error("O Instagram informa que essa mídia já foi publicada. Confira o perfil antes de reenviar para evitar duplicação.");
    if (state.status_code === "IN_PROGRESS") continue;
    if (state.status_code !== "FINISHED") throw new Error("O Instagram não informou um estado de processamento válido. Nenhuma nova tentativa de publicação foi feita.");
    try {
      publishAttempts++;
      const result = await publish();
      if (typeof result.id !== "string" || !result.id.trim()) throw new Error("O Instagram não confirmou o identificador da publicação. Confira o perfil antes de reenviar.");
      return result.id;
    } catch (error) {
      // Only this explicit not-ready response is safe to retry. Timeouts,
      // permissions, identity checks and other ambiguous failures are not.
      if (!(error instanceof MetaApiError) || error.code !== 9007 || error.subcode !== 2207027) throw error;
      if (publishAttempts >= 2 || check === 4) throw new MetaApiError("O Instagram ainda não disponibilizou a mídia para publicação. Aguarde um pouco antes de enviar novamente.", 9007, 2207027);
    }
  }
  throw new Error("O Instagram ainda está processando a imagem. Aguarde um pouco e use Enviar novamente; nada foi publicado por esta tentativa.");
}

class SocialWorkDeferred extends Error {}
type SocialFetch = (url: string, init: RequestInit) => Promise<Record<string, unknown>>;

function boundedSocialFetch() {
  let requests = 0;
  return (): SocialFetch => {
    // Each publication gets its own time allowance. A slow Facebook request
    // must not consume Instagram's allowance; subrequests remain shared.
    const deadline = Date.now() + 45_000;
    return (url, init) => {
      // Leave room for the Worker's other tasks on the free plan. Jobs that
      // have not finished remain queued instead of being marked as failures.
      if (requests >= 30 || Date.now() >= deadline) throw new SocialWorkDeferred();
      requests++;
      return jsonFetch(url, init);
    };
  };
}

/** A failed collaborator must not discard invitations accepted by Meta. */
export async function createInstagramWithCollaborators(
  collaborators:string[],
  create:(handles:string[])=>Promise<Record<string,unknown>>,
) {
  try { return {media:await create(collaborators),warning:null as string|null}; }
  catch(error) {
    if (!collaborators.length || !(error instanceof MetaApiError) || error.code!==110) throw error;
    const accepted:string[]=[];
    const rejected:string[]=[];
    let media:Record<string,unknown>|undefined;
    for(const handle of collaborators) {
      try { media=await create([...accepted,handle]); accepted.push(handle); }
      catch(candidateError) {
        if(!(candidateError instanceof MetaApiError) || candidateError.code!==110) throw candidateError;
        rejected.push(`@${handle}: ${candidateError.message}`);
      }
    }
    if(!media) media=await create([]);
    return {media,warning:`${accepted.length ? "Publicado com colaboradores aceitos; convites recusados" : "Publicado sem colaboradores; convites recusados"}: ${rejected.join("; ")}`};
  }
}

async function jsonFetch(url: string, init: RequestInit) {
  let response: Response;
  try {
    response = await fetch(url, {...init, signal: init.signal ?? AbortSignal.timeout(20_000)});
  } catch (error) {
    if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError"))
      throw new Error("A rede social demorou a responder. Confira o perfil antes de reenviar para evitar duplicação.");
    throw error;
  }
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const error = body.error as
      | { message?: string; type?: string; code?: number; error_subcode?: number; fbtrace_id?: string }
      | undefined;
    const details = [
      error?.type,
      typeof error?.code === "number" ? `código ${error.code}` : null,
      typeof error?.error_subcode === "number" ? `subcódigo ${error.error_subcode}` : null,
    ].filter(Boolean);
    const path = new URL(url).pathname;
    if (path.endsWith("/media")) details.push("etapa: preparar mídia");
    if (path.endsWith("/media_publish")) details.push("etapa: publicar mídia");
    if (typeof error?.fbtrace_id === "string") details.push(`referência Meta: ${error.fbtrace_id.slice(0, 120)}`);
    throw new MetaApiError(
      `${String(error?.message ?? `HTTP ${response.status}`)}${details.length ? ` (${details.join(", ")})` : ""}`,
      error?.code,
      error?.error_subcode,
    );
  }
  return body;
}

async function publishFacebook(post: QueueRow, env: SocialBindings, request: SocialFetch) {
  if (!env.META_PAGE_ID || !env.META_PAGE_ACCESS_TOKEN)
    throw new Error("Configure META_PAGE_ID e META_PAGE_ACCESS_TOKEN.");

  // A Page feed post preserves the article's Open Graph card (cover, title and
  // description) and links readers directly to the story. Posting to /photos
  // instead creates a standalone Facebook photo, which is not desired here.
  const form = new URLSearchParams({
    message: summary(post),
    link: absoluteUrl(`/noticias/${encodeURIComponent(post.slug)}`),
    access_token: env.META_PAGE_ACCESS_TOKEN,
  });
  const result = await request(
    `https://graph.facebook.com/${metaVersion}/${env.META_PAGE_ID}/feed`,
    { method: "POST", body: form },
  );
  return String(result.id ?? "");
}

/** This retry surrounds creation only, never media_publish. An explicit
 * rejected creation has not published anything. Refresh only our unsigned
 * JPEG URLs; external/signed URLs and ambiguous failures are left untouched. */
export async function retryInstagramImageCreation<T>(
  imageUrl: string,
  create: (url: string) => Promise<T>,
  wait: (milliseconds: number) => Promise<void> = delay,
): Promise<T> {
  try { return await create(imageUrl); }
  catch (error) {
    if (!(error instanceof MetaApiError) || error.code !== 9004 || error.subcode !== 2207052) throw error;
    const url = new URL(imageUrl);
    if (url.origin !== new URL(absoluteUrl("/")).origin || url.pathname !== "/api/media" ||
      !url.searchParams.get("key")?.startsWith("instagram/jpeg/") ||
      [...url.searchParams.keys()].some(key => key !== "key")) throw error;
    await wait(3000);
    url.searchParams.set("ig_fetch", crypto.randomUUID());
    return create(url.href);
  }
}

async function publishInstagram(post: QueueRow, env: SocialBindings, request: SocialFetch) {
  if (!env.INSTAGRAM_ACCOUNT_ID || !env.INSTAGRAM_ACCESS_TOKEN)
    throw new Error("Configure INSTAGRAM_ACCOUNT_ID e INSTAGRAM_ACCESS_TOKEN.");
  const authors = await env.DB.prepare(
    "SELECT instagram_url FROM users WHERE instagram_url IS NOT NULL AND trim(instagram_url)<>'' ORDER BY display_name,email",
  ).all<AuthorRow>();
  const usernames = [...new Set([
    ...fixedInstagramCollaborators,
    ...(authors.results ?? []).map((author) => instagramUsername(author.instagram_url)).filter((username): username is string => Boolean(username)),
  ].map((username) => username.toLowerCase()))];
  // `collaborators` is the Graph API field that creates real collaboration
  // invites. Handles in the caption are intentionally not a substitute: they
  // are just mentions and never create an invitation.
  const collaborators = usernames;
  const form = new URLSearchParams({
    image_url: instagramImage(post),
    caption: instagramCaption(post),
    access_token: env.INSTAGRAM_ACCESS_TOKEN,
  });
  if (collaborators.length) form.set("collaborators", JSON.stringify(collaborators));
  const mediaUrl = `https://graph.facebook.com/${metaVersion}/${env.INSTAGRAM_ACCOUNT_ID}/media`;
  const {media:create,warning:collaborationWarning} = await retryInstagramImageCreation(instagramImage(post), imageUrl => createInstagramWithCollaborators(collaborators, async(handles)=>{
    const attempt=new URLSearchParams(form);
    attempt.set("image_url", imageUrl);
    if(handles.length)attempt.set("collaborators",JSON.stringify(handles));
    else attempt.delete("collaborators");
    return request(mediaUrl,{method:"POST",body:attempt});
  }));
  const container = String(create.id ?? "");
  if (!container) throw new Error("O Instagram não retornou o identificador da mídia.");
  const statusUrl = new URL(`https://graph.facebook.com/${metaVersion}/${encodeURIComponent(container)}`);
  statusUrl.searchParams.set("fields", "status_code,status");
  const externalId = await publishReadyInstagramContainer(
    () => request(statusUrl.href, { method: "GET", headers: { authorization: `Bearer ${env.INSTAGRAM_ACCESS_TOKEN}` } }),
    () => request(`https://graph.facebook.com/${metaVersion}/${env.INSTAGRAM_ACCOUNT_ID}/media_publish`, {
      method: "POST",
      body: new URLSearchParams({
        creation_id: container,
        access_token: env.INSTAGRAM_ACCESS_TOKEN,
      }),
    }),
  );
  return { externalId, collaborationWarning };
}

async function publishX(post: QueueRow, env: SocialBindings, request: SocialFetch) {
  if (!env.X_USER_ACCESS_TOKEN) throw new Error("Configure X_USER_ACCESS_TOKEN.");
  const result = await request("https://api.x.com/2/tweets", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.X_USER_ACCESS_TOKEN}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ text: summary(post).slice(0, 280) }),
  });
  return String((result.data as { id?: string } | undefined)?.id ?? "");
}

async function setStatus(
  db: D1Database,
  id: string,
  status: "published" | "failed" | "configuration_required",
  error: string | null,
  externalId: string | null = null,
) {
  await db
    .prepare(
      "UPDATE social_publications SET status=?,error_message=?,external_id=?,published_at=CASE WHEN ?='published' THEN ? ELSE published_at END,updated_at=? WHERE id=?",
    )
    .bind(status, error, externalId, status, now(), now(), id)
    .run();
}

export async function publishDueSocialPosts(env: SocialBindings, postId?: string) {
  const beginPublication = boundedSocialFetch();
  const current = now();
  const queued = await env.DB.prepare(
    `SELECT s.id,s.platform,p.id AS post_id,p.title,p.excerpt,p.content,p.cover_url,p.instagram_image_url,p.slug,p.published_at,p.tag,c.name AS category_name FROM social_publications s JOIN posts p ON p.id=s.post_id LEFT JOIN categories c ON c.id=p.category_id WHERE s.status='queued' AND p.status IN ('published','scheduled') AND p.published_at IS NOT NULL AND p.published_at<=? ${postId ? "AND p.id=?" : ""} ORDER BY p.published_at LIMIT 20`,
  )
    .bind(current, ...(postId ? [postId] : []))
    .all<QueueRow>();
  const rows = queued.results ?? [];
  if (!rows.length) return;
  const connections = await resolveSocialConnectionOverrides(env);
  env = connections.env;
  for (const post of rows) {
    // Atomic lease prevents the editor and scheduled worker from sending the
    // same queued publication concurrently. Expired leases recover crashes.
    const token = crypto.randomUUID();
    const lock = await env.DB.prepare(
      "INSERT INTO social_publication_locks(publication_id,token,expires_at) VALUES (?,?,?) ON CONFLICT(publication_id) DO UPDATE SET token=excluded.token,expires_at=excluded.expires_at WHERE social_publication_locks.expires_at<=? RETURNING token",
    ).bind(post.id, token, new Date(Date.now() + 10 * 60_000).toISOString(), now()).first<{token:string}>();
    if (lock?.token !== token) continue;
    const request = beginPublication();
    try {
      const latest = await env.DB.prepare("SELECT status FROM social_publications WHERE id=?").bind(post.id).first<{status:string}>();
      if (latest?.status !== "queued") continue;
      const connectionError = post.platform === "x" ? undefined : connections.errors[post.platform];
      if (connectionError) throw new Error(`Configure a conexão de ${post.platform === "facebook" ? "Facebook" : "Instagram"} no painel: ${connectionError}`);
      if (post.platform === "instagram") {
        const result = await publishInstagram(post, env, request);
        await setStatus(env.DB, post.id, "published", result.collaborationWarning, result.externalId);
      } else {
        const externalId = post.platform === "facebook" ? await publishFacebook(post, env, request) : await publishX(post, env, request);
        await setStatus(env.DB, post.id, "published", null, externalId);
      }
    } catch (error) {
      if (error instanceof SocialWorkDeferred) break;
      const message = error instanceof Error ? error.message : "Falha desconhecida";
      const configuration = message.startsWith("Configure ");
      await setStatus(
        env.DB,
        post.id,
        configuration ? "configuration_required" : "failed",
        message,
      );
    } finally {
      await env.DB.prepare("DELETE FROM social_publication_locks WHERE publication_id=? AND token=?").bind(post.id, token).run();
    }
  }
}

export async function queueSocialPublications(
  db: D1Database,
  postId: string,
  platforms: SocialPlatform[],
) {
  const timestamp = now();
  await db.batch(
    platforms.map((platform) =>
      db
        .prepare(
          "INSERT INTO social_publications(id,post_id,platform,status,created_at,updated_at) VALUES (?,?,?,'queued',?,?) ON CONFLICT(post_id,platform) DO UPDATE SET status=CASE WHEN social_publications.status='published' THEN 'published' ELSE 'queued' END,error_message=NULL,updated_at=excluded.updated_at",
        )
        .bind(crypto.randomUUID(), postId, platform, timestamp, timestamp),
    ),
  );
}
