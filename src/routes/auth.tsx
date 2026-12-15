import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { adminExists, createInitialAdmin, getCurrentUser, signIn } from "@/lib/auth.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({ meta: [{ title: "Acesso da redação — InvesteBTC" }, { name: "robots", content: "noindex" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [setup, setSetup] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [setupToken, setSetupToken] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminExists().then((exists) => setSetup(!exists)).catch(() => toast.error("Não foi possível verificar a configuração."));
    getCurrentUser().then((user) => { if (user) navigate({ to: user.role === "admin" ? "/admin" : "/admin/noticias" }); });
  }, [navigate]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) return toast.error("A senha deve ter pelo menos 8 caracteres.");
    setBusy(true);
    try {
      const user = setup ? await createInitialAdmin({ data: { email, password, setupToken } }) : await signIn({ data: { email, password } });
      navigate({ to: user.role === "admin" ? "/admin" : "/admin/noticias" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível entrar.");
    } finally { setBusy(false); }
  };

  return <div className="brand-gradient flex min-h-screen items-center justify-center px-4"><div className="w-full max-w-sm">
    <img src="/investbtc-logo.png" alt="InvesteBTC" className="mx-auto h-20 w-auto" />
    <div className="mt-6 rounded-sm bg-background p-6"><form onSubmit={submit} className="space-y-4">
      <h1 className="headline text-xl text-navy">{setup ? "Configuração inicial" : "Acesso da redação"}</h1>
      {setup && <p className="text-xs text-muted-foreground">Crie o primeiro administrador usando o código de configuração definido no Cloudflare.</p>}
      <div><Label>E-mail</Label><Input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} /></div>
      <div><Label>Senha</Label><Input type="password" required value={password} onChange={(event) => setPassword(event.target.value)} /></div>
      {setup && <div><Label>Código de configuração</Label><Input type="password" required value={setupToken} onChange={(event) => setSetupToken(event.target.value)} /></div>}
      <Button type="submit" variant="accent" className="w-full" disabled={busy}>{setup ? "Criar administrador" : "Entrar"}</Button>
    </form></div>
  </div></div>;
}
