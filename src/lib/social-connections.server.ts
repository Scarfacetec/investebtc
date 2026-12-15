import type { CloudflareBindings, D1Database } from "./cloudflare.server";

export type MetaPlatform = "facebook" | "instagram";
export type SocialConnectionEnv = Pick<CloudflareBindings, "DB" | "META_PAGE_ID" | "META_PAGE_ACCESS_TOKEN" | "INSTAGRAM_ACCOUNT_ID" | "INSTAGRAM_ACCESS_TOKEN" | "SOCIAL_CREDENTIALS_KEY">;
export type StoredSocialConnection = {
  platform: MetaPlatform;
  account_id: string;
  token_ciphertext: string | null;
  enabled: number;
  display_name: string | null;
  updated_at: string;
};
export type SocialConnectionStatus = {
  platform: MetaPlatform;
  accountId: string;
  tokenConfigured: boolean;
  enabled: boolean;
  displayName: string | null;
  updatedAt: string | null;
  source: "saved" | "existing";
};
const encoder = new TextEncoder();
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unbase64 = (value: string) => Uint8Array.from(atob(value), character => character.charCodeAt(0));
const context = (platform: MetaPlatform, accountId: string) => encoder.encode(`social-connection:v1:${platform}:${accountId}`);

async function encryptionKey(secret?: string) {
  if (!secret) throw new Error("A proteção dos tokens ainda não foi configurada no servidor.");
  let raw: Uint8Array;
  try { raw = unbase64(secret); } catch { throw new Error("A chave de proteção dos tokens é inválida."); }
  if (raw.length !== 32) throw new Error("A chave de proteção dos tokens é inválida.");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encryptSocialToken(token: string, secret: string | undefined, platform: MetaPlatform, accountId: string) {
  const key = await encryptionKey(secret), iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt({name: "AES-GCM", iv, additionalData: context(platform, accountId)}, key, encoder.encode(token));
  return `v1.${base64(iv)}.${base64(new Uint8Array(ciphertext))}`;
}

export async function decryptSocialToken(sealed: string, secret: string | undefined, platform: MetaPlatform, accountId: string) {
  const [version, nonce, ciphertext, extra] = sealed.split(".");
  if (version !== "v1" || !nonce || !ciphertext || extra) throw new Error("Token protegido inválido.");
  const key = await encryptionKey(secret);
  try {
    const iv = unbase64(nonce);
    if (iv.length !== 12) throw new Error("Invalid nonce");
    const plaintext = await crypto.subtle.decrypt({name: "AES-GCM", iv, additionalData: context(platform, accountId)}, key, unbase64(ciphertext));
    return new TextDecoder().decode(plaintext);
  } catch { throw new Error("Não foi possível abrir o token protegido. Informe um novo token para esta conexão."); }
}

export async function readSocialConnectionSettings(db: D1Database) {
  return (await db.prepare("SELECT platform,account_id,token_ciphertext,enabled,display_name,updated_at FROM social_connection_settings").all<StoredSocialConnection>()).results ?? [];
}

export function existingSocialConnection(env: SocialConnectionEnv, platform: MetaPlatform) {
  return platform === "facebook"
    ? {accountId: env.META_PAGE_ID ?? "", token: env.META_PAGE_ACCESS_TOKEN ?? ""}
    : {accountId: env.INSTAGRAM_ACCOUNT_ID ?? "", token: env.INSTAGRAM_ACCESS_TOKEN ?? ""};
}

// Deliberately project only metadata. Never return ciphertext or plaintext tokens.
export function socialConnectionStatuses(env: SocialConnectionEnv, rows: StoredSocialConnection[]): SocialConnectionStatus[] {
  return (["facebook", "instagram"] as const).map(platform => {
    const saved = rows.find(row => row.platform === platform), existing = existingSocialConnection(env, platform);
    return {
      platform, accountId: saved?.account_id ?? existing.accountId,
      tokenConfigured: saved ? Boolean(saved.token_ciphertext) : Boolean(existing.token),
      enabled: saved ? Boolean(saved.enabled) : true,
      displayName: saved?.display_name ?? null, updatedAt: saved?.updated_at ?? null,
      source: saved ? "saved" : "existing",
    };
  });
}

export async function effectiveSocialConnection(env: SocialConnectionEnv, platform: MetaPlatform, rows: StoredSocialConnection[]) {
  const saved = rows.find(row => row.platform === platform);
  if (!saved) return {...existingSocialConnection(env, platform), enabled: true};
  return {accountId: saved.account_id, enabled: Boolean(saved.enabled), token: saved.enabled && saved.token_ciphertext
    ? await decryptSocialToken(saved.token_ciphertext, env.SOCIAL_CREDENTIALS_KEY, platform, saved.account_id) : ""};
}

export async function resolveSocialConnectionOverrides<T extends SocialConnectionEnv>(env: T) {
  const rows = await readSocialConnectionSettings(env.DB), resolved = {...env};
  const errors: Partial<Record<MetaPlatform, string>> = {};
  for (const platform of ["facebook", "instagram"] as const) {
    try {
      const connection = await effectiveSocialConnection(env, platform, rows);
      const id = connection.enabled ? connection.accountId : undefined;
      const token = connection.enabled ? connection.token : undefined;
      if (!connection.enabled) errors[platform] = "Conexão pausada no painel administrativo.";
      if (platform === "facebook") { resolved.META_PAGE_ID = id; resolved.META_PAGE_ACCESS_TOKEN = token; }
      else { resolved.INSTAGRAM_ACCOUNT_ID = id; resolved.INSTAGRAM_ACCESS_TOKEN = token; }
    } catch {
      errors[platform] = "Não foi possível abrir o token salvo. Renove o token no painel administrativo.";
      // A broken saved credential must never silently use an older account.
      if (platform === "facebook") { resolved.META_PAGE_ID = undefined; resolved.META_PAGE_ACCESS_TOKEN = undefined; }
      else { resolved.INSTAGRAM_ACCOUNT_ID = undefined; resolved.INSTAGRAM_ACCESS_TOKEN = undefined; }
    }
  }
  return {env: resolved, errors};
}

export async function checkMetaConnection(platform: MetaPlatform, accountId: string, token: string) {
  if (!/^\d{1,40}$/.test(accountId) || !token) throw new Error("Informe o ID numérico e o token de acesso da conta.");
  const path = platform === "facebook" ? "me" : accountId;
  const url = new URL(`https://graph.facebook.com/v22.0/${path}`);
  url.searchParams.set("fields", platform === "facebook" ? "id,name,category" : "id,username");
  let response: Response;
  try { response = await fetch(url.href, {headers: {authorization: `Bearer ${token}`}, redirect: "error", signal: AbortSignal.timeout(15_000)}); }
  catch { throw new Error("A Meta não respondeu ao teste. Tente novamente em alguns instantes."); }
  const body = await response.json().catch(() => ({})) as {id?: unknown; name?: unknown; username?: unknown; error?: {code?: unknown}};
  if (!response.ok || body.error) {
    const code = typeof body.error?.code === "number" ? body.error.code : null;
    if (code === 190) throw new Error("Token inválido ou expirado. Gere um novo token na Meta.");
    if (code === 200 || code === 10) throw new Error("A Meta recusou o acesso. Confira as permissões concedidas ao aplicativo.");
    if (code === 368) throw new Error("A Meta exige uma verificação de identidade antes de liberar esta conta.");
    // Do not echo Meta messages: some API errors can repeat supplied credentials.
    throw new Error(`Não foi possível confirmar a conta na Meta${code === null ? "" : ` (código ${code})`}. Confira o ID, o token e as permissões.`);
  }
  if (String(body.id ?? "") !== accountId) throw new Error("O token pertence a outra conta. Confira o ID e use o token da Página ou conta selecionada.");
  const name = platform === "facebook" ? body.name : body.username;
  if (typeof name !== "string" || !name) throw new Error("A Meta não retornou os dados esperados da conta.");
  return {accountId, displayName: name.slice(0, 200), checkedAt: new Date().toISOString()};
}
