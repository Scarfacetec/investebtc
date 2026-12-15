import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { deleteAdminSubscriber, getAdminSubscribers, toggleAdminSubscriber } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/inscritos")({ component: Subs });

function Subs() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-subs"], queryFn: () => getAdminSubscribers() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-subs"] });
  const exportCsv = () => {
    const rows = (data ?? []).filter((s) => !s.unsubscribed).map((s) => `${s.email},${s.created_at}`);
    const blob = new Blob(["email,data\n" + rows.join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "inscritos-newsletter.csv"; a.click();
  };
  return (
    <div>
      <PageHeader title={`Newsletter (${data?.filter((s) => !s.unsubscribed).length ?? 0} ativos)`}><Button variant="navy" onClick={exportCsv}>Exportar CSV</Button></PageHeader>
      <div className="overflow-x-auto rounded-sm bg-background shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b text-left text-xs uppercase text-muted-foreground"><tr><th className="p-3">E-mail</th><th className="p-3">Inscrito em</th><th className="p-3">Situação</th><th /></tr></thead>
          <tbody>
            {data?.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-muted-foreground">Nenhum inscrito ainda.</td></tr>}
            {data?.map((s) => (
              <tr key={s.id} className="border-b last:border-0">
                <td className="p-3">{s.email}</td>
                <td className="p-3 text-muted-foreground">{formatDateTime(s.created_at)}</td>
                <td className="p-3"><button className="text-xs underline" onClick={async () => { await toggleAdminSubscriber({ data: { id: s.id, unsubscribed: !s.unsubscribed } }); refresh(); }}>{s.unsubscribed ? "Descadastrado (reativar)" : "Ativo (descadastrar)"}</button></td>
                <td className="p-3 text-right"><Button size="icon" variant="ghost" aria-label="Excluir" onClick={async () => { if (confirm("Excluir inscrito?")) { await deleteAdminSubscriber({ data: { id: s.id } }); refresh(); } }}><Trash2 /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
