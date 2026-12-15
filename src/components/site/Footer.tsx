import { Link } from "@tanstack/react-router";
import { LockKeyhole, MessageCircle } from "lucide-react";
import { SITE } from "@/lib/format";
import { useNav } from "./Header";
import { BannerSlot } from "./BannerSlot";
import { SocialIcon, socialLabel } from "./SocialIcon";
import { openCookiePreferences } from "@/lib/cookie-consent";

export function Footer() {
  const { data } = useNav();
  const footerPages = data?.footerPages ?? [
    {slug:"sobre",title:"Sobre a InvesteBTC"},{slug:"publicidade",title:"Anuncie na InvesteBTC"},{slug:"expediente",title:"Expediente"},
    {slug:"privacidade",title:"Política de Privacidade"},{slug:"cookies",title:"Política de Cookies"},{slug:"termos",title:"Termos de Uso"},
  ];
  const shortTopic = (title: string) => title.length > 66 ? `${title.slice(0, 63).trimEnd()}…` : title;
  return (
    <>
      <div className="mx-auto max-w-7xl px-4"><BannerSlot position="rodape" /></div>
      <footer className="invest-footer mt-10 text-navy-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-5">
          <div>
            <img src="/investbtc-logo.webp" width="450" height="154" alt="InvesteBTC" className="h-16 w-auto object-contain" />
            <p className="mt-2 font-display font-bold text-accent">{SITE.slogan}</p>
            <p className="mt-3 text-sm text-navy-foreground/70">Notícias, análises e contexto para você acompanhar o universo cripto, os mercados e a economia.</p>
          </div>
          <div>
            <h4 className="mb-3 font-display text-sm font-black uppercase tracking-wider text-accent">Últimas notícias</h4>
            <ul className="space-y-2.5 text-sm">
              {(data?.latest ?? []).map((post) => <li key={post.id}><Link to="/noticias/$slug" params={{ slug: post.slug }} className="block leading-snug text-navy-foreground/80 hover:text-accent">{shortTopic(post.title)}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-display text-sm font-black uppercase tracking-wider text-accent">Parceiros</h4>
            {(data?.partners?.length ?? 0) > 0 ? <ul className="space-y-3">{(data?.partners ?? []).map((partner) => <li key={partner.id}><a href={partner.link_url} target="_blank" rel="noopener sponsored" title={partner.name} className="flex items-center gap-2.5 text-sm font-semibold text-navy-foreground/85 transition hover:text-accent"><span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-navy-foreground/20 bg-white/95 p-1.5">{partner.logo_url ? <img src={partner.logo_url} alt="" className="h-full w-full object-contain" /> : <span className="text-center text-[9px] font-bold leading-tight text-navy">{partner.name}</span>}</span><span>{partner.name}</span></a></li>)}</ul> : <p className="text-sm text-navy-foreground/60">Em breve</p>}
          </div>
          <div>
            <h4 className="mb-3 font-display text-sm font-black uppercase tracking-wider text-accent">Fale com a gente</h4>
            <ul className="space-y-2 text-sm">
              <li><a href={SITE.whatsapp} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-accent"><MessageCircle className="h-4 w-4" />WhatsApp comercial {SITE.whatsappLabel}</a></li>
              <li><Link to="/contato" className="hover:text-accent">Contato e sugestões de pauta</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 font-display text-sm font-black uppercase tracking-wider text-accent">Redes sociais</h4>
            {(data?.socialLinks?.length ?? 0) > 0 ? <ul className="space-y-2 text-sm">{(data?.socialLinks ?? []).map((social) => <li key={social.platform}><a href={social.url} target="_blank" rel="noopener" className="flex items-center gap-2 hover:text-accent"><SocialIcon platform={social.platform as keyof typeof socialLabel} className="h-4 w-4" />{socialLabel[social.platform as keyof typeof socialLabel]}</a></li>)}</ul> : <p className="text-sm text-navy-foreground/60">Em breve</p>}
          </div>
        </div>
        <div className="border-t border-navy-foreground/10">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-navy-foreground/60">
            <span>© {new Date().getFullYear()} InvesteBTC. Todos os direitos reservados.</span>
            <div className="flex flex-wrap gap-4">
              {footerPages.map((page) => <Link key={page.slug} to="/pagina/$slug" params={{ slug: page.slug }} className="hover:text-accent">{page.title}</Link>)}
              <button type="button" onClick={openCookiePreferences} className="hover:text-accent">Gerenciar cookies</button>
              <Link to="/admin" className="inline-flex items-center gap-1 opacity-60 transition-opacity hover:opacity-100"><LockKeyhole className="h-3 w-3" />Área administrativa</Link>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
