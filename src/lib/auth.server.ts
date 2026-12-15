import { getCookie, setCookie } from "@tanstack/react-start/server";
import { bindings } from "./cloudflare.server";

export const COOKIE = "fato_session";
export const TTL = 60 * 60 * 24 * 14;
export type SessionUser = { id: string; email: string; role: "admin" | "editor"; portal_access?: string };
// Cloudflare Workers currently caps PBKDF2 at 100,000 iterations.
const PBKDF2_ITERATIONS = 100_000;
const bytes = (value: ArrayBuffer) => Array.from(new Uint8Array(value), (b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (value: string) => new Uint8Array(value.match(/.{1,2}/g)?.map((part) => parseInt(part, 16)) ?? []);
export async function hashPassword(password: string, salt = crypto.getRandomValues(new Uint8Array(16))) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" }, key, 256);
  return `${bytes(salt.buffer)}:${bytes(bits)}`;
}
export async function verifyPassword(password: string, stored: string) {
  const [salt, expected] = stored.split(":"); if (!salt || !expected) return false;
  const actual = (await hashPassword(password, fromHex(salt))).split(":")[1] ?? "";
  if (actual.length !== expected.length) return false;
  let diff = 0; for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ actual.charCodeAt(i);
  return diff === 0;
}
async function hash(value: string) { return bytes(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))); }
export async function sessionUser(): Promise<SessionUser | null> {
  const token = getCookie(COOKIE);
  if (!token) return null;
  const sessionKey = `session:${await hash(token)}`;
  const user = await bindings().SESSIONS.get<SessionUser>(sessionKey, "json");
  if (!user) return null;
  // Repair sessions issued before portal permissions were included at login.
  if (!user.portal_access) {
    const current = await bindings().DB.prepare("SELECT id,email,role,portal_access FROM users WHERE id=?").bind(user.id).first<SessionUser>();
    if (!current) return null;
    await bindings().SESSIONS.put(sessionKey, JSON.stringify(current), { expirationTtl: TTL });
    return current;
  }
  return user;
}
export async function openSession(user: SessionUser) { const token = bytes(crypto.getRandomValues(new Uint8Array(32)).buffer); await bindings().SESSIONS.put(`session:${await hash(token)}`, JSON.stringify(user), { expirationTtl: TTL }); setCookie(COOKIE, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: TTL }); }
export async function closeSession() { const token = getCookie(COOKIE); if (token) await bindings().SESSIONS.delete(`session:${await hash(token)}`); setCookie(COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 0 }); }
