import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/admin/PageHeader";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/format";
import { deleteAdminMessage, getAdminMessages, toggleAdminMessage } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/mensagens")({ component: Messages });

const KIND: Record<string, string> = { denuncia: "Denúncia", sugestao: "Sugestão", contato: "Contato", publicidade: "Publicidade" };

function Messages() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ["admin-msgs"], queryFn: () => getAdminMessages() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["admin-msgs"] });
  return (
    <div>
      <PageHeader title="Mensagens, denúncias e sugestões" />
      {data?.length === 0 && <p className="rounded-sm bg-background p-6 text-sm text-muted-foreground">Nenhuma mensagem recebida.</p>}
      <div className="space-y-3">
        {data?.map((m) => (
          <div key={m.id} className={`rounded-sm bg-background p-4 shadow-sm ${m.read ? "opacity-70" : ""}`}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={m.read ? "secondary" : "default"}>{KIND[m.kind] ?? m.kind}</Badge>
              <strong>{m.name}</strong>
              <span className="text-xs text-muted-foreground">{[m.email, m.phone].filter(Boolean).join(" · ")} · {formatDateTime(m.created_at)}</span>
              <div className="ml-auto flex gap-1">
                <Button size="sm" variant="ghost" onClick={async () => { await toggleAdminMessage({ data: { id: m.id, read: !m.read } }); refresh(); }}>{m.read ? "Marcar não lida" : "Marcar como lida"}</Button>
                <Button size="icon" variant="ghost" aria-label="Excluir" onClick={async () => { if (confirm("Excluir mensagem?")) { await deleteAdminMessage({ data: { id: m.id } }); refresh(); } }}><Trash2 /></Button>
              </div>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm">{m.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
