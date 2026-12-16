import { createFileRoute, notFound } from "@tanstack/react-router";
import { getListing } from "@/lib/public.functions";
import { Listing } from "@/components/site/Listing";
import { absoluteUrl } from "@/lib/format";
import { collectionSchema, serializeJsonLd } from "@/lib/news-seo";
import { socialPreviewMeta } from "@/lib/social-preview";

export const Route = createFileRoute("/categoria/$slug")({
  loader: async ({ params }) => {
    const r = await getListing({ data: { kind: "categoria", slug: params.slug, page: 0 } });
    if (!r.entity) throw notFound();
    return r;
  },
  head: ({ loaderData }) => {
    const n = loaderData?.entity?.name ?? "Editoria";
    const abc = loaderData?.entity?.portal === "abc24horas";
    const site = abc ? "ABC 24 Horas" : "InvesteBTC";
    const url = `${abc ? "https://abc24horas.investebtc.com.br" : "https://investebtc.com.br"}/categoria/${loaderData?.entity?.slug ?? ""}`;
    return { meta: [
      { title: `${n} — ${site}` },
      { name: "description", content: abc ? `Notícias de ${n} no Grande ABC, Ribeirão Pires e Rio Grande da Serra. Acompanhe no ABC 24 Horas.` : `Últimas notícias e análises de ${n} na InvesteBTC.` },
      ...socialPreviewMeta({abc,title:`${n} — ${site}`,description:`Últimas notícias de ${n}.`,path:url}),
      ...(!loaderData?.posts.length ? [{ name: "robots", content: "noindex,follow" }] : []),
    ], links: [{ rel: "canonical", href: url }], scripts:[{type:"application/ld+json",children:serializeJsonLd(collectionSchema(n,url,loaderData?.posts??[],abc))}] };
  },
  component: () => {
    const r = Route.useLoaderData();
    return <Listing kind="categoria" slug={r.entity!.slug} title={r.entity!.name} initial={r.posts} hasMore={r.hasMore} />;
  },
});
