import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ImageField } from "@/components/admin/ImageField";
import { createAdminUser, getAdminUsers, updateAdminUser, type AuthorUser } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/usuarios")({ component: UsersAdmin });
const emptyForm = () => ({ email: "", password: "", displayName: "", jobTitle: "", instagramUrl: "", avatarUrl: null as string | null });

export function UsersAdmin() {
  const qc = useQueryClient();
  const { data = [], isPending, isError } = useQuery({ queryKey: ["admin-users"], queryFn: () => getAdminUsers() });
  const [f, setF] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const reset = () => { setEditingId(null); setF(emptyForm()); };
  const edit = (user: AuthorUser) => {
    setEditingId(user.id);
    setF({ email: user.email, password: "", displayName: user.display_name || "", jobTitle: user.job_title || "", instagramUrl: user.instagram_url || "", avatarUrl: user.avatar_url });
    formRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      if (editingId) await updateAdminUser({ data: { ...f, id: editingId } });
      else await createAdminUser({ data: f });
      toast.success(editingId ? "Autor atualizado com sucesso." : "Editor criado com sucesso.");
      reset();
      await Promise.all(["admin-users", "signature-authors", "my-author-profile"].map(key => qc.invalidateQueries({ queryKey: [key] })));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar o autor.");
    } finally { setSaving(false); }
  };
  return <div>
    <PageHeader title="Usuários e autores" />
    <div className="grid gap-8 lg:grid-cols-[400px_minmax(0,1fr)]">
      <form ref={formRef} onSubmit={save} className="rounded-sm bg-background p-5 shadow-sm" aria-label={editingId ? "Editar autor" : "Novo editor"}>
        <h2 className="headline text-xl text-navy">{editingId ? "Editar autor" : "Novo editor"}</h2>
        {editingId && <p className="mt-2 text-sm text-muted-foreground">Atualize os dados do autor e sua assinatura. As permissões e os vínculos existentes serão preservados.</p>}
        <fieldset disabled={saving} className="mt-4 min-w-0 space-y-3">
          <div><Label htmlFor="author-name">Nome para a assinatura</Label><Input id="author-name" required minLength={2} maxLength={120} value={f.displayName} onChange={e=>setF({...f,displayName:e.target.value})}/></div>
          <div><Label htmlFor="author-job">Cargo / informações profissionais</Label><Input id="author-job" maxLength={120} value={f.jobTitle} onChange={e=>setF({...f,jobTitle:e.target.value})} placeholder="Ex.: Analista de criptoativos"/></div>
          <div><Label htmlFor="author-instagram">Instagram</Label><Input id="author-instagram" type="url" maxLength={500} value={f.instagramUrl} onChange={e=>setF({...f,instagramUrl:e.target.value})} placeholder="https://instagram.com/..."/></div>
          <div><Label>Foto do autor</Label><ImageField key={editingId || "new"} value={f.avatarUrl} onChange={avatarUrl=>setF(current=>({...current,avatarUrl}))} folder="authors" label="Enviar foto"/></div>
          <div><Label htmlFor="author-email">E-mail de acesso</Label><Input id="author-email" required type="email" maxLength={255} autoComplete="off" value={f.email} onChange={e=>setF({...f,email:e.target.value})}/></div>
          <div><Label htmlFor="author-password">{editingId ? "Nova senha (opcional)" : "Senha inicial"}</Label><Input id="author-password" required={!editingId} minLength={8} maxLength={200} type="password" autoComplete="new-password" value={f.password} onChange={e=>setF({...f,password:e.target.value})}/>{editingId && <p className="mt-1 text-xs text-muted-foreground">Deixe em branco para manter a senha atual.</p>}</div>
          <div className="flex flex-wrap gap-2"><Button type="submit" variant="accent" className="flex-1">{saving ? "Salvando..." : editingId ? "Salvar alterações" : "Criar editor"}</Button>{editingId && <Button type="button" variant="outline" onClick={reset}>Cancelar</Button>}</div>
        </fieldset>
      </form>
      <section className="min-w-0 rounded-sm bg-background p-5 shadow-sm">
        <h2 className="headline mb-4 text-xl text-navy">Autores cadastrados</h2>
        {isPending && <p role="status" className="text-sm text-muted-foreground">Carregando autores...</p>}
        {isError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar os autores. Atualize a página para tentar novamente.</p>}
        {!isPending && !isError && !data.length && <p className="text-sm text-muted-foreground">Nenhum autor cadastrado.</p>}
        <div className="space-y-3">{data.map(user=><div key={user.id} className={`flex flex-wrap items-center gap-3 border-b pb-3 last:border-0 ${editingId===user.id ? "border-accent" : ""}`}>
          <img src={user.avatar_url || "/investbtc-icon.jpeg"} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover"/>
          <div className="min-w-0 flex-1 break-words"><strong>{user.display_name || user.email}</strong><p className="text-sm text-muted-foreground">{user.job_title || "Editor"}</p><p className="break-all text-xs text-muted-foreground">{user.email}</p>{user.instagram_url && <a href={user.instagram_url} target="_blank" rel="noopener noreferrer" className="text-xs text-accent hover:underline">Instagram</a>}</div>
          <Button type="button" size="sm" variant="outline" disabled={saving} onClick={()=>edit(user)} aria-label={`Editar autor ${user.display_name || user.email}`}><Pencil className="h-3.5 w-3.5"/>Editar</Button>
        </div>)}</div>
      </section>
    </div>
  </div>;
}
