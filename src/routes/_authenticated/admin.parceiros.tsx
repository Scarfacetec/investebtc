import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageField } from "@/components/admin/ImageField";
import { PageHeader } from "@/components/admin/PageHeader";
import { Label } from "@/components/ui/label";
import { createAdminPartner, deleteAdminPartner, getAdminPartners, saveAdminPartner, type Partner } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/parceiros")({ component: PartnersAdmin });

function PartnersAdmin() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({ queryKey: ["admin-partners"], queryFn: () => getAdminPartners() });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-partners"] }); qc.invalidateQueries({ queryKey: ["nav"] }); };
  const add = async () => { try { await createAdminPartner(); refresh(); } catch { toast.error("Não foi possível criar o parceiro."); } };
  return <div><PageHeader title="Parceiros"><Button onClick={add} variant="accent">Novo parceiro</Button></PageHeader><p className="mb-6 text-sm text-muted-foreground">Cadastre parceiros que serão exibidos no rodapé. Preencha o nome, envie o logotipo e informe o endereço do site.</p><div className="space-y-5">{data.map((partner) => <PartnerForm key={partner.id} partner={partner} onChanged={refresh} />)}{data.length === 0 && <div className="rounded-sm border border-dashed p-8 text-center text-sm text-muted-foreground">Nenhum parceiro cadastrado. Clique em “Novo parceiro” para começar.</div>}</div></div>;
}

function PartnerForm({ partner, onChanged }: { partner: Partner; onChanged: () => void }) {
  const [name, setName] = useState(partner.name); const [logoUrl, setLogoUrl] = useState(partner.logo_url); const [linkUrl, setLinkUrl] = useState(partner.link_url); const [enabled, setEnabled] = useState(Boolean(partner.enabled)); const [sortOrder, setSortOrder] = useState(partner.sort_order);
  useEffect(() => { setName(partner.name); setLogoUrl(partner.logo_url); setLinkUrl(partner.link_url); setEnabled(Boolean(partner.enabled)); setSortOrder(partner.sort_order); }, [partner]);
  const save = async () => { try { await saveAdminPartner({ data: { id: partner.id, name, logoUrl, linkUrl, enabled, sortOrder } }); toast.success("Parceiro atualizado"); onChanged(); } catch (error) { toast.error(error instanceof Error ? error.message : "Revise os dados do parceiro."); } };
  const remove = async () => { if (!confirm(`Excluir ${partner.name}?`)) return; try { await deleteAdminPartner({ data: { id: partner.id } }); toast.success("Parceiro excluído"); onChanged(); } catch { toast.error("Não foi possível excluir."); } };
  return <section className="grid gap-4 rounded-sm bg-background p-5 shadow-sm md:grid-cols-[150px_1fr]"><ImageField value={logoUrl} onChange={setLogoUrl} folder="parceiros" label="Logotipo do parceiro" /><div className="grid gap-3"><div><Label>Nome do parceiro</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome do parceiro" /></div><div><Label>Link do site</Label><Input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://site-do-parceiro.com" /></div><div className="flex flex-wrap items-center gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Exibir no rodapé</label><label className="flex items-center gap-2 text-sm">Ordem <Input className="h-8 w-16" type="number" value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} /></label><Button onClick={save} variant="accent">Salvar parceiro</Button><Button onClick={remove} variant="ghost" className="text-destructive"><Trash2 className="h-4 w-4" />Excluir</Button></div></div></section>;
}
