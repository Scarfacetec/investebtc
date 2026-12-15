import { createFileRoute } from "@tanstack/react-router";
import { getWeeklyCryptoAnalysis } from "@/lib/public.functions";
import { PostCard } from "@/components/site/PostCard";
import { BannerSlot } from "@/components/site/BannerSlot";
import { absoluteUrl } from "@/lib/format";

const path = "/analises/cripto-semanal";

export const Route = createFileRoute("/analises/cripto-semanal")({
  loader: () => getWeeklyCryptoAnalysis(),
  head: ({ loaderData }) => ({
    meta: [
      { title: "Análise Semanal de Bitcoin e Ethereum — InvesteBTC" },
      { name: "description", content: "Análises semanais de Bitcoin e Ethereum: cenários, dados, suportes, resistências e riscos para acompanhar o mercado de criptomoedas." },
      { property: "og:title", content: "Análise Semanal de Bitcoin e Ethereum — InvesteBTC" },
      { property: "og:description", content: "Acompanhe as análises semanais de Bitcoin e Ethereum da InvesteBTC." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteUrl(path) },
      ...(!loaderData?.posts.length ? [{ name: "robots", content: "noindex,follow" }] : []),
    ],
    links: [{ rel: "canonical", href: absoluteUrl(path) }],
  }),
  component: WeeklyCryptoAnalysis,
});

function WeeklyCryptoAnalysis() {
  const { posts, latest } = Route.useLoaderData();
  return <div className="mx-auto max-w-7xl px-4 py-6">
    <BannerSlot position="topo" />
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
      <main>
        <span className="kicker">Série editorial</span>
        <h1 className="headline mt-2 text-3xl text-navy md:text-5xl">Análise Semanal Cripto</h1>
        <p className="mt-3 max-w-3xl text-lg text-muted-foreground">Toda sexta-feira, a InvesteBTC reúne dados, cenários, suportes, resistências e riscos de Bitcoin e Ethereum para o fim de semana.</p>
        <p className="mt-3 rounded-sm border-l-4 border-accent bg-surface p-3 text-sm text-muted-foreground">Conteúdo informativo e educacional. Não constitui recomendação de investimento.</p>
        {posts.length ? <div className="mt-8 grid gap-6 sm:grid-cols-2">{posts.map((post) => <PostCard key={post.id} post={post} />)}</div> : <p className="mt-8 rounded-sm bg-surface p-6 text-muted-foreground">A primeira análise semanal será publicada em breve.</p>}
      </main>
      <aside className="space-y-7"><BannerSlot position="lateral" />{latest.length > 0 && <section><h2 className="section-title">Últimas notícias</h2>{latest.map((post) => <PostCard key={post.id} post={post} variant="compact" />)}</section>}</aside>
    </div>
  </div>;
}
