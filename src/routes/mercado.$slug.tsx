import { createFileRoute, notFound } from "@tanstack/react-router";
import { getListing } from "@/lib/public.functions";
import { Listing } from "@/components/site/Listing";
import { absoluteUrl } from "@/lib/format";
import { collectionSchema, serializeJsonLd } from "@/lib/news-seo";
import { socialPreviewMeta } from "@/lib/social-preview";

export const Route = createFileRoute("/mercado/$slug")({
  loader: async ({ params }) => {
    const r = await getListing({ data: { kind: "cidade", slug: params.slug, page: 0 } });
    if (!r.entity) throw notFound();
    return r;
  },
  head: ({ loaderData }) => {
    const n = loaderData?.entity?.name ?? "Mercado";
    const url = absoluteUrl(`/mercado/${loaderData?.entity?.slug ?? ""}`);
    return { meta: [
      { title: `${n} — InvesteBTC` },
      { name: "description", content: `Notícias e análises sobre ${n} na InvesteBTC.` },
      ...socialPreviewMeta({abc:false,title:`${n} — InvesteBTC`,description:`Tudo o que acontece em ${n}.`,path:url}),
      ...(!loaderData?.posts.length ? [{ name: "robots", content: "noindex,follow" }] : []),
    ], links: [{ rel: "canonical", href: url }], scripts:[{type:"application/ld+json",children:serializeJsonLd(collectionSchema(`Notícias sobre ${n}`,url,loaderData?.posts??[],false))}] };
  },
  component: () => {
    const r = Route.useLoaderData();
    return <Listing kind="cidade" slug={r.entity!.slug} title={`Notícias sobre ${r.entity!.name}`} initial={r.posts} hasMore={r.hasMore} />;
  },
});
