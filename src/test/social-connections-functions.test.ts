import {webcrypto} from "node:crypto";
import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
const mocks = vi.hoisted(() => ({user: vi.fn(), bindings: vi.fn(), check: vi.fn(), header: vi.fn()}));
vi.mock("@tanstack/react-start/server", () => ({setResponseHeader: mocks.header}));
vi.mock("@tanstack/react-start", () => ({createServerFn: () => {
  let validator = (data: unknown) => data;
  return {inputValidator(fn: typeof validator) {validator = fn; return this;}, handler(fn: (args: unknown) => unknown) {return (args: {data?: unknown} = {}) => fn({data: validator(args.data)});}};
}}));
vi.mock("../lib/auth.server", () => ({sessionUser: mocks.user}));
vi.mock("../lib/cloudflare.server", () => ({bindings: mocks.bindings, now: () => "2026-12-03T12:00:00Z"}));
vi.mock("../lib/social-connections.server", async importOriginal => ({...await importOriginal<typeof import("../lib/social-connections.server")>(), checkMetaConnection: mocks.check}));
import {getAdminSocialConnections, saveAdminSocialConnection, testAdminSocialConnection} from "../lib/social-connections.functions";
import {decryptSocialToken, type StoredSocialConnection} from "../lib/social-connections.server";

const secret = btoa("a".repeat(32));
let rows: StoredSocialConnection[], writes: unknown[][];
beforeEach(() => {
  vi.resetAllMocks(); vi.stubGlobal("crypto", webcrypto); rows = []; writes = [];
  mocks.user.mockResolvedValue({id: "admin", role: "admin"});
  mocks.check.mockImplementation(async (_platform, accountId) => ({accountId, displayName: "Investe BTC", checkedAt: "2026-12-03T12:00:00Z"}));
  mocks.bindings.mockReturnValue({SOCIAL_CREDENTIALS_KEY: secret, META_PAGE_ID: "123", META_PAGE_ACCESS_TOKEN: "existing-token", DB: {prepare: () => {
    let params: unknown[] = [];
    return {bind(...values: unknown[]) {params = values; return this;}, async all() {return {results: rows};}, async run() {
      writes.push(params);
      rows = [{platform: params[0], account_id: params[1], token_ciphertext: params[2], enabled: params[3], display_name: params[4], updated_at: params[6]} as StoredSocialConnection];
      return {success: true};
    }};
  }}});
});
afterEach(() => vi.unstubAllGlobals());
const input = {platform: "facebook" as const, accountId: "123", token: "", enabled: true};

describe("Administrator-only social configuration", () => {
  it.each([null, {role: "editor", portal_access: "abc24horas"}])("denies every operation for a non-admin: %s", async user => {
    mocks.user.mockResolvedValue(user);
    await expect(getAdminSocialConnections()).rejects.toThrow("Acesso não autorizado");
    await expect(saveAdminSocialConnection({data: input})).rejects.toThrow("Acesso não autorizado");
    await expect(testAdminSocialConnection({data: input})).rejects.toThrow("Acesso não autorizado");
    expect(mocks.bindings).not.toHaveBeenCalled();
  });
  it("shows existing configuration metadata without exposing the existing token", async () => {
    const result = await getAdminSocialConnections();
    expect(JSON.stringify(result)).not.toContain("existing-token");
    expect(result.connections[0].accountId).toBe("123");
    expect(mocks.header).toHaveBeenCalledWith("cache-control", "private, no-store");
  });
  it("preserves the current token when the field is blank and saves only ciphertext", async () => {
    const result = await saveAdminSocialConnection({data: input});
    expect(mocks.check).toHaveBeenCalledWith("facebook", "123", "existing-token");
    expect(await decryptSocialToken(rows[0].token_ciphertext!, secret, "facebook", "123")).toBe("existing-token");
    expect(JSON.stringify(writes)).not.toContain("existing-token");
    expect(JSON.stringify(result)).not.toMatch(/existing-token|token_ciphertext/);
    expect(result.connections[0].source).toBe("saved");
  });
  it("does not overwrite a working connection when validation fails", async () => {
    mocks.check.mockRejectedValue(new Error("Token inválido"));
    await expect(saveAdminSocialConnection({data: {...input, token: "bad-token"}})).rejects.toThrow("Token inválido");
    expect(writes).toHaveLength(0);
  });
  it("requires a new token when switching accounts", async () => {
    await expect(saveAdminSocialConnection({data: {...input, accountId: "987"}})).rejects.toThrow("novo token");
    expect(writes).toHaveLength(0);
  });
  it("can pause a connection without making a Meta request", async () => {
    const result = await saveAdminSocialConnection({data: {...input, enabled: false}});
    expect(mocks.check).not.toHaveBeenCalled();
    expect(result.connections[0].enabled).toBe(false);
  });
  it("tests access without saving or publishing", async () => {
    expect((await testAdminSocialConnection({data: input})).displayName).toBe("Investe BTC");
    expect(writes).toHaveLength(0);
  });
});
