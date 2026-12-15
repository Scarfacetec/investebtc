import {webcrypto} from "node:crypto";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {checkMetaConnection, decryptSocialToken, encryptSocialToken, resolveSocialConnectionOverrides, socialConnectionStatuses, type StoredSocialConnection} from "../lib/social-connections.server";

const secret = btoa("a".repeat(32));
const row = (overrides: Partial<StoredSocialConnection> = {}): StoredSocialConnection => ({platform: "facebook", account_id: "123", token_ciphertext: null, enabled: 1, display_name: "Page", updated_at: "2026-12-03T12:00:00Z", ...overrides});
function env(rows: StoredSocialConnection[] = []) {
  return {DB: {prepare: () => ({all: async () => ({results: rows})})} as any, SOCIAL_CREDENTIALS_KEY: secret,
    META_PAGE_ID: "123", META_PAGE_ACCESS_TOKEN: "legacy-facebook", INSTAGRAM_ACCOUNT_ID: "456", INSTAGRAM_ACCESS_TOKEN: "legacy-instagram"};
}
beforeEach(() => vi.stubGlobal("crypto", webcrypto));
afterEach(() => vi.unstubAllGlobals());

describe("Encrypted social connection settings", () => {
  it("encrypts with a fresh nonce and authenticates the platform and account", async () => {
    const first = await encryptSocialToken("private-token", secret, "facebook", "123");
    const second = await encryptSocialToken("private-token", secret, "facebook", "123");
    expect(first).not.toContain("private-token");
    expect(first).not.toBe(second);
    expect(await decryptSocialToken(first, secret, "facebook", "123")).toBe("private-token");
    await expect(decryptSocialToken(first, secret, "instagram", "123")).rejects.toThrow();
    await expect(decryptSocialToken(first, secret, "facebook", "456")).rejects.toThrow();
    await expect(decryptSocialToken(first, btoa("b".repeat(32)), "facebook", "123")).rejects.toThrow();
  });
  it("rejects missing or malformed encryption keys", async () => {
    await expect(encryptSocialToken("token", undefined, "facebook", "123")).rejects.toThrow();
    await expect(encryptSocialToken("token", "invalid", "facebook", "123")).rejects.toThrow();
  });
  it("preserves legacy connections when no override has been saved", async () => {
    const original = env();
    const resolved = await resolveSocialConnectionOverrides(original);
    expect(resolved.env.META_PAGE_ACCESS_TOKEN).toBe("legacy-facebook");
    expect(resolved.env.INSTAGRAM_ACCESS_TOKEN).toBe("legacy-instagram");
    expect(resolved.errors).toEqual({});
  });
  it("uses saved settings instead of the old credentials without mutating the bindings", async () => {
    const ciphertext = await encryptSocialToken("new-token", secret, "facebook", "987");
    const original = env([row({account_id: "987", token_ciphertext: ciphertext})]);
    const resolved = await resolveSocialConnectionOverrides(original);
    expect(resolved.env.META_PAGE_ID).toBe("987");
    expect(resolved.env.META_PAGE_ACCESS_TOKEN).toBe("new-token");
    expect(original.META_PAGE_ACCESS_TOKEN).toBe("legacy-facebook");
    expect(resolved.env.INSTAGRAM_ACCESS_TOKEN).toBe("legacy-instagram");
  });
  it("pauses a saved connection without falling back to a working old token", async () => {
    const resolved = await resolveSocialConnectionOverrides(env([row({enabled: 0})]));
    expect(resolved.env.META_PAGE_ID).toBeUndefined();
    expect(resolved.env.META_PAGE_ACCESS_TOKEN).toBeUndefined();
    expect(resolved.errors.facebook).toContain("pausada");
  });
  it("fails closed for unreadable saved tokens while preserving the other connection", async () => {
    const original = env([row({token_ciphertext: "v1.invalid.broken"})]);
    const resolved = await resolveSocialConnectionOverrides(original);
    expect(resolved.env.META_PAGE_ACCESS_TOKEN).toBeUndefined();
    expect(resolved.errors.facebook).toBeTruthy();
    expect(resolved.env.INSTAGRAM_ACCESS_TOKEN).toBe("legacy-instagram");
  });
  it("never serializes tokens or ciphertext into the administrator status response", () => {
    const result = socialConnectionStatuses(env(), [row({token_ciphertext: "sealed-secret"})]);
    const serialized = JSON.stringify(result);
    expect(serialized).not.toMatch(/legacy-facebook|legacy-instagram|sealed-secret|token_ciphertext/);
    expect(result[0].tokenConfigured).toBe(true);
    expect(result[1].source).toBe("existing");
  });
});

describe("Read-only Meta access tests", () => {
  it("tests a Page token against its own Page identity and never posts", async () => {
    const fetcher = vi.fn().mockResolvedValue(Response.json({id: "123", name: "Investe BTC", category: "News"}));
    vi.stubGlobal("fetch", fetcher);
    expect((await checkMetaConnection("facebook", "123", "private-token")).displayName).toBe("Investe BTC");
    const [url, init] = fetcher.mock.calls[0];
    expect(new URL(url).pathname).toBe("/v22.0/me");
    expect(url).not.toContain("private-token");
    expect(init.headers.authorization).toBe("Bearer private-token");
    expect(init.body).toBeUndefined();
  });
  it("rejects a token that identifies another account", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({id: "987", name: "Another account"})));
    await expect(checkMetaConnection("facebook", "123", "token")).rejects.toThrow("outra conta");
  });
  it("confirms the Instagram professional account username", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({id: "456", username: "investebtcnews"})));
    expect((await checkMetaConnection("instagram", "456", "token")).displayName).toBe("investebtcnews");
  });
  it("never echoes a Meta error message that might include a token", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({error: {code: 190, message: "Rejected private-token"}}, {status: 400})));
    await expect(checkMetaConnection("instagram", "456", "private-token")).rejects.toThrow("Token inválido ou expirado");
  });
});
