import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/PageHeader";
import { RichEditor } from "@/components/admin/RichEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { createAdminPage, deleteAdminPage, getAdminPages, saveAdminPage } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/paginas")({ component: PagesAdmin });

function PagesAdmin() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-pages"], queryFn: () => getAdminPages() });
  const [sel, setSel] = useState<string | null>(null);
  const page = data?.find((p) => p.id === sel) ?? data?.[0];
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [placement, setPlacement] = useState<"footer" | "fixed">("footer");
  const [sortOrder, setSortOrder] = useState(0);
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newPlacement, setNewPlacement] = useState<"footer" | "fixed">("fixed");
  useEffect(() => { if (page) { setTitle(page.title); setContent(page.content); setPlacement(page.placement); setSortOrder(page.sort_order); } }, [page?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    if (!page) return;
    try { await saveAdminPage({ data: { id: page.id, title, content, placement, sortOrder } }); } catch (error) { return toast.error(error instanceof Error ? error.message : "Não foi possível salvar."); }
    toast.success("Página atualizada"); qc.invalidateQueries({ queryKey: ["admin-pages"] });
  };
  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    try { const created = await createAdminPage({ data: { title: newTitle, slug: newSlug || newTitle, placement: newPlacement } }); setSel(created.id); setNewTitle(""); setNewSlug(""); toast.success("Página criada"); qc.invalidateQueries({ queryKey: ["admin-pages"] }); qc.invalidateQueries({ queryKey: ["nav"] }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Não foi possível criar a página."); }
  };
  return (
    <div>
      <PageHeader title="Páginas do site">{page && <><Button asChild variant="outline"><a href={`/pagina/${page.slug}`} target="_blank">Ver no portal</a></Button><Button variant="accent" onClick={save}>Salvar</Button></>}</PageHeader>
      <form onSubmit={create} className="mb-6 grid gap-2 rounded-sm bg-background p-4 shadow-sm sm:grid-cols-[1fr_1fr_180px_auto]">
        <Input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Título da nova página" required />
        <Input value={newSlug} onChange={(e) => setNewSlug(e.target.value)} placeholder="Endereço (opcional)" />
        <select value={newPlacement} onChange={(e) => setNewPlacement(e.target.value as "footer" | "fixed")} className="rounded-sm border bg-background px-3 text-sm"><option value="fixed">Página fixa (menu superior)</option><option value="footer">Institucional (rodapé)</option></select>
        <Button type="submit" variant="navy">Criar página</Button>
      </form>
      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <nav className="space-y-1">
          {data?.map((p) => <button key={p.id} onClick={() => setSel(p.id)} className={cn("block w-full rounded-sm px-3 py-2 text-left text-sm", page?.id === p.id ? "bg-navy text-navy-foreground" : "bg-background")}><span className="block font-semibold">{p.title}</span><span className="text-xs opacity-70">{p.placement === "fixed" ? "Menu superior" : "Rodapé"}</span></button>)}
        </nav>
        {page && <div className="space-y-3"><div className="flex gap-2"><Input value={title} onChange={(e) => setTitle(e.target.value)} className="bg-background font-bold" /><Button variant="destructive" onClick={async () => { if (confirm(`Excluir “${page.title}”?`)) { await deleteAdminPage({ data: { id: page.id } }); setSel(null); qc.invalidateQueries({ queryKey: ["admin-pages"] }); qc.invalidateQueries({ queryKey: ["nav"] }); } }}>Excluir</Button></div><div className="grid gap-2 sm:grid-cols-2"><select value={placement} onChange={(e) => setPlacement(e.target.value as "footer" | "fixed")} className="rounded-sm border bg-background px-3 py-2 text-sm"><option value="fixed">Página fixa (menu superior)</option><option value="footer">Institucional (rodapé)</option></select><Input type="number" min={0} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} placeholder="Ordem" /></div><RichEditor value={content} onChange={setContent} /></div>}
      </div>
    </div>
  );
}
