import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { bindings } from "./cloudflare.server";
import { getRequest } from "@tanstack/react-start/server";
import { cachedPublic } from "./public-cache.server";
import { WEEKLY_CRYPTO_TAG } from "./format";
import { ABC_CITIES } from "./abc-seo";

export type CardPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  subtitle: string | null;
  cover_url: string | null;
  published_at: string | null;
  tag: string | null;
  category: { name: string; slug: string } | null;
  city: { name: string; slug: string } | null;
};

const cardFields = `p.id,p.title,p.slug,p.excerpt,p.subtitle,p.cover_url,p.published_at,p.tag,
  c.name AS category_name,c.slug AS category_slug,ci.name AS city_name,ci.slug AS city_slug`;
const cardJoins =
  "LEFT JOIN categories c ON c.id=p.category_id LEFT JOIN cities ci ON ci.id=p.city_id";
const live =
  "p.status IN ('published','scheduled') AND p.published_at IS NOT NULL AND p.published_at <= ?";
const iso = () => new Date().toISOString();
const portal = () => ((getRequest().headers.get("x-investe-original-host") ?? new URL(getRequest().url).hostname).startsWith("abc24horas.") ? "abc24horas" : "investebtc");
export const getPortalIdentity = createServerFn({ method: "GET" }).handler(() => portal());
export const getAbcCity = createServerFn({method:"GET"}).inputValidator((d:unknown)=>z.object({slug:z.string().max(80)}).parse(d)).handler(async ({data})=>{
  if (portal()!=="abc24horas") return null;
  return cachedPublic(`abc-city-assigned-${data.slug}`,300,async()=>{
    const record=await bindings().DB.prepare("SELECT id,name FROM cities WHERE portal='abc24horas' AND slug=? AND active=1").bind(`abc24-${data.slug}`).first<{id:string;name:string}>();
    if(!record)return null;
    const city={...record,slug:data.slug};
    return {city,posts:await cards(`SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND c.portal='abc24horas' AND (p.city_id=? OR p.title LIKE ? OR p.excerpt LIKE ? OR p.content LIKE ?) ORDER BY p.published_at DESC LIMIT 30`,[iso(),city.id,`%${city.name}%`,`%${city.name}%`,`%${city.name}%`])};
  });
});

function asCard(row: Record<string, unknown>): CardPost {
  const { category_name, category_slug, city_name, city_slug, ...post } = row as Record<
    string,
    string | null
  >;
  return {
    ...post,
    category: category_name && category_slug ? { name: category_name, slug: category_slug } : null,
    city: city_name && city_slug ? { name: city_name, slug: city_slug } : null,
  } as CardPost;
}

async function cards(sql: string, values: unknown[]) {
  const r = await bindings()
    .DB.prepare(sql)
    .bind(...values)
    .all<Record<string, unknown>>();
  return (r.results ?? []).map(asCard);
}

export const getNav = createServerFn({ method: "GET" }).handler(async () => {
  const currentPortal = portal();
  return cachedPublic(`nav-social-v4-${currentPortal}`, 1_800, async () => {
    const db = bindings().DB;
    const current = iso();
    const [categories, cities, socialLinks, fixedPages, footerPages, partners, latest] =
      await Promise.all([
        db
          .prepare(
            "SELECT id,name,slug,sort_order FROM categories WHERE active=1 AND portal=? ORDER BY sort_order",
          )
          .bind(currentPortal)
          .all(),
        db
          .prepare("SELECT id,name,slug,region FROM cities WHERE active=1 AND portal=? ORDER BY sort_order")
          .bind(currentPortal)
          .all(),
        db
          .prepare(
            `SELECT platform,url,enabled,sort_order FROM ${currentPortal === "abc24horas" ? "abc_social_links" : "social_links"} WHERE enabled=1 AND url<>'' ORDER BY sort_order`,
          )
          .all(),
        db
          .prepare("SELECT slug,title FROM pages WHERE placement='fixed' AND portal=? ORDER BY sort_order,title")
          .bind(currentPortal)
          .all(),
        db
          .prepare(
            "SELECT slug,title FROM pages WHERE placement='footer' AND portal=? ORDER BY sort_order,title",
          )
          .bind(currentPortal)
          .all(),
        db
          .prepare(
            "SELECT id,name,logo_url,link_url FROM partners WHERE enabled=1 ORDER BY sort_order,name",
          )
          .all(),
        cards(
          `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.portal=? ORDER BY p.published_at DESC LIMIT 4`,
          [current,currentPortal],
        ),
      ]);
    return {
      categories: categories.results ?? [],
      cities: cities.results ?? [],
      socialLinks: socialLinks.results ?? [],
      fixedPages: fixedPages.results ?? [],
      footerPages: footerPages.results ?? [],
      partners: partners.results ?? [],
      latest,
    };
  });
});

