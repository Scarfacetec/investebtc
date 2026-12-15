import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { getPage, getSidebarLatest } from "@/lib/public.functions";
import { PostCard } from "@/components/site/PostCard";
import { EconomicCalendar } from "@/components/site/EconomicCalendar";
import { previewBrand, socialPreviewMeta } from "@/lib/social-preview";

export const Route = createFileRoute("/pagina/$slug")({
  loader: async ({ params }) => {
    const [page, latest] = await Promise.all([getPage({ data: { slug: params.slug } }), getSidebarLatest()]);
    if (!page) throw notFound();
    return { page, latest };
  },
  head: ({ loaderData }) => {
    const t = loaderData?.page.title ?? "Página";
    const abc=loaderData?.page.portal === "abc24horas";
    const brand=previewBrand(abc);
    const path=`/pagina/${loaderData?.page.slug ?? ""}`;
    const calendar=!abc && loaderData?.page.slug === "calendario-economico";
    const descriptions: Record<string,string> = {
      sobre:"Conheça a InvesteBTC, portal da Investe Btc News sobre criptomoedas e mercado financeiro. Veja sua identificação, cobertura e canais de contato e correção.",
      "guia-bitcoin":"Entenda Bitcoin, BTC, carteiras, autocustódia, transferências e cuidados de segurança. Guia educativo com referências e links para aprofundar os conceitos.",
      "sobre-criptomoedas":"Guia prático de criptomoedas: entenda Bitcoin, Ethereum, carteiras, chaves, taxas, transferências, riscos e como reconhecer golpes.",
      privacidade:"Saiba como a Investe Btc News trata dados no InvesteBTC: contato por WhatsApp, cookies, estatísticas, publicidade e direitos dos titulares.",
      termos:"Conheça as condições de uso do InvesteBTC: conteúdo editorial, riscos financeiros, direitos autorais, publicidade, contas e canais de atendimento.",
      cookies:"Conheça os cookies do InvesteBTC e controle suas preferências de estatísticas e publicidade. Saiba como aceitar, rejeitar ou alterar sua escolha.",
      expediente:"Expediente da InvesteBTC: responsável pela operação, identificação da Investe Btc News, cobertura editorial e contato com a redação pelo WhatsApp.",
      publicidade:"Anuncie na InvesteBTC. Conheça os espaços de publicidade em um portal de criptomoedas e mercado financeiro e solicite uma proposta pelo WhatsApp.",
    };
    const corePage=!abc && Object.hasOwn(descriptions,loaderData?.page.slug ?? "");
    const title=calendar ? "Calendário Econômico Brasil e EUA | InvesteBTC" : `${t} — ${brand.name}`;
    const description=calendar
      ? "Calendário econômico do Brasil e dos Estados Unidos: juros, inflação, emprego e indicadores que movimentam Bitcoin, Ethereum, dólar e Ibovespa."
      : corePage ? descriptions[loaderData!.page.slug] : `${t} — ${brand.name}.`;
    return { meta: [
      { title },
      { name: "description", content: description },
      ...socialPreviewMeta({abc,title,description,path}),
      ...(calendar || corePage ? [{name:"robots",content:"index,follow,max-image-preview:large"},{property:"og:locale",content:"pt_BR"}] : []),
    ], links: [{ rel: "canonical", href: `${brand.base}${path}` }],
    ...(calendar || corePage ? {scripts:[{type:"application/ld+json",children:JSON.stringify({
      "@context":"https://schema.org",
      "@graph":[
        {"@type":calendar?"CollectionPage":loaderData?.page.slug === "sobre"?"AboutPage":"WebPage","@id":`${brand.base}${path}#webpage`,url:`${brand.base}${path}`,name:title,description,inLanguage:"pt-BR",
          isPartOf:{"@type":"WebSite",name:"InvesteBTC",url:`${brand.base}/`},
          publisher:{"@type":"Organization",name:"InvesteBTC",legalName:"Investe Btc News",taxID:"57.598.154/0001-44",url:`${brand.base}/`,logo:{"@type":"ImageObject",url:`${brand.base}/investbtc-logo.webp`}},
          primaryImageOfPage:{"@type":"ImageObject",url:brand.image,width:1200,height:630},
          breadcrumb:{"@id":`${brand.base}${path}#breadcrumb`},
          about:(calendar?["Calendário econômico do Brasil","Calendário econômico dos Estados Unidos","Bitcoin","Ethereum","Dólar","Ibovespa","Copom","Federal Reserve"]:loaderData?.page.slug === "sobre-criptomoedas"?["Criptomoedas","Bitcoin","Ethereum","Segurança de carteiras"]:[t]).map(name=>({"@type":"Thing",name}))},
        {"@type":"BreadcrumbList","@id":`${brand.base}${path}#breadcrumb`,itemListElement:[
          {"@type":"ListItem",position:1,name:"Início",item:`${brand.base}/`},
          {"@type":"ListItem",position:2,name:t,item:`${brand.base}${path}`}
        ]}
      ]
    }).replace(/</g,"\\u003c")}]} : {}) };
  },
  component: () => {
    const { page: p, latest } = Route.useLoaderData();
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
          <article className="min-w-0">
            {["sobre","guia-bitcoin","calendario-economico","sobre-criptomoedas","privacidade","termos","cookies","expediente","publicidade"].includes(p.slug) && p.portal !== "abc24horas" &&
              <nav aria-label="Navegação estrutural" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><Link to="/" className="hover:text-accent">Início</Link><span aria-hidden="true">/</span><span aria-current="page">{p.title}</span></nav>}
            <h1 className="headline border-b-[3px] border-navy pb-3 text-4xl text-navy">{p.title}</h1>
            {p.slug === "calendario-economico" && p.portal !== "abc24horas"
              ? <>
                  {p.content && p.content.replace(/<[^>]*>/g, "").trim() !== "Conteúdo em breve." &&
                    <div className="article-body mt-6" dangerouslySetInnerHTML={{ __html: p.content }} />}
                  <EconomicCalendar />
                </>
              : <div className="article-body mt-6" dangerouslySetInnerHTML={{ __html: p.content }} />}
            {p.slug === "sobre" && <Link to="/contato" className="font-bold text-accent">Fale com a redação →</Link>}
          </article>
          <aside>{latest.length > 0 && <section className="lg:sticky lg:top-4"><h2 className="section-title">Últimas notícias</h2>{latest.slice(0, 5).map((post) => <PostCard key={post.id} post={post} variant="compact" />)}</section>}</aside>
        </div>
      </div>
    );
  },
});
