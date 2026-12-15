import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PortalSelect, useAdminPortal } from "@/components/admin/PortalSelect";
import { slugify } from "@/lib/format";
import { createAdminTaxonomy, deleteAdminTaxonomy, getAdminTaxonomy, saveAdminTaxonomy } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/categorias")({ component: CatsPage });

function CatsPage() {
  const qc = useQueryClient();
  const {user}=Route.useRouteContext();
  const {portal,setPortal}=useAdminPortal(user);
  const { data } = useQuery({
    queryKey: ["admin-cats",portal],
    queryFn: () => getAdminTaxonomy({data:{portal}}),
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-cats"] }); qc.invalidateQueries({ queryKey: ["nav"] }); qc.invalidateQueries({ queryKey: ["admin-meta"] }); };
  const upd = async (table: "categories" | "cities", c: any, patch: any) => {
    try { await saveAdminTaxonomy({ data: { portal, table, id: c.id, name: patch.name ?? c.name, slug: patch.slug ?? c.slug, sortOrder: patch.sort_order ?? c.sort_order, active: patch.active ?? Boolean(c.active), showOnHome: patch.show_on_home ?? Boolean(c.show_on_home), homeCount: patch.home_count ?? c.home_count, region: patch.region ?? c.region } }); refresh(); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); }
  };
  const del = async (table: "categories" | "cities", id: string) => {
    if (!confirm("Excluir? As notícias ficarão sem esta classificação.")) return;
    try { await deleteAdminTaxonomy({ data: { portal, table, id } }); refresh(); } catch { toast.error("Não foi possível excluir."); }
  };
  return (
    <div className="space-y-10">
      <PortalSelect value={portal} onChange={setPortal} />
      <section>
        <PageHeader title="Categorias"><AddRow onAdd={async (name) => { try { await createAdminTaxonomy({ data: { portal, table: "categories", name, sortOrder: (data?.cats.length ?? 0) + 1 } }); refresh(); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível criar."); } }} /></PageHeader>
        <div className="overflow-x-auto rounded-sm bg-background shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs uppercase text-muted-foreground"><tr><th className="p-2">Ordem</th><th className="p-2">Nome</th><th className="p-2">Slug</th><th className="p-2">Na home</th><th className="p-2">Qtd. home</th><th className="p-2">Ativa</th><th /></tr></thead>
            <tbody>
              {data?.cats.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="p-2"><Input type="number" className="w-16" defaultValue={c.sort_order} onBlur={(e) => upd("categories", c, { sort_order: Number(e.target.value) })} /></td>
                  <td className="p-2"><Input defaultValue={c.name} onBlur={(e) => e.target.value !== c.name && upd("categories", c, { name: e.target.value })} /></td>
                  <td className="p-2"><Input defaultValue={c.slug} onBlur={(e) => e.target.value !== c.slug && upd("categories", c, { slug: slugify(e.target.value) })} /></td>
                  <td className="p-2"><input type="checkbox" checked={Boolean(c.show_on_home)} onChange={(e) => upd("categories", c, { show_on_home: e.target.checked })} /></td>
                  <td className="p-2"><Input type="number" min={1} max={12} className="w-16" defaultValue={c.home_count} onBlur={(e) => upd("categories", c, { home_count: Math.max(1, Math.min(12, Number(e.target.value))) })} /></td>
                  <td className="p-2"><input type="checkbox" checked={Boolean(c.active)} onChange={(e) => upd("categories", c, { active: e.target.checked })} /></td>
                  <td className="p-2"><Button size="icon" variant="ghost" onClick={() => del("categories", c.id)} aria-label="Excluir"><Trash2 /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <PageHeader title={portal === "abc24horas" ? "Cidades" : "Mercados e ativos"}><AddRow placeholder={portal === "abc24horas" ? "Ex.: Ribeirão Pires, Mauá" : "Ex.: Bitcoin, Ibovespa, Dólar"} onAdd={async (name) => { try { await createAdminTaxonomy({ data: { portal, table: "cities", name, sortOrder: (data?.cities.length ?? 0) + 1 } }); refresh(); } catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível criar."); } }} /></PageHeader>
        <div className="overflow-x-auto rounded-sm bg-background shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b text-left text-xs uppercase text-muted-foreground"><tr><th className="p-2">Ordem</th><th className="p-2">Nome</th><th className="p-2">Slug</th><th className="p-2">Descrição</th><th className="p-2">Ativo</th><th /></tr></thead>
            <tbody>
              {data?.cities.map((c) => (
                <tr key={c.id} className="border-b last:border-0">
                  <td className="p-2"><Input type="number" className="w-16" defaultValue={c.sort_order} onBlur={(e) => upd("cities", c, { sort_order: Number(e.target.value) })} /></td>
                  <td className="p-2"><Input defaultValue={c.name} onBlur={(e) => e.target.value !== c.name && upd("cities", c, { name: e.target.value })} /></td>
                  <td className="p-2"><Input defaultValue={c.slug} onBlur={(e) => e.target.value !== c.slug && upd("cities", c, { slug: slugify(e.target.value) })} /></td>
                  <td className="p-2"><Input defaultValue={c.region} onBlur={(e) => upd("cities", c, { region: e.target.value })} /></td>
                  <td className="p-2"><input type="checkbox" checked={Boolean(c.active)} onChange={(e) => upd("cities", c, { active: e.target.checked })} /></td>
                  <td className="p-2"><Button size="icon" variant="ghost" onClick={() => del("cities", c.id)} aria-label="Excluir"><Trash2 /></Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function AddRow({ onAdd, placeholder = "Novo nome" }: { onAdd: (name: string) => void; placeholder?: string }) {
  const [v, setV] = useState("");
  return (
    <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim()) { onAdd(v.trim()); setV(""); } }}>
      <Input placeholder={placeholder} value={v} onChange={(e) => setV(e.target.value)} className="bg-background" />
      <Button variant="accent" type="submit">Adicionar</Button>
    </form>
  );
}