export type MarketQuote = {
  symbol: "BTC" | "ETH" | "IBOV" | "DÓLAR";
  value: number | null;
  change: number | null;
  currency: "USD" | "BRL" | "POINTS";
};

const quoteNumber = (value: unknown) => {
  const number = typeof value === "number" ? value : Number(value);
  return Number.isFinite(number) ? number : null;
};

/**
 * Quotes are fetched on the server, so provider calls and any future API key
 * stay out of the browser. A provider failure deliberately returns an empty
 * ticker rather than leaving an old, misleading hard-coded quote on screen.
 */
const emptyQuotes = (): MarketQuote[] => [
  { symbol: "BTC", value: null, change: null, currency: "USD" },
  { symbol: "ETH", value: null, change: null, currency: "USD" },
  { symbol: "IBOV", value: null, change: null, currency: "POINTS" },
  { symbol: "DÓLAR", value: null, change: null, currency: "BRL" },
];

type QuoteDb = {
  prepare: (query: string) => {
    bind: (...values: unknown[]) => {
      all: <T>() => Promise<{ results?: T[] }>;
      run: () => Promise<unknown>;
    };
  };
  batch: (queries: unknown[]) => Promise<unknown>;
};

async function savedQuotes(
  db: QuoteDb,
): Promise<{ quotes: MarketQuote[]; updatedAt: string | null }> {
  const result = await db
    .prepare("SELECT symbol,value,change,currency,updated_at FROM market_quotes")
    .bind()
    .all<{
      symbol: MarketQuote["symbol"];
      value: number;
      change: number | null;
      currency: MarketQuote["currency"];
      updated_at: string;
    }>();
  const rows = result.results ?? [];
  const bySymbol = new Map(rows.map((row) => [row.symbol, row]));
  return {
    quotes: emptyQuotes().map((quote) => {
      const saved = bySymbol.get(quote.symbol);
      return saved
        ? {
            symbol: saved.symbol,
            value: saved.value,
            change: saved.change,
            currency: saved.currency,
          }
        : quote;
    }),
    updatedAt: rows[0]?.updated_at ?? null,
  };
}

/** Fetches providers, then persists only valid values as the hourly snapshot. */
export async function collectMarketQuotes(db: QuoteDb): Promise<MarketQuote[]> {
  const empty: MarketQuote[] = [
    { symbol: "BTC", value: null, change: null, currency: "USD" },
    { symbol: "ETH", value: null, change: null, currency: "USD" },
    { symbol: "IBOV", value: null, change: null, currency: "POINTS" },
    { symbol: "DÓLAR", value: null, change: null, currency: "BRL" },
  ];
  try {
    const [cryptoResult, ibovResult, dollarResult] = await Promise.allSettled([
      fetch("https://api.kraken.com/0/public/Ticker?pair=XBTUSD,ETHUSD"),
      fetch("https://query1.finance.yahoo.com/v8/finance/chart/%5EBVSP?range=2d&interval=1d", {
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; InvesteBTC/1.0)",
          accept: "application/json",
        },
      }),
      fetch("https://open.er-api.com/v6/latest/USD"),
    ]);
    const readJson = async <T>(result: PromiseSettledResult<Response>): Promise<T> => {
      if (result.status !== "fulfilled" || !result.value.ok) return {} as T;
      try {
        return (await result.value.json()) as T;
      } catch {
        return {} as T;
      }
    };
    // Providers can occasionally return a non-JSON error page. Read each one
    // independently so a temporary failure never blanks every ticker.
    const crypto = await readJson<{ result?: Record<string, { c?: unknown[]; o?: unknown }> }>(
      cryptoResult,
    );
    const ibov = await readJson<{
      chart?: {
        result?: Array<{
          meta?: {
            regularMarketPrice?: unknown;
            regularMarketChangePercent?: unknown;
            chartPreviousClose?: unknown;
          };
        }>;
      };
    }>(ibovResult);
    const dollar = await readJson<{ rates?: { BRL?: unknown } }>(dollarResult);
    const index = ibov.chart?.result?.[0]?.meta;
    const pairs = Object.entries(crypto.result ?? {});
    const btcPair = pairs.find(([symbol]) => symbol.includes("XBT") || symbol.includes("BTC"))?.[1];
    const ethPair = pairs.find(([symbol]) => symbol.includes("ETH"))?.[1];
    const btc = btcPair?.c?.[0];
    const eth = ethPair?.c?.[0];
    const btcOpen = btcPair?.o;
    const ethOpen = ethPair?.o;
    const percentChange = (current: unknown, opening: unknown) => {
      const currentValue = quoteNumber(current);
      const openingValue = quoteNumber(opening);
      return currentValue !== null && openingValue !== null && openingValue !== 0
        ? ((currentValue - openingValue) / openingValue) * 100
        : null;
    };
    const quotes: MarketQuote[] = [
      {
        symbol: "BTC",
        value: quoteNumber(btc),
        change: percentChange(btc, btcOpen),
        currency: "USD",
      },
      {
        symbol: "ETH",
        value: quoteNumber(eth),
        change: percentChange(eth, ethOpen),
        currency: "USD",
      },
      {
        symbol: "IBOV",
        value: quoteNumber(index?.regularMarketPrice),
        change:
          quoteNumber(index?.regularMarketChangePercent) ??
          percentChange(index?.regularMarketPrice, index?.chartPreviousClose),
        currency: "POINTS",
      },
      { symbol: "DÓLAR", value: quoteNumber(dollar.rates?.BRL), change: null, currency: "BRL" },
    ];
    const valid = quotes.filter((quote) => quote.value !== null);
    if (valid.length) {
      const timestamp = new Date().toISOString();
      try {
        await db.batch(
          valid.map((quote) =>
            db
              .prepare(
                "INSERT INTO market_quotes (symbol,value,change,currency,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(symbol) DO UPDATE SET value=excluded.value,change=excluded.change,currency=excluded.currency,updated_at=excluded.updated_at",
              )
              .bind(quote.symbol, quote.value, quote.change, quote.currency, timestamp),
          ),
        );
      } catch (error) {
        // A temporary persistence failure must never hide an otherwise valid quote.
        console.error("Could not store market quote snapshot", error);
      }
    }
    return quotes;
  } catch (error) {
    console.error("Could not fetch market quotes", error);
    return empty;
  }
}

