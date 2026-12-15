import {afterEach, describe, expect, it, vi} from "vitest";
import {prepareInstagramImage, watermarkExistingCover} from "../lib/upload";

afterEach(() => {vi.unstubAllGlobals(); vi.restoreAllMocks();});
describe("Instagram JPEG derivative", () => {
  it("converts an already branded cover to a public JPEG without adding another logo", async () => {
    const close = vi.fn(), drawImage = vi.fn(), fillRect = vi.fn();
    vi.stubGlobal("createImageBitmap", vi.fn().mockResolvedValue({width: 1500, height: 300, close}));
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({drawImage, fillRect} as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(function (callback, type) {
      expect(type).toBe("image/jpeg");
      expect(this.width).toBe(1080);
      expect(this.height).toBe(566);
      expect(this.width / this.height).toBeLessThanOrEqual(1.91);
      callback(new Blob(["jpeg"], {type: "image/jpeg"}));
    });
    const fetcher = vi.fn().mockResolvedValueOnce({ok: true, blob: async () => new Blob(["webp"], {type: "image/webp"})})
      .mockResolvedValueOnce({ok: true, json: async () => ({url: "/api/media?key=instagram%2Fjpeg%2Fimage.jpg"})});
    vi.stubGlobal("fetch", fetcher);
    expect(await prepareInstagramImage("/api/media?key=covers%2Fbranded.webp")).toBe("/api/media?key=instagram%2Fjpeg%2Fimage.jpg");
    expect(drawImage).toHaveBeenCalledOnce();
    expect(close).toHaveBeenCalledOnce();
    expect(fetcher).toHaveBeenCalledTimes(2);
    const [url, request] = fetcher.mock.calls[1];
    expect(url).toMatch(/^\/api\/media\?key=instagram%2Fjpeg%2F.+\.jpg$/);
    expect(request.method).toBe("PUT");
    expect(request.body.type).toBe("image/jpeg");
  });
  it("reuses the saved Instagram JPEG", async () => {
    const fetcher = vi.fn(); vi.stubGlobal("fetch", fetcher);
    const url = "/api/media?key=instagram%2Fjpeg%2Fimage.jpg";
    expect(await prepareInstagramImage(url)).toBe(url);
    expect(await watermarkExistingCover(url)).toBe(url);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("stops before uploading when the source is inaccessible", async () => {
    const fetcher = vi.fn().mockResolvedValue({ok: false}); vi.stubGlobal("fetch", fetcher);
    await expect(prepareInstagramImage("/missing.webp")).rejects.toThrow("Não foi possível carregar");
    expect(fetcher).toHaveBeenCalledOnce();
  });
});
