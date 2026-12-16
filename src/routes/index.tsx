import { createFileRoute, Link } from "@tanstack/react-router";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Instagram } from "lucide-react";
import { useEffect, useState } from "react";
import { getHome, getLatest, type CardPost } from "@/lib/public.functions";
import { PostCard, Kicker, Thumb } from "@/components/site/PostCard";
import { BannerSlot } from "@/components/site/BannerSlot";
import { MostRead } from "@/components/site/MostRead";
import { Newsletter } from "@/components/site/Newsletter";
import { Button } from "@/components/ui/button";
import { formatDateTime, SITE } from "@/lib/format";
import { absoluteUrl } from "@/lib/format";
import { previewBrand, socialPreviewMeta } from "@/lib/social-preview";
import { homeSchema, serializeJsonLd } from "@/lib/news-seo";
import { ABC_URL, ABC_DESCRIPTION, abcOrganization } from "@/lib/abc-seo";

export const Route = createFileRoute("/")({
  head: ({loaderData}) => {
    const abc=loaderData?.portal === "abc24horas";
    const brand=previewBrand(abc);
    const title=abc ? "ABC 24 Horas — Notícias do Grande ABC" : "InvesteBTC — Criptomoedas, mercados e investimentos";
    const description=abc ? ABC_DESCRIPTION : "Notícias, análises e dados para acompanhar criptomoedas, mercado financeiro, economia e tecnologia.";
    return {
      meta:[{title},{name:"description",content:description},...socialPreviewMeta({abc,title,description,path:"/"})],
      links:[{rel:"canonical",href:brand.base+"/"}],
      scripts:[{type:"application/ld+json",children:serializeJsonLd(abc ? abcOrganization : homeSchema(description))}],
    };
  },
  loader: () => getHome(),
  component: Home,
});

function Home() {
  const initial = Route.useLoaderData();
  const { data: home } = useQuery({
    queryKey: ["home"],
    queryFn: () => getHome(),
    initialData: initial,
    staleTime: 2 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchIntervalInBackground: false,
  });
  if (home.portal === "ela")
    return <ElaPodeMaisHome posts={home.latest} investPosts={home.partnerLatest} />;
  if (home.portal === "abc24horas") return <Abc24Home posts={home.latest} investPosts={home.partnerLatest} />;
  const empty = home.latest.length === 0;

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4">
        <BannerSlot position="topo" />
      </div>
      {empty ? (
        <EmptyState />
      ) : (
        <>
          <Headlines posts={home.latest.slice(0, 5)} />
          <div className="mx-auto max-w-7xl px-4">
            <BannerSlot position="abaixo-manchetes" />
          </div>
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-6 lg:grid-cols-[1fr_320px]">
            <Latest initial={home.latest} />
            <aside className="space-y-8">
              <MostRead fallback={home.latest} />
              <BannerSlot position="lateral" />
              <InstagramBox />
            </aside>
          </div>
          {home.regional.length > 0 && <MarketFocus posts={home.regional} />}
          {home.partnerLatest.length > 0 && (
            <PortalBlock
              title="ABC 24 Horas"
              posts={home.partnerLatest}
              hrefBase="https://abc24horas.investebtc.com.br"
            />
          )}
          <div className="mx-auto max-w-7xl space-y-12 px-4 py-10">
            {home.sections.map((s, i) => (
              <div key={s.category.id}>
                <section>
                  <div className="flex items-end justify-between">
                    <h2 className="section-title flex-1">{s.category.name}</h2>
                    <Link
                      to="/categoria/$slug"
                      params={{ slug: s.category.slug }}
                      className="ml-4 pb-2 font-display text-xs font-bold uppercase text-accent hover:underline"
                    >
                      Ver todas →
                    </Link>
                  </div>
                  <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {s.posts.map((p) => (
                      <PostCard key={p.id} post={p} />
                    ))}
                  </div>
                </section>
                {i % 3 === 1 && <BannerSlot position="entre-noticias" />}
              </div>
            ))}
          </div>
        </>
      )}
      <Newsletter />
    </div>
  );
}