export const getMarketQuotes = createServerFn({ method: "GET" }).handler(
  async (): Promise<MarketQuote[]> => {
    return cachedPublic("market-quotes", 300, async () => {
      const db = bindings().DB as unknown as QuoteDb;
      const cached = await savedQuotes(db);
      const isFresh =
        cached.updatedAt && Date.now() - new Date(cached.updatedAt).getTime() < 60 * 60_000;
      if (isFresh) return cached.quotes;
      const collected = await collectMarketQuotes(db);
      return collected.some((quote) => quote.value !== null) ? collected : cached.quotes;
    });
  },
);

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const currentPortal = portal();
  return cachedPublic(`home-${currentPortal}`, 120, async () => {
    const db = bindings().DB;
    const now = iso();
    const scope = "c.portal=?";
    const [highlights, latest, regional, categoryResult, partnerLatest] = await Promise.all([
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND ${scope} AND p.featured_position IS NOT NULL AND (p.featured_until IS NULL OR p.featured_until > ?) ORDER BY p.featured_position LIMIT 4`,
        [now, currentPortal, now],
      ),
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND ${scope} ORDER BY p.published_at DESC LIMIT 10`,
        [now, currentPortal],
      ),
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND ${scope} AND p.city_id IS NOT NULL ORDER BY p.published_at DESC LIMIT 8`,
        [now, currentPortal],
      ),
      db
        .prepare(
          "SELECT id,name,slug,home_count FROM categories WHERE active=1 AND show_on_home=1 AND portal=? ORDER BY sort_order",
        )
        .bind(currentPortal)
        .all<Record<string, unknown>>(),
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND c.portal=? ORDER BY p.published_at DESC LIMIT 3`,
        [now, currentPortal === "abc24horas" ? "investebtc" : "abc24horas"],
      ),
    ]);
    const sections = await Promise.all(
      (categoryResult.results ?? []).map(async (category) => ({
        category,
        posts: await cards(
          `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.category_id=? ORDER BY p.published_at DESC LIMIT ?`,
          [now, category.id, Number(category.home_count)],
        ),
      })),
    );
    return {
      highlights,
      latest,
      regional,
      partnerLatest,
      portal: currentPortal,
      sections: sections.filter((s) => s.posts.length),
    };
  });
});

