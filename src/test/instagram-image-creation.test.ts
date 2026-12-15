import {describe, expect, it, vi} from "vitest";
import {MetaApiError, retryInstagramImageCreation} from "../lib/social-publishing.server";

const image = "https://investebtc.com.br/api/media?key=instagram%2Fjpeg%2Fimage.jpg";
describe("Explicit Instagram image creation rejection", () => {
  it("retries once using a fresh fetch URL for the same owned JPEG", async () => {
    const create = vi.fn().mockRejectedValueOnce(new MetaApiError("Rejected", 9004, 2207052)).mockResolvedValue({id: "container"});
    const wait = vi.fn().mockResolvedValue(undefined);
    expect(await retryInstagramImageCreation(image, create, wait)).toEqual({id: "container"});
    const retry = new URL(create.mock.calls[1][0]);
    expect(retry.searchParams.get("key")).toBe("instagram/jpeg/image.jpg");
    expect(retry.searchParams.get("ig_fetch")).toBeTruthy();
    expect(create).toHaveBeenCalledTimes(2);
    expect(wait).toHaveBeenCalledWith(3000);
  });
  it("does not repeat an ambiguous network or publish/permission error", async () => {
    for (const error of [new Error("Network timeout"), new MetaApiError("Permission", 200), new MetaApiError("Publish failed", 9007, 2207027)]) {
      const create = vi.fn().mockRejectedValue(error);
      await expect(retryInstagramImageCreation(image, create, vi.fn())).rejects.toThrow(error);
      expect(create).toHaveBeenCalledOnce();
    }
  });
  it.each(["https://example.com/image.jpg?signature=secret", `${image}&signature=secret`])("preserves external or signed image URLs: %s", async url => {
    const create = vi.fn().mockRejectedValue(new MetaApiError("Rejected", 9004, 2207052));
    await expect(retryInstagramImageCreation(url, create, vi.fn())).rejects.toThrow("Rejected");
    expect(create).toHaveBeenCalledOnce();
  });
  it("stops after one retry when the image is rejected again", async () => {
    const create = vi.fn().mockRejectedValue(new MetaApiError("Rejected", 9004, 2207052));
    await expect(retryInstagramImageCreation(image, create, vi.fn())).rejects.toThrow("Rejected");
    expect(create).toHaveBeenCalledTimes(2);
  });
});
