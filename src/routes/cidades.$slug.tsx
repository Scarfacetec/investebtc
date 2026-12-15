import { createFileRoute, notFound } from "@tanstack/react-router";
import { getAbcCity } from "@/lib/public.functions";
import { socialPreviewMeta } from "@/lib/social-preview";
import { ABC_URL } from "@/lib/abc-seo";
import { PostCard } from "@/components/site/PostCard";

export const Route = createFileRoute("/cidades/$slug")({
  loader:async({params})=>{const result=await getAbcCity({data:{slug:params.slug}});if(!result)throw notFound();return result;},
  head:({loaderData})=>{
    const city=loaderData?.city;
    if(!city)return {};
    const title=`${city.name} 24 horas: notícias de hoje | ABC 24 Horas`;
    const description=`Acompanhe notícias de ${city.name}: cotidiano, serviços, política, segurança e acontecimentos locais no Grande ABC. Informação regional no ABC 24 Horas.`;
    const url=`${ABC_URL}/cidades/${city.slug}`;
    return {meta:[{title},{name:"description",content:description},...socialPreviewMeta({abc:true,title,description,path:url})],links:[{rel:"canonical",href:url}],scripts:[{type:"application/ld+json",children:JSON.stringify({"@context":"https://schema.org","@type":"CollectionPage",name:title,description,url,about:{"@type":"City",name:city.name},isPartOf:{"@id":`${ABC_URL}/#website`}})}]};
  },
  component:CityPage,
});
function CityPage(){const {city,posts}=Route.useLoaderData();return <div className="abc-container abc-home"><span className="kicker">Notícias do Grande ABC</span><h1 className="headline mt-3 text-4xl">{city.name} 24 horas</h1><p className="my-5 max-w-3xl text-sm leading-7 text-muted-foreground">Informação local para acompanhar o dia a dia de {city.name}: serviços públicos, mobilidade, política, segurança e a vida da comunidade.{city.slug==="ribeirao-pires"&&" Pensar Ribeirão Pires é olhar para a cidade, ouvir seus moradores e acompanhar os temas que fazem parte da vida local."}</p><div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">{posts.map(p=><PostCard key={p.id} post={p}/>)}</div>{!posts.length&&<p className="border-t py-8 text-sm text-muted-foreground">As notícias desta cidade aparecerão aqui conforme forem publicadas pela redação.</p>}</div>}
