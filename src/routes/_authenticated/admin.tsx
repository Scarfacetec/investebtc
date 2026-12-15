import { createFileRoute, Link, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Handshake, Home, Image, LayoutDashboard, LogOut, Mail, MapPin, MessageSquare, Newspaper, ExternalLink, SearchCheck, Share2, Users } from "lucide-react";
import { signOut as endSession } from "@/lib/auth.functions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/admin")({
  beforeLoad: ({context, location}) => {
    if (context.user.role !== "admin" && !location.pathname.startsWith("/admin/noticias")) throw redirect({to:"/admin/noticias"});
  },
  head: () => ({ meta: [{ title: "Painel — InvesteBTC" }, { name: "robots", content: "noindex" }] }),
  component: AdminLayout,
});

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/noticias", label: "Notícias", icon: Newspaper },
  { to: "/admin/destaques", label: "Destaques da Home", icon: Home },
  { to: "/admin/banners", label: "Banners e Publicidade", icon: Image },
  { to: "/admin/parceiros", label: "Parceiros", icon: Handshake },
  { to: "/admin/categorias", label: "Categorias e mercados", icon: MapPin },
  { to: "/admin/paginas", label: "Páginas institucionais", icon: FileText },
  { to: "/admin/redes-sociais", label: "Redes sociais", icon: Share2 },
  { to: "/admin/conexoes-sociais", label: "Publicação nas redes", icon: Share2 },
  { to: "/admin/seo", label: "Saúde SEO", icon: SearchCheck },
  { to: "/admin/usuarios", label: "Usuários e autores", icon: Users },
  { to: "/admin/inscritos", label: "Newsletter", icon: Mail },
  { to: "/admin/mensagens", label: "Mensagens", icon: MessageSquare },
] as const;

function AdminLayout() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const path = useRouterState({ select: (s) => s.location.pathname });
  // The parent route has already authenticated this request. Reuse that
  // identity instead of a second cached query that may still contain null.
  const { user } = Route.useRouteContext();

  const signOut = async () => {
    await qc.cancelQueries(); qc.clear();
    await endSession();
    navigate({ to: "/auth", replace: true });
  };

  if (!user) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <h1 className="headline text-2xl text-navy">Acesso não autorizado</h1>
      <p className="text-muted-foreground">Sua conta não tem permissão para acessar o painel.</p>
      <Button onClick={signOut} variant="navy">Sair</Button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="brand-gradient hidden w-64 shrink-0 flex-col text-sidebar-foreground md:flex">
        <Link to="/" className="p-5"><img src="/investbtc-logo.png" alt="InvesteBTC" className="h-12 w-auto" /></Link>
        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.filter((n) => user.role === "admin" || n.to === "/admin/noticias").map((n) => {
            const active = "exact" in n ? path === n.to : path.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} className={cn("flex items-center gap-3 rounded-sm px-3 py-2 text-sm", active ? "bg-sidebar-accent font-semibold text-sidebar-primary" : "hover:bg-sidebar-accent")}>
                <n.icon className="h-4 w-4" />{n.label}
              </Link>
            );
          })}
        </nav>
        <div className="space-y-1 p-2">
          <a href="/" target="_blank" className="flex items-center gap-3 rounded-sm px-3 py-2 text-sm hover:bg-sidebar-accent"><ExternalLink className="h-4 w-4" />Ver portal</a>
          <button onClick={signOut} className="flex w-full items-center gap-3 rounded-sm px-3 py-2 text-sm hover:bg-sidebar-accent"><LogOut className="h-4 w-4" />Sair</button>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="brand-gradient flex gap-1 overflow-x-auto p-2 md:hidden">
          {NAV.filter((n) => user.role === "admin" || n.to === "/admin/noticias").map((n) => <Link key={n.to} to={n.to} className="whitespace-nowrap rounded-sm px-3 py-1.5 text-xs text-sidebar-foreground">{n.label}</Link>)}
          <button onClick={signOut} className="px-3 text-xs text-sidebar-foreground">Sair</button>
        </div>
        <main className="mx-auto max-w-6xl p-4 md:p-8"><Outlet /></main>
      </div>
    </div>
  );
}


