import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
vi.mock("@tanstack/react-router", () => ({ useRouter: () => ({ subscribe: () => () => {} }) }));
import { ConsentManager } from "../components/site/ConsentManager";
import { saveCookieChoice } from "../lib/cookie-consent";
beforeEach(() => {
  window.localStorage.clear();
  document.querySelectorAll("script[data-investe-advertising],script[data-investe-analytics],script[data-investe-cmp],iframe[name=googlefcPresent]").forEach(el => el.remove());
  for (const key of ["googlefc", "adsbygoogle", "__investeConsentProvider", "__investeGoogleChoice"]) delete (window as any)[key];
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("Regional consent selection", () => {
  it("shows the existing custom notice in Brazil", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ googleCmp: false }) }));
    render(<ConsentManager enabled path="/" />);
    expect(await screen.findByRole("region", { name: "Preferências de cookies" })).toBeInTheDocument();
    expect(document.querySelector("script[data-investe-advertising]")).toBeNull();
  });
  it("loads only the certified message in Europe, ignoring old local consent", async () => {
    saveCookieChoice(true, true);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => ({ googleCmp: true }) }));
    render(<ConsentManager enabled path="/" />);
    await waitFor(() => expect(document.querySelector("script[data-investe-cmp]")).not.toBeNull());
    expect(document.querySelector("script[data-investe-advertising]")).toBeNull();
    expect(screen.queryByRole("region", { name: "Preferências de cookies" })).toBeNull();
    expect(document.querySelector("script[data-investe-analytics]")).toBeNull();
    expect((window as any).adsbygoogle.pauseAdRequests).toBe(1);
  });
  it("keeps ads and tracking blocked if region lookup fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    render(<ConsentManager enabled path="/" />);
    expect(await screen.findByRole("region", { name: "Consentimento indisponível" })).toBeInTheDocument();
    expect(document.querySelector("script[data-investe-advertising],script[data-investe-analytics]")).toBeNull();
  });
  it("does not fetch region or load the CMP on the admin panel", () => {
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    render(<ConsentManager enabled={false} path="/admin" />);
    expect(fetcher).not.toHaveBeenCalled(); expect(screen.queryByRole("region")).toBeNull();
  });
});
