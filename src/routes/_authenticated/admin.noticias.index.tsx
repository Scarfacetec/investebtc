import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Copy, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { hasSocialPublicationError, SocialPublicationErrors } from "@/components/admin/SocialPublicationErrors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PortalSelect, useAdminPortal } from "@/components/admin/PortalSelect";
import { formatDateTime, statusLabel } from "@/lib/format";
import { deleteAdminPost, duplicateAdminPost, getAdminContentMeta, getAdminPosts, toggleAdminPost } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/noticias/")({ component: PostsList });

function PostsList() {
  const qc = useQueryClient();
  const {user}=Route.useRouteContext();
  const {portal,setPortal}=useAdminPortal(user);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [city, setCity] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [socialErrorsOnly, setSocialErrorsOnly] = useState(false);
  const { data: meta } = useQuery({ queryKey: ["admin-meta",portal], queryFn: () => getAdminContentMeta({data:{portal}}) });
  const { data: rawPosts = [], refetch, isFetching } = useQuery({ queryKey: ["admin-posts",portal], queryFn: () => getAdminPosts({data:{portal}}), refetchOnMount: "always" });
  const posts = rawPosts.filter((p) => (!socialErrorsOnly || hasSocialPublicationError(p)) && (!q || p.title.toLowerCase().includes(q.toLowerCase())) && (!cat || p.category_id === cat) && (!city || p.city_id === city) && (!status || statusLabel(p.status, p.published_at).l.toLowerCase().startsWith(status === "published" ? "public" : status === "scheduled" ? "agend" : "rascun")) && (!from || (p.published_at && p.published_at >= new Date(from).toISOString())));
  const remove = async (id: string) => {
    try { await deleteAdminPost({ data: { id } }); toast.success("Notícia excluída"); qc.invalidateQueries({ queryKey: ["admin-posts"] }); } catch { toast.error("Não foi possível excluir a notícia."); }
  };
  const toggle = async (id: string, st: string) => {
    try { await toggleAdminPost({ data: { id, status: st as "draft" | "published" | "scheduled" } }); toast.success(st === "draft" ? "Notícia publicada" : "Notícia despublicada"); qc.invalidateQueries({ queryKey: ["admin-posts"] }); } catch { toast.error("Não foi possível alterar a publicação."); }
  };
  const duplicate = async (id: string) => {
    try { await duplicateAdminPost({ data: { id } }); toast.success("Cópia criada como rascunho"); qc.invalidateQueries({ queryKey: ["admin-posts"] }); } catch { toast.error("Não foi possível duplicar."); }
  };
  const sel = "h-9 rounded-sm border border-input bg-background px-2 text-sm";
  return (
    <div>
      <PageHeader title="Notícias"><Button asChild variant="accent"><Link to="/admin/noticias/$id" params={{ id: "nova" }}>Nova notícia</Link></Button></PageHeader>
      {user.role === "admin" && <PortalSelect value={portal} onChange={p=>{setPortal(p);setCat("");setCity("")}} />}
      <div className="mb-4 flex flex-wrap gap-2">
        <Input placeholder="Pesquisar por título" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs bg-background" />
        <select className={sel} value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Todas as categorias</option>{meta?.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className={sel} value={city} onChange={(e) => setCity(e.target.value)}><option value="">{portal === "abc24horas" ? "Todas as cidades" : "Todos os mercados e ativos"}</option>{meta?.cities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select className={sel} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Todos os status</option><option value="published">Publicadas</option><option value="scheduled">Agendadas</option><option value="draft">Rascunhos</option></select>
        <input type="date" className={sel} value={from} onChange={(e) => setFrom(e.target.value)} title="Publicadas a partir de" />
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={socialErrorsOnly} onChange={e => setSocialErrorsOnly(e.target.checked)} />Somente com erros nas redes</label>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>{isFetching ? "Atualizando…" : "Atualizar lista"}</Button>
      </div>
      <div className="overflow-x-auto rounded-sm bg-background shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-xs uppercase text-muted-foreground"><tr><th className="p-3">Título</th><th className="p-3">Editoria</th><th className="p-3">Status</th><th className="p-3">Data</th><th className="p-3">Views</th><th /></tr></thead>
          <tbody>
            {posts.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-muted-foreground">Nenhuma notícia encontrada.</td></tr>}
            {posts.map((p) => {
              const s = statusLabel(p.status, p.published_at);
              return (
                <tr key={p.id} className="border-b last:border-0">
                  <td className="max-w-md p-3 font-medium"><Link to="/admin/noticias/$id" params={{ id: p.id }} className="hover:text-accent">{p.title}</Link><SocialPublicationErrors post={p} /></td>
                  <td className="p-3 text-muted-foreground">{p.category_name}{p.city_name && ` · ${p.city_name}`}</td>
                  <td className="p-3"><Badge variant={s.v}>{s.l}</Badge></td>
                  <td className="whitespace-nowrap p-3 text-xs text-muted-foreground">{formatDateTime(p.published_at ?? p.updated_at)}</td>
                  <td className="p-3">{p.view_count}</td>
                  <td className="whitespace-nowrap p-3 text-right">
                    <Button asChild size="icon" variant="ghost"><Link to="/admin/noticias/$id" params={{ id: p.id }} aria-label="Editar"><Pencil /></Link></Button>
                    <Button size="icon" variant="ghost" onClick={() => toggle(p.id, p.status)} aria-label={p.status === "draft" ? "Publicar" : "Despublicar"} title={p.status === "draft" ? "Publicar agora" : "Despublicar (voltar a rascunho)"}>{p.status === "draft" ? <Eye /> : <EyeOff />}</Button>
                    <Button size="icon" variant="ghost" onClick={() => duplicate(p.id)} aria-label="Duplicar"><Copy /></Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild><Button size="icon" variant="ghost" aria-label="Excluir"><Trash2 /></Button></AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader><AlertDialogTitle>Excluir “{p.title}”?</AlertDialogTitle></AlertDialogHeader>
                        <p className="text-sm text-muted-foreground">Esta ação não pode ser desfeita.</p>
                        <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => remove(p.id)}>Excluir</AlertDialogAction></AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
