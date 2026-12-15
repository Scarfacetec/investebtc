import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDown, ArrowUp, X } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fromLocalInput, TAGS, toLocalInput } from "@/lib/format";
import { getAdminHighlights, searchAdminHighlightPosts, updateAdminHighlight } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/destaques")({ component: Highlights });

function Highlights() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const { data: list } = useQuery({
    queryKey: ["admin-highlights"],
    queryFn: () => getAdminHighlights(),
  });
  const { data: results } = useQuery({
    queryKey: ["admin-hl-search", q], enabled: q.length >= 2,
    queryFn: () => searchAdminHighlightPosts({ data: { q } }),
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-highlights"] }); qc.invalidateQueries({ queryKey: ["admin-hl-search"] }); };
  const upd = async (id: string, patch: any) => {
    try { await updateAdminHighlight({ data: { id, tag: patch.tag, position: patch.featured_position, until: patch.featured_until } }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível atualizar."); }
  };
  const move = async (i: number, d: -1 | 1) => {
    if (!list) return;
    const a = list[i], b = list[i + d];
    if (!a) return;
    if (!b) return;
    await Promise.all([upd(a.id, { featured_position: b.featured_position }), upd(b.id, { featured_position: a.featured_position })]);
    refresh();
  };
  const add = async (id: string) => {
    const max = Math.max(0, ...(list ?? []).map((x) => x.featured_position ?? 0));
    await upd(id, { featured_position: max + 1 }); setQ(""); refresh();
  };
  return (
    <div>
      <PageHeader title="Destaques da Home"><Button asChild variant="outline"><a href="/" target="_blank">Ver prévia da home</a></Button></PageHeader>
      <p className="mb-4 text-sm text-muted-foreground">O 1º item é a manchete principal; os 3 seguintes são as secundárias. Destaques com data de término saem automaticamente da home.</p>
      <div className="space-y-2">
        {list?.length === 0 && <p className="rounded-sm bg-background p-6 text-sm text-muted-foreground">Nenhum destaque. Sem destaques, a home mostra as notícias mais recentes.</p>}
        {list?.map((p, i) => (
          <div key={p.id} className="flex flex-wrap items-center gap-3 rounded-sm bg-background p-3 shadow-sm">
            <span className="headline w-8 text-2xl text-accent">{i + 1}</span>
            {p.cover_url && <img src={p.cover_url} alt="" className="h-12 w-16 object-cover" />}
            <div className="min-w-0 flex-1 font-medium">{p.title}{i === 0 && <span className="ml-2 text-xs text-accent">MANCHETE</span>}</div>
            <select className="h-8 rounded-sm border px-1 text-xs" value={p.tag ?? ""} onChange={async (e) => { await upd(p.id, { tag: e.target.value || null }); refresh(); }}>
              <option value="">Sem etiqueta</option>{TAGS.map((t) => <option key={t}>{t}</option>)}
            </select>
            <label className="flex items-center gap-1 text-xs">até
              <input type="datetime-local" className="h-8 rounded-sm border px-1" defaultValue={toLocalInput(p.featured_until)} onBlur={async (e) => { await upd(p.id, { featured_until: fromLocalInput(e.target.value) }); refresh(); }} />
            </label>
            <Button size="icon" variant="ghost" onClick={() => move(i, -1)} aria-label="Subir"><ArrowUp /></Button>
            <Button size="icon" variant="ghost" onClick={() => move(i, 1)} aria-label="Descer"><ArrowDown /></Button>
            <Button size="icon" variant="ghost" onClick={async () => { await upd(p.id, { featured_position: null, featured_until: null }); refresh(); }} aria-label="Remover dos destaques"><X /></Button>
          </div>
        ))}
      </div>
      <div className="mt-8 rounded-sm bg-background p-4 shadow-sm">
        <h2 className="mb-2 font-display font-bold text-navy">Adicionar notícia aos destaques</h2>
        <Input placeholder="Buscar notícia publicada pelo título" value={q} onChange={(e) => setQ(e.target.value)} />
        <ul className="mt-2 divide-y">
          {results?.map((r) => <li key={r.id} className="flex items-center justify-between py-2 text-sm">{r.title}<Button size="sm" variant="accent" onClick={() => add(r.id)}>Adicionar</Button></li>)}
        </ul>
      </div>
    </div>
  );
}
