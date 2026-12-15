import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, ExternalLink, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { getAdminSeoHealth, runAdminSeoAudit } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/seo")({ component: SeoHealthPage });

function SeoHealthPage() {
  const queryClient = useQueryClient();
  const health = useQuery({ queryKey: ["admin-seo-health"], queryFn: () => getAdminSeoHealth() });
  const audit = useMutation({
    mutationFn: () => runAdminSeoAudit(),
    onSuccess: ({ checked }) => {
      toast.success(`Auditoria concluída: ${checked} endereços verificados.`);
      queryClient.invalidateQueries({ queryKey: ["admin-seo-health"] });
    },
    onError: () => toast.error("Não foi possível concluir a auditoria agora."),
  });
  const data = health.data;
  const incomplete = data?.metadata.filter((post) => !post.cover_url || !post.seo_title || !post.seo_description) ?? [];

  return <div>
    <PageHeader title="Saúde SEO">
      <Button variant="accent" onClick={() => audit.mutate()} disabled={audit.isPending}>
        <RefreshCw className={audit.isPending ? "animate-spin" : ""} />
        {audit.isPending ? "Verificando..." : "Executar auditoria"}
      </Button>
    </PageHeader>
    <p className="mb-6 max-w-3xl text-sm text-muted-foreground">A publicação já avisa o IndexNow automaticamente. Esta tela confere os arquivos de indexação, os metadados das notícias recentes e os links auditados. A auditoria automática roda aos domingos e verifica uma amostra recente para manter o consumo baixo.</p>

    <section className="grid gap-3 md:grid-cols-3">
      <StatusCard title="Sitemap geral" detail={`${data?.sitemap.published ?? "–"} notícias públicas`} href={data?.sitemap.general} ok />
      <StatusCard title="Sitemap News" detail={`${data?.sitemap.newsEligible ?? "–"} notícias nas últimas 48h`} href={data?.sitemap.news} ok={Boolean(data && data.sitemap.newsEligible > 0)} />
      <StatusCard title="Robots.txt" detail="Painel e autenticação bloqueados" href={data?.robots} ok />
    </section>

    <section className="mt-6 rounded-sm bg-background p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display font-bold text-navy">Prévia, SEO e dados estruturados</h2><span className="text-xs text-muted-foreground">As matérias usam título, descrição, imagem, canonical e NewsArticle.</span></div>
      {incomplete.length === 0 ? <Good text="As 20 notícias públicas mais recentes possuem capa, título SEO e descrição SEO." /> : <div className="mt-3 space-y-2">{incomplete.map((post) => <div key={post.id} className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-accent bg-surface px-3 py-2 text-sm"><span><strong>{post.title}</strong><span className="ml-2 text-muted-foreground">{[!post.cover_url && "sem capa", !post.seo_title && "sem título SEO", !post.seo_description && "sem descrição SEO"].filter(Boolean).join(" · ")}</span></span><Link className="text-accent hover:underline" to="/admin/noticias/$id" params={{ id: post.id }}>Corrigir</Link></div>)}</div>}
    </section>

    <section className="mt-6 rounded-sm bg-background p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display font-bold text-navy">Links com problema</h2><span className="text-xs text-muted-foreground">Última auditoria: {data?.lastAudit ? formatDateTime(data.lastAudit) : "ainda não executada"}</span></div>
      {data?.links.length === 0 ? <Good text={data?.lastAudit ? "Nenhum link com erro foi encontrado na amostra auditada." : "Execute a auditoria para verificar os links das notícias recentes."} /> : <div className="mt-3 divide-y">{data?.links.map((link) => <div key={`${link.post_id}-${link.url}`} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"><div><div className="font-medium">{link.title}</div><a className="break-all text-muted-foreground hover:text-accent" href={link.url} target="_blank" rel="noreferrer">{link.url}</a></div><div className="flex items-center gap-2 text-destructive"><AlertTriangle className="h-4 w-4" />{link.error_message ?? `HTTP ${link.http_status}`}</div></div>)}</div>}
    </section>
  </div>;
}

function StatusCard({ title, detail, href, ok }: { title: string; detail: string; href?: string; ok: boolean }) {
  return <div className="rounded-sm bg-background p-4 shadow-sm"><div className="flex items-center gap-2 font-display font-bold text-navy">{ok ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <AlertTriangle className="h-5 w-5 text-accent" />}{title}</div><div className="mt-2 text-sm text-muted-foreground">{detail}</div>{href && <a href={href} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">Abrir <ExternalLink className="h-3.5 w-3.5" /></a>}</div>;
}

function Good({ text }: { text: string }) {
  return <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="h-4 w-4 text-primary" />{text}</p>;
}
