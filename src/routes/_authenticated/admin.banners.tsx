import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Pause, Pencil, Play, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { ImageField } from "@/components/admin/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { BANNER_POSITIONS, formatDateTime, fromLocalInput, toLocalInput } from "@/lib/format";
import { deleteAdminBanner, getAdminBanners, saveAdminBanner, toggleAdminBanner } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/banners")({
  head: () => ({ meta: [
    { title: "Banners e Publicidade — Administração InvesteBTC" },
    { name: "description", content: "Gerenciamento de campanhas publicitárias da InvesteBTC." },
    { property: "og:title", content: "Banners e Publicidade — InvesteBTC" },
    { property: "og:description", content: "Administração de anúncios e campanhas da InvesteBTC." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: Banners,
});

type B = {
  id?: string; name: string; advertiser: string; image_url: string | null; mobile_image_url: string | null; link_url: string;
  alt_text: string; position: string; starts_at: string; ends_at: string; status: "active" | "paused"; sort_order: number;
  notes: string; is_sponsored: boolean; new_tab: boolean;
};
const blank: B = { name: "", advertiser: "", image_url: null, mobile_image_url: null, link_url: "", alt_text: "", position: "topo", starts_at: "", ends_at: "", status: "active", sort_order: 0, notes: "", is_sponsored: true, new_tab: true };

function bannerState(b: { status: string; starts_at: string | null; ends_at: string | null }) {
  const now = new Date();
  if (b.status === "paused") return { l: "Pausado", v: "secondary" as const };
  if (b.ends_at && new Date(b.ends_at) <= now) return { l: "Encerrado", v: "destructive" as const };
  if (b.starts_at && new Date(b.starts_at) > now) return { l: "Programado", v: "outline" as const };
  return { l: "Ativo", v: "default" as const };
}

function Banners() {
  const qc = useQueryClient();
  const [edit, setEdit] = useState<B | null>(null);
  const { data } = useQuery({ queryKey: ["admin-banners"], queryFn: () => getAdminBanners() });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-banners"] }); qc.invalidateQueries({ queryKey: ["live-banners"] }); };

  const save = async () => {
    if (!edit) return;
    if (!edit.name.trim() || !edit.image_url) return toast.error("Informe o nome e envie a imagem desktop.");
    if (edit.link_url && !/^https?:\/\//.test(edit.link_url)) return toast.error("O link deve começar com https://");
    if (edit.starts_at && edit.ends_at && new Date(edit.ends_at) <= new Date(edit.starts_at)) return toast.error("O fim da veiculação deve ser posterior ao início.");
    try { await saveAdminBanner({ data: { id: edit.id, name: edit.name, advertiser: edit.advertiser || null, imageUrl: edit.image_url, mobileImageUrl: edit.mobile_image_url, linkUrl: edit.link_url || null, altText: edit.alt_text, position: edit.position, startsAt: fromLocalInput(edit.starts_at), endsAt: fromLocalInput(edit.ends_at), status: edit.status, sortOrder: edit.sort_order, notes: edit.notes || null, sponsored: edit.is_sponsored, newTab: edit.new_tab } }); toast.success("Banner salvo"); setEdit(null); refresh(); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); }
  };
  const del = async (id: string) => { if (!confirm("Excluir este banner?")) return; try { await deleteAdminBanner({ data: { id } }); refresh(); } catch { toast.error("Não foi possível excluir."); } };
  const toggle = async (id: string, status: string) => { try { await toggleAdminBanner({ data: { id, status: status as "active" | "paused" } }); refresh(); } catch { toast.error("Não foi possível alterar o banner."); } };

  return (
    <div>
      <PageHeader title="Banners e Publicidade"><Button variant="accent" onClick={() => setEdit({ ...blank })}>Novo banner</Button></PageHeader>
      <div className="mb-4 rounded-sm bg-background p-4 text-xs text-muted-foreground shadow-sm">
        <strong className="text-navy">Topo: 910 × 112 px por banner · até 3 faixas.</strong> Os banners do topo aparecem empilhados por ordem, um abaixo do outro, centralizados na página. Nas demais posições, vence a menor ordem e os empates alternam. Só aparecem campanhas ativas, dentro do período e com imagem válida. Impressões contam uma vez por banner por sessão; cliques contam a cada clique.
      </div>
      {BANNER_POSITIONS.map((pos) => {
        const items = (data ?? []).filter((b) => b.position === pos.value);
        return (
          <div key={pos.value} className="mb-6">
            <h2 className="mb-2 font-display font-bold text-navy">{pos.label}</h2>
            {items.length === 0 ? <p className="text-sm text-muted-foreground">Nenhum banner — o espaço fica oculto no portal.</p> : (
              <div className="space-y-2">
                {items.map((b) => {
                  const s = bannerState(b);
                  return (
                    <div key={b.id} className="flex flex-wrap items-center gap-3 rounded-sm bg-background p-3 shadow-sm">
                      <img src={b.image_url} alt={b.alt_text} className="h-12 w-32 object-contain bg-muted" />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium">{b.name} <span className="text-xs text-muted-foreground">{b.advertiser}</span></div>
                        <div className="text-xs text-muted-foreground">Ordem {b.sort_order} · {b.starts_at ? formatDateTime(b.starts_at) : "sem início"} → {b.ends_at ? formatDateTime(b.ends_at) : "sem fim"} · {b.impressions} impressões · {b.clicks} cliques</div>
                      </div>
                      <Badge variant={s.v}>{s.l}</Badge>
                      <Button size="icon" variant="ghost" onClick={() => toggle(b.id, b.status)} aria-label={b.status === "active" ? "Pausar" : "Ativar"}>{b.status === "active" ? <Pause /> : <Play />}</Button>
                      <Button size="icon" variant="ghost" aria-label="Editar" onClick={() => setEdit({ ...b, advertiser: b.advertiser ?? "", link_url: b.link_url ?? "", notes: b.notes ?? "", starts_at: toLocalInput(b.starts_at), ends_at: toLocalInput(b.ends_at), is_sponsored: Boolean(b.is_sponsored), new_tab: Boolean(b.new_tab) })}><Pencil /></Button>
                      <Button size="icon" variant="ghost" aria-label="Excluir" onClick={() => del(b.id)}><Trash2 /></Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogTitle>{edit?.id ? "Editar banner" : "Novo banner"}</DialogTitle>
          {edit && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label>Nome da campanha</Label><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
              <div><Label>Anunciante</Label><Input value={edit.advertiser} onChange={(e) => setEdit({ ...edit, advertiser: e.target.value })} /></div>
              <div><Label>{edit.position === "topo" ? "Imagem desktop (910 × 112 px)" : "Imagem desktop"}</Label><ImageField value={edit.image_url} onChange={(v) => setEdit({ ...edit, image_url: v })} folder="banners" /></div>
              <div><Label>Imagem mobile (opcional)</Label><ImageField value={edit.mobile_image_url} onChange={(v) => setEdit({ ...edit, mobile_image_url: v })} folder="banners" /></div>
              <div className="sm:col-span-2"><Label>Link de destino</Label><Input placeholder="https://" value={edit.link_url} onChange={(e) => setEdit({ ...edit, link_url: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Texto alternativo</Label><Input value={edit.alt_text} onChange={(e) => setEdit({ ...edit, alt_text: e.target.value })} /></div>
              <div><Label>Posição</Label><select className="h-9 w-full rounded-sm border px-2 text-sm" value={edit.position} onChange={(e) => setEdit({ ...edit, position: e.target.value })}>{BANNER_POSITIONS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select></div>
              <div><Label>Ordem (menor aparece primeiro)</Label><Input type="number" value={edit.sort_order} onChange={(e) => setEdit({ ...edit, sort_order: Number(e.target.value) })} /></div>
              <div><Label>Início da veiculação</Label><Input type="datetime-local" value={edit.starts_at} onChange={(e) => setEdit({ ...edit, starts_at: e.target.value })} /></div>
              <div><Label>Fim da veiculação</Label><Input type="datetime-local" value={edit.ends_at} onChange={(e) => setEdit({ ...edit, ends_at: e.target.value })} /></div>
              <div><Label>Status</Label><select className="h-9 w-full rounded-sm border px-2 text-sm" value={edit.status} onChange={(e) => setEdit({ ...edit, status: e.target.value as B["status"] })}><option value="active">Ativo</option><option value="paused">Pausado</option></select></div>
              <div className="space-y-2 pt-5 text-sm">
                <label className="flex items-center gap-2"><input type="checkbox" checked={edit.is_sponsored} onChange={(e) => setEdit({ ...edit, is_sponsored: e.target.checked })} />Exibir selo “Publicidade”</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={edit.new_tab} onChange={(e) => setEdit({ ...edit, new_tab: e.target.checked })} />Abrir link em nova aba</label>
              </div>
              <div className="sm:col-span-2"><Label>Observações internas</Label><Textarea rows={2} value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} /></div>
              <div className="flex justify-end gap-2 sm:col-span-2"><Button variant="ghost" onClick={() => setEdit(null)}>Cancelar</Button><Button variant="accent" onClick={save}>Salvar banner</Button></div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
