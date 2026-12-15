export function protectPrivateResponse(request: Request, response: Response): Response {
  let path = new URL(request.url).pathname;
  try { path = decodeURIComponent(path); } catch { /* retain malformed path */ }
  if (!/^\/(?:admin|auth)(?:\/|$)/i.test(path)) return response;
  const headers = new Headers(response.headers);
  headers.set("x-robots-tag", "noindex, nofollow, nosnippet");
  headers.set("cache-control", "private, no-store");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}
