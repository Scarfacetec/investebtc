import {createServerFn} from "@tanstack/react-start";
import {setResponseHeader} from "@tanstack/react-start/server";
import {z} from "zod";
import {sessionUser} from "./auth.server";
import {bindings, now} from "./cloudflare.server";
import {checkMetaConnection, decryptSocialToken, encryptSocialToken, existingSocialConnection, readSocialConnectionSettings, socialConnectionStatuses} from "./social-connections.server";

async function administrator() {
  setResponseHeader("cache-control", "private, no-store");
  const user = await sessionUser();
  if (user?.role !== "admin") throw new Error("Acesso não autorizado.");
  return {user, env: bindings()};
}
const connectionInput = (data: unknown) => z.object({
  platform: z.enum(["facebook", "instagram"]),
  accountId: z.string().trim().max(40).regex(/^\d*$/, "Informe apenas o ID numérico da conta."),
  token: z.string().trim().max(8192).refine(value => !/\s/.test(value), "O token não pode conter espaços."),
  enabled: z.boolean(),
}).parse(data);

export const getAdminSocialConnections = createServerFn({method: "GET"}).handler(async () => {
  const {env} = await administrator();
  const rows = await readSocialConnectionSettings(env.DB);
  return {connections: socialConnectionStatuses(env, rows), canSave: Boolean(env.SOCIAL_CREDENTIALS_KEY)};
});

async function credentials(env: ReturnType<typeof bindings>, data: ReturnType<typeof connectionInput>) {
  const rows = await readSocialConnectionSettings(env.DB), saved = rows.find(row => row.platform === data.platform);
  const existing = existingSocialConnection(env, data.platform);
  const previousId = saved?.account_id ?? existing.accountId;
  if (!data.token && data.accountId !== previousId)
    throw new Error("Ao trocar o ID da conta, informe também um novo token de acesso.");
  const token = data.token || (saved
    ? saved.token_ciphertext ? await decryptSocialToken(saved.token_ciphertext, env.SOCIAL_CREDENTIALS_KEY, saved.platform, saved.account_id) : ""
    : existing.token);
  return {rows, token};
}

export const testAdminSocialConnection = createServerFn({method: "POST"}).inputValidator(connectionInput).handler(async ({data}) => {
  const {env} = await administrator(), {token} = await credentials(env, data);
  return checkMetaConnection(data.platform, data.accountId, token);
});

export const saveAdminSocialConnection = createServerFn({method: "POST"}).inputValidator(connectionInput).handler(async ({data}) => {
  const {user, env} = await administrator();
  if (!env.SOCIAL_CREDENTIALS_KEY) throw new Error("A proteção dos tokens ainda não foi configurada no servidor.");
  const {rows, token} = await credentials(env, data);
  const verified = data.enabled ? await checkMetaConnection(data.platform, data.accountId, token) : null;
  const sealed = token ? await encryptSocialToken(token, env.SOCIAL_CREDENTIALS_KEY, data.platform, data.accountId) : null;
  await env.DB.prepare("INSERT INTO social_connection_settings(platform,account_id,token_ciphertext,enabled,display_name,updated_by,updated_at) VALUES (?,?,?,?,?,?,?) ON CONFLICT(platform) DO UPDATE SET account_id=excluded.account_id,token_ciphertext=excluded.token_ciphertext,enabled=excluded.enabled,display_name=excluded.display_name,updated_by=excluded.updated_by,updated_at=excluded.updated_at")
    .bind(data.platform, data.accountId, sealed, Number(data.enabled), verified?.displayName ?? rows.find(row => row.platform === data.platform && row.account_id === data.accountId)?.display_name ?? null, user.id, now()).run();
  return {connections: socialConnectionStatuses(env, await readSocialConnectionSettings(env.DB)), canSave: true};
});
