import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getAdminDashboard } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/")({ component: Dashboard });

function Dashboard() {
  const [days, setDays] = useState(7);
  const { data } = useQuery({
    queryKey: ["dash", days],
    queryFn: () => getAdminDashboard({ data: { days } }),
  });
  const imp = (data?.ads ?? []).reduce((s, a) => s + a.impressions, 0);
  const clk = (data?.ads ?? []).reduce((s, a) => s + a.clicks, 0);
  const ctr = (i: number, c: number) => (i ? `${((c / i) * 100).toFixed(2)}%` : "–");
  const stats = [
    ["Publicadas", data?.pub], ["Rascunhos", data?.drafts], ["Agendadas", data?.sched],
    ["Categorias", data?.cats], ["Banners ativos", data?.banners], [`Visualizações (${days}d)`, data?.views],
    ["Impressões de banners", data ? imp : undefined], ["Cliques em banners", data ? clk : undefined], ["CTR médio", data ? ctr(imp, clk) : undefined],
    ["Inscritos newsletter", data?.subs], ["Mensagens não lidas", data?.msgs],
  ] as const;
  return (
    <div>
      <PageHeader title="Dashboard">
        <Button asChild variant="accent"><Link to="/admin/noticias/$id" params={{ id: "nova" }}>Nova notícia</Link></Button>
        <Button asChild variant="navy"><Link to="/admin/banners">Cadastrar banner</Link></Button>
      </PageHeader>
      <div className="mb-4 flex gap-1">
        {[1, 7, 30].map((d) => <button key={d} onClick={() => setDays(d)} className={cn("px-3 py-1 text-xs font-bold", days === d ? "bg-navy text-navy-foreground" : "bg-background")}>{d === 1 ? "24h" : `${d} dias`}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {stats.map(([l, v]) => (
          <div key={l} className="rounded-sm bg-background p-4 shadow-sm">
            <div className="text-xs text-muted-foreground">{l}</div>
            <div className="headline mt-1 text-3xl text-navy">{v ?? "–"}</div>
          </div>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-sm bg-background p-5 shadow-sm">
          <h2 className="font-display font-bold text-navy">Mais acessadas no período</h2>
          {data?.top.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Sem visualizações registradas no período.</p>}
          <ol className="mt-2 divide-y text-sm">
            {data?.top.map((t) => <li key={t.id} className="flex justify-between gap-3 py-2"><span>{t.title}</span><strong>{t.views}</strong></li>)}
          </ol>
        </div>
        <div className="rounded-sm bg-background p-5 shadow-sm">
          <h2 className="font-display font-bold text-navy">Publicações recentes</h2>
          <ul className="mt-2 divide-y text-sm">
            {data?.recent.map((r) => (
              <li key={r.id} className="flex justify-between gap-3 py-2">
                <Link to="/admin/noticias/$id" params={{ id: r.id }} className="hover:text-accent">{r.title}</Link>
                <span className="whitespace-nowrap text-xs text-muted-foreground">{formatDateTime(r.updated_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mt-6 overflow-x-auto rounded-sm bg-background p-5 shadow-sm">
        <h2 className="font-display font-bold text-navy">Desempenho dos banners</h2>
        {data?.ads.length === 0 && <p className="mt-3 text-sm text-muted-foreground">Nenhum banner cadastrado.</p>}
        <table className="mt-2 w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground"><tr><th className="py-2">Banner</th><th>Posição</th><th>Status</th><th className="text-right">Impressões</th><th className="text-right">Cliques</th><th className="text-right">CTR</th></tr></thead>
          <tbody className="divide-y">
            {data?.ads.map((a) => <tr key={a.id}><td className="py-2">{a.name}</td><td>{a.position}</td><td>{a.status === "active" ? "Ativo" : "Pausado"}</td><td className="text-right">{a.impressions}</td><td className="text-right">{a.clicks}</td><td className="text-right">{ctr(a.impressions, a.clicks)}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