function Abc24Home({ posts, investPosts }: { posts: CardPost[]; investPosts: CardPost[] }) {
  return <div><div className="abc-container abc-home-ad"><BannerSlot position="topo" className="abc-top-ad" /></div><div className="abc-container abc-home"><div className="abc-section-heading"><h1>Últimas notícias</h1><span>ABC 24 HORAS</span></div>{posts.length>0 ? <><div className="abc-lead-grid"><div>{posts[0]&&<Link to="/noticias/$slug" params={{slug:posts[0].slug}} className="abc-lead"><Thumb priority sizes="(min-width: 1024px) 65vw, 100vw" src={posts[0].cover_url} alt={posts[0].title} className="absolute inset-0 h-full w-full"/><div><Kicker post={posts[0]}/><h2>{posts[0].title}</h2><time>{formatDateTime(posts[0].published_at)}</time></div></Link>}</div><aside><h2 className="abc-local-title">Perto de você</h2><Link to="/busca" search={{q:"Ribeirão Pires"}} className="abc-city-card"><span>ESTÂNCIA TURÍSTICA</span><strong>Ribeirão Pires</strong><span>Acompanhe as notícias →</span></Link><Link to="/busca" search={{q:"Rio Grande da Serra"}} className="abc-city-card"><span>NOSSA REGIÃO</span><strong>Rio Grande da Serra</strong><span>Acompanhe as notícias →</span></Link></aside></div><div className="abc-news-grid grid sm:grid-cols-2 lg:grid-cols-3">{posts.slice(1).map(post=><PostCard key={post.id} post={post}/>)}</div></> : <div className="abc-welcome"><span>RIBEIRÃO PIRES · RIO GRANDE DA SERRA · GRANDE ABC</span><h2>A sua região merece estar em destaque.</h2><p>Este é o espaço das notícias locais do ABC 24 Horas. As próximas publicações da redação aparecerão aqui.</p></div>}</div>{investPosts.length>0&&<PortalBlock title="Economia e investimentos · InvesteBTC" posts={investPosts} hrefBase="https://investebtc.com.br" />}</div>;
}

