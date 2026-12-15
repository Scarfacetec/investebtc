import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bindings, now } from "./cloudflare.server";
import { closeSession, hashPassword, openSession, sessionUser, type SessionUser, verifyPassword } from "./auth.server";

export const getCurrentUser = createServerFn({ method: "GET" }).handler(async () => sessionUser());
export const adminExists = createServerFn({ method: "GET" }).handler(async () => Boolean(await bindings().DB.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").first()));
export const signIn = createServerFn({ method: "POST" }).inputValidator((d: unknown) => z.object({ email: z.string().email().max(255), password: z.string().min(8).max(200) }).parse(d)).handler(async ({ data }) => {
  const user = await bindings().DB.prepare("SELECT id,email,password_hash,role,portal_access FROM users WHERE email=?").bind(data.email.toLowerCase()).first<SessionUser & { password_hash: string }>();
  if (!user || !(await verifyPassword(data.password, user.password_hash))) throw new Error("E-mail ou senha incorretos.");
  const identity: SessionUser = { id: user.id, email: user.email, role: user.role, portal_access: user.portal_access };
  await openSession(identity); return identity;
});
export const createInitialAdmin = createServerFn({ method: "POST" }).inputValidator((d: unknown) => z.object({ email: z.string().email().max(255), password: z.string().min(8).max(200), setupToken: z.string().min(1).max(500) }).parse(d)).handler(async ({ data }) => {
  const { DB, ADMIN_SETUP_TOKEN } = bindings(); if (await DB.prepare("SELECT id FROM users WHERE role='admin' LIMIT 1").first()) throw new Error("O administrador já foi criado.");
  if (!ADMIN_SETUP_TOKEN || data.setupToken !== ADMIN_SETUP_TOKEN) throw new Error("Código de configuração inválido.");
  const user: SessionUser = { id: crypto.randomUUID(), email: data.email.toLowerCase(), role: "admin" };
  await DB.prepare("INSERT INTO users (id,email,password_hash,role,created_at) VALUES (?,?,?,?,?)").bind(user.id, user.email, await hashPassword(data.password), user.role, now()).run(); await openSession(user); return user;
});
export const signOut = createServerFn({ method: "POST" }).handler(async () => { await closeSession(); return { ok: true }; });