export const getLatest = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ page: z.number().int().min(0).max(500) }).parse(d))
  .handler(async ({ data }) =>
    cachedPublic(`latest-${data.page}`, 120, () =>
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.portal=? ORDER BY p.published_at DESC LIMIT 10 OFFSET ?`,
        [iso(), portal(), data.page * 10],
      ),
    ),
  );

/** Compact news list used beside long-form and institutional pages. */
export const getSidebarLatest = createServerFn({ method: "GET" }).handler(async () =>
  cachedPublic("sidebar-latest", 120, () =>
    cards(
      `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.portal=? ORDER BY p.published_at DESC LIMIT 6`,
      [iso(),portal()],
    ),
  ),
);

/** Archive for the recurring Friday Bitcoin and Ethereum analysis series. */
export const getWeeklyCryptoAnalysis = createServerFn({ method: "GET" }).handler(async () =>
  cachedPublic("weekly-crypto-analysis", 300, async () => {
    const current = iso();
    const [posts, latest] = await Promise.all([
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.tag=? ORDER BY p.published_at DESC LIMIT 52`,
        [current, WEEKLY_CRYPTO_TAG],
      ),
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} ORDER BY p.published_at DESC LIMIT 5`,
        [current],
      ),
    ]);
    return { posts, latest };
  }),
);

export const getPost = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) =>
    cachedPublic(`post-${encodeURIComponent(data.slug)}`, 300, async () => {
    const db = bindings().DB;
    const now = iso();
    const row = await db
      .prepare(
        `SELECT p.*,c.portal AS editorial_portal,c.id AS category_ref,c.name AS category_name,c.slug AS category_slug,ci.name AS city_name,ci.slug AS city_slug FROM posts p ${cardJoins} WHERE p.slug=? AND ${live} AND c.portal=?`,
      )
      .bind(data.slug, now, portal())
      .first<Record<string, unknown>>();
    if (!row) {
      const redirect = await db
        .prepare("SELECT to_slug FROM redirects WHERE from_slug=?")
        .bind(data.slug)
        .first<{ to_slug: string }>();
      return {
        post: null,
        redirectTo: redirect?.to_slug ?? null,
        related: [] as CardPost[],
        latest: [] as CardPost[],
      };
    }
    const post = {
      ...row,
      category: row.category_name
        ? { id: row.category_ref, name: row.category_name, slug: row.category_slug }
        : null,
      city: row.city_name ? { name: row.city_name, slug: row.city_slug } : null,
    };
    const [related, latest] = await Promise.all([
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.id<>? ${row.category_ref ? "AND p.category_id=?" : ""} ORDER BY p.published_at DESC LIMIT 6`,
        row.category_ref ? [now, row.id, row.category_ref] : [now, row.id],
      ),
      cards(
        `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.id<>? AND p.portal=? ORDER BY p.published_at DESC LIMIT 6`,
        [now, row.id,portal()],
      ),
    ]);
    return { post, redirectTo: null, related, latest };
  }),
  );

export const getListing = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) =>
    z
      .object({
        kind: z.enum(["categoria", "cidade"]),
        slug: z.string().min(1).max(100),
        page: z.number().int().min(0).max(500),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const table = data.kind === "categoria" ? "categories" : "cities";
    const column = data.kind === "categoria" ? "category_id" : "city_id";
    return cachedPublic(
      `listing-${data.kind}-${encodeURIComponent(data.slug)}-${data.page}`,
      120,
      async () => {
        const entity = await bindings()
          .DB.prepare(`SELECT id,name,slug,portal FROM ${table} WHERE slug=? AND active=1 AND portal=?`)
          .bind(data.slug,portal())
          .first<Record<string, unknown>>();
        if (!entity) return { entity: null, posts: [] as CardPost[], hasMore: false };
        const list = await cards(
          `SELECT ${cardFields} FROM posts p ${cardJoins} WHERE ${live} AND p.${column}=? AND p.portal=? ORDER BY p.published_at DESC LIMIT 13 OFFSET ?`,
          [iso(), entity.id,portal(), data.page * 12],
        );
        return { entity, posts: list.slice(0, 12), hasMore: list.length > 12 };
      },
    );
  });

export const searchPosts = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ q: z.string().max(120) }).parse(d))
  .handler(async ({ data }) => {
    const q = data.q.trim();
    if (q.length < 2) return [] as CardPost[];
    const terms = q.match(/[\p{L}\p{N}]+/gu) ?? [];
    if (!terms.length) return [] as CardPost[];
    const match = terms.map((term) => `"${term.replace(/"/g, "")}"*`).join(" AND ");
    return cachedPublic(`search-${encodeURIComponent(q.toLowerCase())}`, 600, () =>
      cards(
        `SELECT ${cardFields} FROM posts_search s JOIN posts p ON p.id=s.post_id ${cardJoins} WHERE posts_search MATCH ? AND ${live} AND p.portal=? ORDER BY p.published_at DESC LIMIT 30`,
        [match, iso(),portal()],
      ),
    );
  });

export const getPage = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(100) }).parse(d))
  .handler(
    async ({ data }) =>
      cachedPublic(`page-content-${["sobre", "guia-bitcoin", "calendario-economico"].includes(data.slug) ? "editorial-v1" : ["cookies", "privacidade"].includes(data.slug) ? "cmp-v2" : data.slug === "sobre-criptomoedas" ? "v3" : "v4"}-${encodeURIComponent(data.slug)}`, 1_800, async () =>
        (await bindings()
        .DB.prepare("SELECT slug,title,content,updated_at,portal FROM pages WHERE slug=? AND portal=?")
        .bind(data.slug,portal())
        .first()) ?? null,
      ),
  );
