import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/admin/PageHeader";
import { getAdminSocialLinks, saveAdminSocialLink, type SocialLink } from "@/lib/admin.functions";
import { SocialIcon, socialLabel } from "@/components/site/SocialIcon";

export const Route = createFileRoute("/_authenticated/admin/redes-sociais")({ component: SocialAdmin });

function SocialAdmin() {
  const qc = useQueryClient();
  const [portal, setPortal] = useState<"investebtc" | "abc24horas">("investebtc");
  const { data = [] } = useQuery({ queryKey: ["admin-social-links", portal], queryFn: () => getAdminSocialLinks({data:{portal}}) });
  return <div><PageHeader title="Redes sociais" /><label className="mb-6 flex items-center gap-3 text-sm font-bold">Portal<select className="rounded border bg-background p-2" value={portal} onChange={e=>setPortal(e.target.value as typeof portal)}><option value="investebtc">InvesteBTC</option><option value="abc24horas">ABC 24 Horas</option></select></label><p className="mb-6 text-sm text-muted-foreground">Preencha o link e habilite a rede para exibi-la no portal selecionado.</p><div className="space-y-3">{data.map((link) => <SocialRow key={`${portal}-${link.platform}`} portal={portal} link={link} onSaved={() => { qc.invalidateQueries({ queryKey: ["admin-social-links"] }); qc.invalidateQueries({ queryKey: ["nav"] }); }} />)}</div></div>;
}

function SocialRow({ link, onSaved, portal }: { link: SocialLink; onSaved: () => void; portal: "investebtc" | "abc24horas" }) {
  const [url, setUrl] = useState(link.url); const [enabled, setEnabled] = useState(Boolean(link.enabled));
  useEffect(() => { setUrl(link.url); setEnabled(Boolean(link.enabled)); }, [link.url, link.enabled]);
  const save = async () => {
    if (enabled && !/^https?:\/\//i.test(url)) return toast.error("Use o link completo, começando com https://");
    try { await saveAdminSocialLink({ data: { platform: link.platform, url, enabled, sort_order: link.sort_order, portal } }); toast.success("Rede social atualizada"); onSaved(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); }
  };
  return <div className="grid items-center gap-3 rounded-sm bg-background p-4 shadow-sm md:grid-cols-[32px_120px_1fr_auto_auto]"><SocialIcon platform={link.platform} className="h-6 w-6 text-navy" /><strong className="text-sm">{socialLabel[link.platform]}</strong><Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={`https://${link.platform}.com/...`} /><label className="flex items-center gap-2 whitespace-nowrap text-sm"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Exibir</label><Button onClick={save} variant="accent">Salvar</Button></div>;
}
