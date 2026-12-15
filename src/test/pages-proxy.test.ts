import {afterEach, describe, expect, it, vi} from "vitest";
import proxy from "../../pages-worker.js";

afterEach(() => vi.unstubAllGlobals());
describe("Pages proxy media requests", () => {
  it("preserves HEAD status and metadata without forwarding a response body", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("origin stream", {headers: {"content-type": "image/jpeg"}}));
    vi.stubGlobal("fetch", fetcher);
    const response = await proxy.fetch(new Request("https://investebtc.com.br/api/media?key=instagram%2Fimage.jpg", {method: "HEAD"}));
    const forwarded = fetcher.mock.calls[0][0] as Request;
    expect(forwarded.method).toBe("HEAD");
    expect(forwarded.body).toBeNull();
    expect(forwarded.headers.get("x-investe-original-host")).toBe("investebtc.com.br");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/jpeg");
    expect(response.body).toBeNull();
  });
  it("preserves the upload request body and response", async () => {
    // Node requires duplex for streamed bodies; Workers accepts them natively.
    const NativeRequest = Request;
    vi.stubGlobal("Request", class extends NativeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(input, {...init, duplex: "half"} as RequestInit);
      }
    });
    const fetcher = vi.fn().mockResolvedValue(Response.json({url: "/api/media?key=instagram%2Fimage.jpg"}));
    vi.stubGlobal("fetch", fetcher);
    const response = await proxy.fetch(new Request("https://investebtc.com.br/api/media?key=instagram%2Fimage.jpg", {method: "PUT", body: "jpeg"}));
    const forwarded = fetcher.mock.calls[0][0] as Request;
    expect(forwarded.method).toBe("PUT");
    expect(await forwarded.text()).toBe("jpeg");
    expect((await response.json()).url).toContain("/api/media");
  });
});
