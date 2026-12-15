// Cloudflare Pages advanced-mode entry point.
// Keeps the Pages URL as the public address while the application continues
// to run with its existing D1, KV, R2 and scheduled Worker bindings.
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    if (incoming.protocol === "https:" && incoming.hostname === "abc24horas.investebtc.com.br" && incoming.pathname === "/robots.txt") {
      return new Response("User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /auth\nAllow: /api/media\nDisallow: /api/\nDisallow: /_serverFn/\nDisallow: /busca\nSitemap: https://abc24horas.investebtc.com.br/sitemap-index.xml\n", {headers:{"content-type":"text/plain; charset=utf-8","cache-control":"public, max-age=300"}});
    }
    // Keep one canonical protocol. This runs before proxying so HTTP never
    // reaches the application or creates a duplicate crawlable URL.
    if (incoming.protocol !== "https:") {
      return Response.redirect(
        `https://${incoming.host}${incoming.pathname}${incoming.search}`,
        301,
      );
    }
    if (
      incoming.hostname === "investebtc.pages.dev" ||
      incoming.hostname === "www.investebtc.com.br"
    ) {
      return Response.redirect(
        `https://investebtc.com.br${incoming.pathname}${incoming.search}`,
        301,
      );
    }
    if (incoming.pathname === "/api/privacy-region") {
      const country = request.cf?.country;
      const europe = new Set("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH".split(" "));
      return Response.json({ googleCmp: !country || !/^[A-Z]{2}$/.test(country) || country === "XX" || europe.has(country) }, {
        headers: { "cache-control": "private, no-store", "x-robots-tag": "noindex" },
      });
    }
    const target = new URL(`https://investbtc.investebtcnews.workers.dev${incoming.pathname}${incoming.search}`);
    const headers = new Headers(request.headers);
    headers.set("x-investe-original-host", incoming.hostname);
    const response = await fetch(new Request(target, {
      method: request.method,
      headers,
      body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      redirect: request.redirect,
    }));
    // HEAD must never forward a response body, even when the origin runtime
    // supplies an empty stream. Cloudflare otherwise rejects the response.
    return request.method === "HEAD"
      ? new Response(null, {status: response.status, statusText: response.statusText, headers: response.headers})
      : response;
  },
};
