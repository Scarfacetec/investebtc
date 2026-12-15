import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Bitcoin, ChartNoAxesCombined, DollarSign, Menu, Search, X, CalendarDays, Radio } from "lucide-react";
import { getMarketQuotes, getNav, type MarketQuote } from "@/lib/public.functions";
import { formatLongDate } from "@/lib/format";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SocialIcon, socialLabel } from "./SocialIcon";

export function useNav() {
  return useQuery({ queryKey: ["nav"], queryFn: () => getNav(), staleTime: 30 * 60_000 });
}

export function Header() {
  const { data } = useNav();
  const { data: quotes = [] } = useQuery({ queryKey: ["market-quotes"], queryFn: () => getMarketQuotes(), staleTime: 5 * 60_000, refetchInterval: 5 * 60_000, refetchIntervalInBackground: false });
  const navigate = useNavigate();
  const [q,setQ] = useState("");
  const [date,setDate] = useState("");
  const [open,setOpen] = useState(false);
  useEffect(()=>setDate(formatLongDate()),[]);
  const submit=(e:React.FormEvent)=>{e.preventDefault();if(q.trim().length<2)return;setOpen(false);navigate({to:"/busca",search:{q:q.trim()}});};
  const cats=["criptomoedas","mercado-financeiro","investimentos","analises","colunas"].flatMap(slug=>(data?.categories??[]).filter(c=>c.slug===slug));
  return <header className="invest-header text-navy-foreground">
    <div className="invest-topline"><div className="invest-shell"><span className="invest-date"><CalendarDays size={18}/>{date}</span><strong>Mercados, cripto e investimentos</strong><div className="invest-socials">{(data?.socialLinks??[]).map(s=><a key={s.platform} href={s.url} target="_blank" rel="noopener" aria-label={socialLabel[s.platform as keyof typeof socialLabel]}><SocialIcon platform={s.platform as keyof typeof socialLabel} className="h-4 w-4"/></a>)}</div><span className="invest-quotes-status"><i/>Cotações atualizadas automaticamente</span></div></div>
    <div className="invest-masthead"><div className="invest-shell invest-masthead-grid">
      <div className="invest-brand-search"><Link to="/" aria-label="InvesteBTC — página inicial"><img src="/investbtc-logo.webp" width="450" height="154" alt="InvesteBTC" fetchPriority="high" className="invest-logo"/></Link><form onSubmit={submit} className="invest-search"><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Buscar notícias..." aria-label="Buscar notícias"/><button aria-label="Buscar"><Search size={24}/></button></form></div>
      <div className="invest-hero-space" aria-hidden="true"/>
      <div className="invest-market-desktop"><MarketPanel quotes={quotes}/></div>
    </div></div>
    {(data?.fixedPages?.length??0)>0&&<nav className="invest-fixed-nav" aria-label="Páginas fixas"><div className="invest-shell">{(data?.fixedPages??[]).map(p=><Link key={p.slug} to="/pagina/$slug" params={{slug:p.slug}} activeProps={{className:"invest-active"}}>{p.title}</Link>)}</div></nav>}
    <div className="invest-category-nav"><div className="invest-shell">
      <Sheet open={open} onOpenChange={setOpen}><SheetTrigger className="invest-menu-trigger" aria-label="Abrir menu"><Menu size={23}/>Menu</SheetTrigger><SheetContent side="left" className="overflow-y-auto bg-[#041426] text-white"><SheetTitle className="text-white">InvesteBTC</SheetTitle><nav className="invest-drawer-nav"><Link to="/" onClick={()=>setOpen(false)}>Início</Link>{cats.map(c=><Link key={c.id} to="/categoria/$slug" params={{slug:c.slug}} onClick={()=>setOpen(false)}>{c.name}</Link>)}{(data?.fixedPages??[]).map(p=><Link key={p.slug} to="/pagina/$slug" params={{slug:p.slug}} onClick={()=>setOpen(false)}>{p.title}</Link>)}<a href="https://abc24horas.investebtc.com.br">ABC 24 Horas ↗</a></nav></SheetContent></Sheet>
      <nav className="invest-desktop-menu" aria-label="Categorias"><Link to="/" activeOptions={{exact:true}} activeProps={{className:"invest-active"}}>Início</Link>{cats.map(c=><Link key={c.id} to="/categoria/$slug" params={{slug:c.slug}} activeProps={{className:"invest-active"}}>{c.name}</Link>)}</nav>
      <a className="invest-abc-button" href="https://abc24horas.investebtc.com.br"><Radio size={20}/>ABC 24 Horas</a>
    </div></div>
    <div className="invest-market-mobile"><div className="invest-shell"><MarketPanel quotes={quotes}/></div></div>
  </header>;
}

function MarketPanel({ quotes }: { quotes: MarketQuote[] }) {
  const symbols: MarketQuote["symbol"][] = ["BTC", "ETH", "IBOV", "DÓLAR"];
  return <section className="invest-market-panel" aria-label="Painel de cotações">
    <div className="invest-market-heading"><h2><ChartNoAxesCombined aria-hidden="true"/>Painel de cotações</h2><span>POR HORA</span></div>
    <table><caption className="sr-only">Bitcoin e Ethereum em dólar americano, Ibovespa em pontos e dólar em reais. Atualização por hora.</caption>
      <thead><tr><th scope="col">Ativo</th><th scope="col">Preço</th><th scope="col">Variação</th></tr></thead>
      <tbody>{symbols.map(symbol=>{
        const quote=quotes.find(item=>item.symbol===symbol);
        const value=quote?.value==null?"—":quote.currency==="POINTS"?new Intl.NumberFormat("pt-BR",{maximumFractionDigits:0}).format(quote.value):new Intl.NumberFormat("pt-BR",{style:"currency",currency:quote.currency,minimumFractionDigits:2,maximumFractionDigits:2}).format(quote.value);
        const change=quote?.change;
        return <tr key={symbol}><th scope="row"><span className="invest-market-asset">{symbol==="BTC"?<Bitcoin className="invest-market-btc" aria-hidden="true"/>:symbol==="ETH"?<svg viewBox="0 0 16 24" className="invest-market-eth" aria-hidden="true"><path fill="currentColor" d="M8 0 0 13l8 5 8-5L8 0Zm0 20-8-5 8 9 8-9-8 5Z"/></svg>:symbol==="IBOV"?<ChartNoAxesCombined className="invest-market-green" aria-hidden="true"/>:<DollarSign className="invest-market-green" aria-hidden="true"/>}{symbol}</span></th><td>{value}</td><td className={change==null?"invest-market-neutral":change>=0?"invest-market-up":"invest-market-down"}>{change==null?"—":<><span aria-hidden="true">{change>=0?"▲":"▼"}</span> {change>=0?"+":"−"}{Math.abs(change).toLocaleString("pt-BR",{maximumFractionDigits:2})}%</>}</td></tr>;
      })}</tbody>
    </table>
  </section>;
}
export function MobileMenuClose() { return <X />; }

