import { Link } from "@tanstack/react-router";
import { Radio, ArrowUpRight, Menu, X, Search } from "lucide-react";
import { useState } from "react";
import { useNav } from "./Header";
import { SocialIcon, socialLabel } from "./SocialIcon";
import { ABC_CITIES } from "@/lib/abc-seo";

export const abcCities = ["Ribeirão Pires", "Rio Grande da Serra", "Santo André", "São Bernardo do Campo", "São Caetano do Sul", "Diadema", "Mauá"];
export function AbcHeader() {
  const { data } = useNav();
  const [menuOpen,setMenuOpen]=useState(false);
  return <header className="abc-header">
    <div className="abc-topline"><div className="abc-container"><span>INFORMAÇÃO PERTO DE VOCÊ</span><a href="https://investebtc.com.br">Conheça o InvesteBTC <ArrowUpRight size={12} /></a></div></div>
    <Link to="/" className="abc-reference-masthead" aria-label="ABC 24 Horas — O Grande ABC em tempo real. Página inicial"><span className="sr-only">ABC 24 Horas. O Grande ABC em tempo real. As cidades, as pessoas e os fatos que fazem parte do seu dia.</span></Link>
    <div className="abc-mobile-menu-bar"><button type="button" aria-expanded={menuOpen} aria-controls="abc-editorial-menu" onClick={()=>setMenuOpen(value=>!value)}>{menuOpen ? <X size={21}/> : <Menu size={21}/>} Menu</button><Link to="/busca" search={{q:""}} onClick={()=>setMenuOpen(false)} aria-label="Buscar notícias"><Search size={21}/></Link></div>
    <nav id="abc-editorial-menu" className="abc-mainnav" data-open={menuOpen} aria-label="Editorias"><div className="abc-container"><Link to="/" onClick={()=>setMenuOpen(false)}>Últimas notícias</Link>{(data?.categories ?? []).filter(c => c.name !== "Últimas Notícias").map(c => <Link key={c.id} to="/categoria/$slug" params={{slug:c.slug}} onClick={()=>setMenuOpen(false)}>{c.name}</Link>)}<Link to="/busca" search={{q:""}} onClick={()=>setMenuOpen(false)}>Buscar</Link></div></nav>
    <div className="abc-livebar"><div className="abc-container"><span className="abc-live-label">AO VIVO</span><Radio aria-hidden="true" className="abc-live-icon" /><div className="abc-live-content">{data?.latest?.[0] ? <Link to="/noticias/$slug" params={{slug:data.latest[0].slug}}>{data.latest[0].title}</Link> : <span>Acompanhe as principais notícias do Grande ABC em tempo real</span>}</div><span className="abc-live-dot" aria-hidden="true" /></div></div>
  </header>;
}
function AbcSocials() {
  const { data } = useNav();
  return <section className="abc-footer-socials"><h2>Redes sociais</h2><div className="flex flex-col items-start gap-3">{(data?.socialLinks ?? []).map(s => <a key={s.platform} href={s.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm"><SocialIcon platform={s.platform as keyof typeof socialLabel} className="h-5 w-5" />{socialLabel[s.platform as keyof typeof socialLabel]}</a>)}</div></section>;
}
export function AbcFooter() {
  const { data } = useNav();
  return <footer className="abc-footer"><div className="abc-container abc-footer-grid"><div><img src="/abc24horas-logo-transparent.png" width="900" height="281" alt="ABC 24 Horas" /><p>Jornalismo perto de você.<br />Informação e acontecimentos do Grande ABC, com atenção especial a Ribeirão Pires e Rio Grande da Serra.</p></div><div><h2>Nossas cidades</h2><ul>{abcCities.map(city=><li key={city}><Link to="/cidades/$slug" params={{slug:ABC_CITIES.find(c=>c.name===city)!.slug}}>{city}</Link></li>)}</ul></div><div><h2>Parceiros</h2><ul>{(data?.partners??[]).map(p=><li key={p.id}><a className="abc-partner" href={p.link_url} target="_blank" rel="noopener sponsored">{p.logo_url&&<img src={p.logo_url} width="40" height="40" alt="" loading="lazy" />}<span>{p.name}</span></a></li>)}</ul></div><AbcSocials /></div><div className="abc-container abc-footer-bottom"><span>© {new Date().getFullYear()} ABC 24 Horas. Todos os direitos reservados.</span><a href="https://investebtc.com.br/admin">Acesso restrito</a></div></footer>;
}
