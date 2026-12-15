import {createFileRoute, Link} from "@tanstack/react-router";
import {useQuery, useQueryClient} from "@tanstack/react-query";
import {useEffect, useId, useState} from "react";
import {toast} from "sonner";
import {PageHeader} from "@/components/admin/PageHeader";
import {MetaTokenGuide} from "@/components/admin/MetaTokenGuide";
import {SocialIcon} from "@/components/site/SocialIcon";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Label} from "@/components/ui/label";
import {Badge} from "@/components/ui/badge";
import {getAdminSocialConnections, saveAdminSocialConnection, testAdminSocialConnection} from "@/lib/social-connections.functions";
import type {SocialConnectionStatus} from "@/lib/social-connections.server";

export const Route = createFileRoute("/_authenticated/admin/conexoes-sociais")({component: SocialConnectionsAdmin});
const queryKey = ["admin-social-connections"];

function SocialConnectionsAdmin() {
  const query = useQuery({queryKey, queryFn: () => getAdminSocialConnections(), refetchOnMount: "always"});
  return <div>
    <PageHeader title="Publicação nas redes" />
    <p className="mb-4 text-sm text-muted-foreground">Configure as contas que recebem as notícias do InvesteBTC. Os envios continuam dependendo das redes selecionadas em cada notícia.</p>
    <p className="mb-6 text-sm">Os links exibidos no site ficam em <Link to="/admin/redes-sociais" className="text-accent underline">Redes sociais</Link>.</p>
    {query.isPending && <p role="status">Carregando conexões…</p>}
    {query.error && <div role="alert" className="mb-4 text-destructive">Não foi possível carregar as conexões. <Button variant="outline" onClick={() => query.refetch()}>Tentar novamente</Button></div>}
    {query.data && <>
      {!query.data.canSave && <p role="alert" className="mb-4 text-destructive">A proteção dos tokens precisa ser configurada no servidor antes de salvar conexões.</p>}
      <div className="grid gap-5 lg:grid-cols-2">{query.data.connections.map(connection => <ConnectionForm key={connection.platform} connection={connection} canSave={query.data.canSave} />)}</div>
    </>}
    <div className="mt-6 rounded border bg-background p-4 text-sm text-muted-foreground">
      <p>O ID é numérico. O token é emitido pela Meta e precisa ter acesso à Página ou à conta profissional selecionada. Tokens expirados podem ser substituídos aqui.</p>
      <p className="mt-2">O teste consulta a conta sem criar postagens. Permissões de publicação e eventuais verificações de identidade continuam sendo exigidas pela Meta.</p>
      <p className="mt-2">Depois de corrigir uma conexão, abra a notícia e use “Enviar novamente” para os envios que aguardam configuração.</p>
      <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-accent underline">Abrir o painel da Meta</a>
    </div>
    <MetaTokenGuide />
  </div>;
}

export function ConnectionForm({connection, canSave}: {connection: SocialConnectionStatus; canSave: boolean}) {
  const qc = useQueryClient(), inputId = useId();
  const [accountId, setAccountId] = useState(connection.accountId), [token, setToken] = useState("");
  const [enabled, setEnabled] = useState(connection.enabled), [busy, setBusy] = useState<"test" | "save" | null>(null);
  const [checkedName, setCheckedName] = useState("");
  useEffect(() => {setAccountId(connection.accountId); setEnabled(connection.enabled); setToken(""); setCheckedName("");}, [connection.accountId, connection.enabled, connection.updatedAt]);
  const name = connection.platform === "facebook" ? "Facebook" : "Instagram";
  const configured = Boolean(connection.accountId && connection.tokenConfigured);
  const act = async (action: "test" | "save") => {
    setBusy(action); setCheckedName("");
    const data = {platform: connection.platform, accountId: accountId.trim(), token: token.trim(), enabled};
    try {
      if (action === "test") {
        const result = await testAdminSocialConnection({data});
        setCheckedName(result.displayName); toast.success("Acesso à conta confirmado.");
      } else {
        const result = await saveAdminSocialConnection({data});
        setToken(""); qc.setQueryData(queryKey, result);
        toast.success("Conexão salva.");
      }
    } catch (error) {toast.error(error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente.");}
    finally {setBusy(null);}
  };
  return <form className="min-w-0 space-y-4 rounded bg-background p-5 shadow-sm" onSubmit={event => {event.preventDefault(); void act("save");}}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-lg font-bold"><SocialIcon platform={connection.platform} className="h-6 w-6" />{name}</h2>
      <Badge variant={configured && connection.enabled ? "secondary" : "outline"}>{!connection.enabled ? "Pausada" : configured ? "Configurada" : "Falta configurar"}</Badge>
    </div>
    {connection.displayName && <p className="break-words text-sm font-medium">{connection.displayName}</p>}
    <div className="space-y-1"><Label htmlFor={`${inputId}-account`}>{connection.platform === "facebook" ? "ID da Página do Facebook" : "ID da conta profissional do Instagram"}</Label>
      <Input id={`${inputId}-account`} inputMode="numeric" autoComplete="off" value={accountId} onChange={event => {setAccountId(event.target.value); setCheckedName("");}} maxLength={40} />
    </div>
    <div className="space-y-1"><Label htmlFor={`${inputId}-token`}>Token de acesso</Label>
      <Input id={`${inputId}-token`} type="password" autoComplete="off" value={token} onChange={event => {setToken(event.target.value); setCheckedName("");}} maxLength={8192} placeholder={connection.tokenConfigured ? "Token já cadastrado" : "Cole o token fornecido pela Meta"} />
      <p className="text-xs text-muted-foreground">Deixe em branco para manter o token atual. Ao trocar o ID da conta, informe um novo token.</p>
      <p className="text-xs text-muted-foreground">Os tokens salvos são criptografados e não são exibidos novamente.</p>
    </div>
    <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} />Habilitar envio para esta rede</label>
    {checkedName && <p role="status" className="break-words text-sm text-green-700">Acesso confirmado: {checkedName}. Nenhuma postagem foi criada pelo teste.</p>}
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" disabled={busy !== null} onClick={() => act("test")}>{busy === "test" ? "Testando…" : "Testar acesso"}</Button>
      <Button type="submit" variant="accent" disabled={!canSave || busy !== null}>{busy === "save" ? "Salvando…" : "Salvar conexão"}</Button>
    </div>
  </form>;
}
