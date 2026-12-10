import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BrandHeader } from "@/modules/flowtalk/Brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/accept-invite")({
  head: () => ({
    meta: [
      { title: "Aceitar convite | FlowTalk" },
      { name: "description", content: "Defina sua senha para acessar o painel FlowTalk." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AcceptInvite,
});

function AcceptInvite() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setReady(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setReady(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  return (
    <>
      <BrandHeader admin />
      <main className="auth-section">
        <div className="auth-icon">
          <KeyRound />
        </div>
        <h1>Bem-vindo à equipe.</h1>
        <p>
          {ready
            ? "Crie sua senha para entrar no painel de atendimento."
            : "Abra esta página pelo link do convite enviado ao seu e-mail."}
        </p>
        {ready && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              const { error } = await supabase.auth.updateUser({ password });
              setBusy(false);
              if (error) {
                toast.error("Não foi possível salvar a senha. Tente novamente.");
                return;
              }
              toast.success("Senha criada.");
              await navigate({ to: "/dashboard", replace: true });
            }}
          >
            <label className="form-field">
              Nova senha
              <Input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            <Button className="h-12 w-full" disabled={busy}>
              {busy ? "Aguarde…" : "Criar senha e entrar"}
            </Button>
          </form>
        )}
      </main>
    </>
  );
}
