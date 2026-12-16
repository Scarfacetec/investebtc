import { SITE, SITE_URL } from "./format";
export const serializeJsonLd = (value: unknown) =>
  JSON.stringify(value).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
export function newsBrand(abc = false) {
  const base = abc ? "https://abc24horas.investebtc.com.br" : SITE_URL;
  const name = abc ? "ABC 24 Horas" : "InvesteBTC";
  return {
    base,
    name,
    publisher: {
      "@type": "NewsMediaOrganization",
      "@id": base + "/#organization",
      name,
      url: base + "/",
      logo: {
        "@type": "ImageObject",
        url: base + "/" + (abc ? "abc24horas-logo-transparent.png" : "investbtc-logo.webp"),
      },
      ...(!abc ? { sameAs: [SITE.instagram] } : {}),
    },
  };
}
export function schemaDate(value: string | null | undefined) {
  if (!value) return undefined;
  // Do not infer a time zone for legacy dates that do not contain one.
  if (
    /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/.test(value) &&
    !Number.isNaN(Date.parse(value))
  )
    return new Date(value).toISOString();
  const day = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    !Number.isNaN(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day
    ? day
    : undefined;
}
export function homeSchema(description: string) {
  const { base, name, publisher } = newsBrand();
  return {
    "@context": "https://schema.org",
    "@graph": [
      publisher,
      {
        "@type": "WebSite",
        "@id": base + "/#website",
        url: base + "/",
        name,
        inLanguage: "pt-BR",
        publisher: { "@id": publisher["@id"] },
      },
      {
        "@type": "WebPage",
        "@id": base + "/#webpage",
        url: base + "/",
        name,
        description,
        inLanguage: "pt-BR",
        isPartOf: { "@id": base + "/#website" },
        about: { "@id": publisher["@id"] },
      },
    ],
  };
}
export function breadcrumbs(items: Array<{ name: string; url: string }>, id: string) {
  return {
    "@type": "BreadcrumbList",
    "@id": id,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}
type Story = { slug: string; title: string };
export function collectionSchema(name: string, url: string, posts: Story[], abc = false) {
  const { base, publisher } = newsBrand(abc);
  return {
    "@context": "https://schema.org",
    "@graph": [
      publisher,
      {
        "@type": "CollectionPage",
        "@id": url + "#webpage",
        url,
        name,
        inLanguage: "pt-BR",
        publisher: { "@id": publisher["@id"] },
        breadcrumb: { "@id": url + "#breadcrumb" },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: posts.map((post, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: post.title,
            url: base + "/noticias/" + encodeURIComponent(post.slug),
          })),
        },
      },
      breadcrumbs(
        [
          { name: "Início", url: base + "/" },
          { name, url },
        ],
        url + "#breadcrumb",
      ),
    ],
  };
}
type ArticleInput = {
  title: string;
  description: string;
  url: string;
  image: string;
  author: string;
  published?: string | null;
  modified?: string | null;
  category?: { name: string; slug: string } | null;
  sources?: Array<{ name: string; url?: string }>;
  abc?: boolean;
};
export function articleSchema(input: ArticleInput) {
  const { base, publisher } = newsBrand(input.abc);
  const published = schemaDate(input.published);
  const modified = schemaDate(input.modified);
  const author = input.author?.trim();
  const trail = [{ name: "Início", url: base + "/" }];
  if (input.category)
    trail.push({
      name: input.category.name,
      url: base + "/categoria/" + encodeURIComponent(input.category.slug),
    });
  trail.push({ name: input.title, url: input.url });
  return {
    "@context": "https://schema.org",
    "@graph": [
      publisher,
      {
        "@type": "NewsArticle",
        "@id": input.url + "#article",
        url: input.url,
        headline: input.title.replace(/\s+/g, " ").trim(),
        description: input.description,
        inLanguage: "pt-BR",
        datePublished: published,
        dateModified: modified && (!published || modified >= published) ? modified : undefined,
        image: [input.image],
        mainEntityOfPage: { "@id": input.url + "#webpage" },
        publisher: { "@id": publisher["@id"] },
        ...(author
          ? {
              author: {
                "@type": /^reda[çc][ãa]o\b/i.test(author) ? "Organization" : "Person",
                name: author,
              },
            }
          : {}),
        ...(input.category ? { articleSection: input.category.name } : {}),
        ...(input.sources?.some((source) => /^https?:\/\//i.test(source.url ?? ""))
          ? {
              isBasedOn: input.sources
                .filter((source) => /^https?:\/\//i.test(source.url ?? ""))
                .map((source) => ({ "@type": "CreativeWork", name: source.name, url: source.url })),
            }
          : {}),
      },
      {
        "@type": "WebPage",
        "@id": input.url + "#webpage",
        url: input.url,
        name: input.title,
        inLanguage: "pt-BR",
        breadcrumb: { "@id": input.url + "#breadcrumb" },
        mainEntity: { "@id": input.url + "#article" },
      },
      breadcrumbs(trail, input.url + "#breadcrumb"),
    ],
  };
}