function ElaPodeMaisHome({ posts, investPosts }: { posts: CardPost[]; investPosts: CardPost[] }) {
  const topics = [
    "Organização financeira",
    "Investimentos",
    "Renda extra",
    "Vida em família",
    "Realização de sonhos",
  ];
  return (
    <div className="ela-portal bg-[#fff8fb]">
      <header>
        <img
          src="/ela-pode-mais-banner.jpeg"
          alt="Ela Pode Mais — Finanças, oportunidades e investimentos para transformar vidas"
          className="block w-full"
        />
        <nav className="border-b border-pink-100 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm font-semibold text-navy">
            <a href="https://investebtc.com.br" className="text-pink-700 hover:underline">
              ← Voltar ao InvesteBTC
            </a>
            {topics.map((topic) => (
              <a
                key={topic}
                href={`/#${topic.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                className="hover:text-pink-700"
              >
                {topic}
              </a>
            ))}
          </div>
        </nav>
      </header>
      <section className="portal-news-block mx-auto max-w-7xl px-4 py-10">
        <h1 className="headline text-3xl text-navy">Ela Pode Mais</h1>
        <p className="mt-2 text-muted-foreground">
          Finanças, oportunidades e investimentos para transformar vidas.
        </p>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
        {posts.length === 0 && (
          <p className="mt-6 text-muted-foreground">
            As primeiras matérias da editoria estão a caminho.
          </p>
        )}
      </section>
      {investPosts.length > 0 && (
        <PortalBlock
          title="Últimas do InvesteBTC"
          posts={investPosts}
          hrefBase="https://investebtc.com.br"
        />
      )}
    </div>
  );
}
function PortalBlock({
  title,
  posts,
  hrefBase,
}: {
  title: string;
  posts: CardPost[];
  hrefBase: string;
}) {
  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <h2 className="section-title">{title}</h2>
      <div className="mt-5 grid gap-6 sm:grid-cols-3">
        {posts.slice(0, 3).map((post) => (
          <a key={post.id} href={`${hrefBase}/noticias/${post.slug}`} className="group block">
            <Thumb
              src={post.cover_url}
              alt={post.title}
              className="aspect-[16/9] w-full object-cover"
            />
            <h3 className="headline mt-2 text-lg text-navy group-hover:text-primary">
              {post.title}
            </h3>
          </a>
        ))}
      </div>
    </section>
  );
}

function Headlines({ posts }: { posts: CardPost[] }) {
  const slides = posts.slice(0, 5);
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const rotation = window.setInterval(
      () => setCurrent((value) => (value + 1) % slides.length),
      6500,
    );
    return () => window.clearInterval(rotation);
  }, [slides.length]);
  const main = slides[current] ?? slides[0];
  if (!main) return null;
  return (
    <section className="w-full pt-1">
      <div className="relative overflow-hidden bg-navy shadow-sm">
        <article className="group relative mx-auto max-w-[1600px] overflow-hidden">
          <Link
            to="/noticias/$slug"
            params={{ slug: main.slug }}
            className="relative flex min-h-[72vw] flex-col justify-end sm:min-h-[56vw] lg:min-h-[540px]"
          >
            <Thumb
              key={main.id}
              src={main.cover_url}
              alt={main.title}
              priority
              sizes="100vw"
              className="absolute inset-0 h-full w-full object-cover opacity-90 transition-transform duration-700 group-hover:scale-105"
            />
            <div className="headline-shade absolute inset-0 bg-gradient-to-t from-navy via-navy/60 via-40% to-navy/10" />
            <div className="headline-copy relative mx-auto w-full max-w-7xl p-5 pt-20 md:p-10 md:pt-32 lg:px-12">
              <Kicker post={main} />
              <h1 className="headline mt-2 max-w-4xl text-3xl text-navy-foreground md:text-5xl lg:text-6xl">
                {main.title}
              </h1>
              {main.subtitle && (
                <p className="mt-3 hidden max-w-3xl text-lg text-navy-foreground/85 md:block">{main.subtitle}</p>
              )}
              <time className="mt-4 block text-xs text-navy-foreground/75">
                {formatDateTime(main.published_at)}
              </time>
            </div>
          </Link>
        </article>
        {slides.length > 1 && <>
          <button type="button" aria-label="Notícia anterior" onClick={() => setCurrent((value) => (value - 1 + slides.length) % slides.length)} className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-navy/70 p-2 text-navy-foreground transition hover:bg-accent hover:text-accent-foreground md:left-6"><ChevronLeft className="h-6 w-6" /></button>
          <button type="button" aria-label="Próxima notícia" onClick={() => setCurrent((value) => (value + 1) % slides.length)} className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-navy/70 p-2 text-navy-foreground transition hover:bg-accent hover:text-accent-foreground md:right-6"><ChevronRight className="h-6 w-6" /></button>
          <div className="absolute inset-x-0 bottom-4 z-10 mx-auto flex max-w-7xl justify-end gap-2 px-5 md:bottom-6 md:px-12">
            {slides.map((post, index) => <button key={post.id} type="button" aria-label={`Exibir notícia ${index + 1}`} onClick={() => setCurrent(index)} className={`h-2.5 rounded-full transition-all ${index === current ? "w-8 bg-accent" : "w-2.5 bg-white/70 hover:bg-white"}`} />)}
          </div>
        </>}
      </div>
    </section>
  );
}

function Latest({ initial }: { initial: CardPost[] }) {
  const q = useInfiniteQuery({
    queryKey: ["latest"],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getLatest({ data: { page: pageParam } }),
    getNextPageParam: (last, all) => (last.length === 10 ? all.length : undefined),
    initialData: { pages: [initial], pageParams: [0] },
    staleTime: 2 * 60_000,
    refetchInterval: 5 * 60_000,
    refetchIntervalInBackground: false,
  });
  const posts = q.data.pages.flat();
  return (
    <section>
      <h2 className="section-title">Últimas notícias</h2>
      <div>
        {posts.map((p) => (
          <PostCard key={p.id} post={p} variant="row" />
        ))}
      </div>
      {q.hasNextPage && (
        <Button
          variant="navy"
          className="mt-6 w-full"
          onClick={() => q.fetchNextPage()}
          disabled={q.isFetchingNextPage}
        >
          {q.isFetchingNextPage ? "Carregando..." : "Carregar mais notícias"}
        </Button>
      )}
    </section>
  );
}

function MarketFocus({ posts }: { posts: CardPost[] }) {
  return (
    <section className="bg-surface py-10">
      <div className="mx-auto max-w-7xl px-4">
        <div className="flex flex-wrap items-center gap-4 border-b-[3px] border-navy pb-3">
          <span className="rounded bg-accent px-3 py-2 font-display text-sm font-black text-accent-foreground">
            MERCADO
          </span>
          <h2 className="headline text-2xl uppercase text-navy">Em foco</h2>
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {posts.slice(0, 8).map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

function InstagramBox() {
  return (
    <div className="bg-navy p-6 text-navy-foreground">
      <Instagram className="h-8 w-8 text-accent" />
      <h3 className="headline mt-3 text-xl">Siga a InvesteBTC</h3>
      <p className="mt-1 text-sm text-navy-foreground/70">
        Análises e movimentos do mercado em tempo real no Instagram {SITE.instagramHandle}.
      </p>
      <Button asChild variant="accent" className="mt-4 w-full">
        <a href={SITE.instagram} target="_blank" rel="noopener">
          Seguir no Instagram
        </a>
      </Button>
    </div>
  );
}

function EmptyState() {
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 text-center">
      <span className="kicker">Em breve</span>
      <h1 className="headline mt-2 text-4xl text-navy">As primeiras notícias estão a caminho</h1>
      <p className="mt-3 text-muted-foreground">
        A redação da InvesteBTC está preparando as primeiras análises de cripto e mercado. Enquanto
        isso, acompanhe nosso Instagram.
      </p>
      <Button asChild variant="accent" className="mt-6">
        <a href={SITE.instagram} target="_blank" rel="noopener">
          Seguir {SITE.instagramHandle}
        </a>
      </Button>
    </section>
  );
}
