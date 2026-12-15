// Pages branch proxy for Ela Pode Mais. It preserves the shared InvesteBTC app
// and database while selecting the Ela editorial experience on every request.
export default {
  async fetch(request) {
    const incoming = new URL(request.url);
    const target = new URL(`https://investbtc.investebtcnews.workers.dev${incoming.pathname}${incoming.search}`);
    target.searchParams.set("portal", "ela");
    return fetch(new Request(target, request));
  },
};
