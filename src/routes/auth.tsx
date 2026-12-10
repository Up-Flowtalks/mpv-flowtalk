import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LockKeyhole, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { BrandHeader } from "@/modules/flowtalk/Brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Acesso administrativo | FlowTalk" },
      { name: "description", content: "Acesso protegido ao painel de atendimento FlowTalk." },
      { property: "og:title", content: "Acesso administrativo | FlowTalk" },
      { property: "og:description", content: "Gestão da recepção virtual T-Systems." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Auth,
});
function Auth() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [signup, setSignup] = useState(false);
  const [notice, setNotice] = useState("");
  return (
    <>
      <BrandHeader admin />
      <main className="auth-section">
        <div className="auth-icon">
          <LockKeyhole />
        </div>
        <h1>{signup ? "Criar conta" : "Olá, administrador."}</h1>
        <p>
          {signup
            ? "Após confirmar seu e-mail, sua conta precisará de autorização para acessar o painel."
            : "Entre para acompanhar os atendimentos e ensinar novas respostas à FlowTalk."}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              const result = signup
                ? await supabase.auth.signUp({
                    email,
                    password,
                    options: { emailRedirectTo: window.location.origin + "/auth" },
                  })
                : await supabase.auth.signInWithPassword({ email, password });
              if (result.error) {
                toast.error(
                  signup
                    ? "Não foi possível criar a conta. Verifique os dados."
                    : "E-mail ou senha inválidos.",
                );
                return;
              }
              if (signup) {
                setNotice(
                  "Confira seu e-mail para confirmar sua conta. O acesso ao painel depende da autorização administrativa.",
                );
              } else await navigate({ to: "/dashboard" });
            } catch {
              toast.error("Não foi possível conectar. Tente novamente.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="form-field">
            E-mail
            <Input
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="form-field">
            Senha
            <Input
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {notice && (
            <p role="status" className="mb-4 text-sm text-success">
              {notice}
            </p>
          )}
          <Button className="h-12 w-full" disabled={busy}>
            {busy ? "Aguarde…" : signup ? "Criar conta" : "Entrar no painel"}
          </Button>
        </form>
        <Button
          variant="link"
          className="mt-4 w-full"
          onClick={() => {
            setSignup(!signup);
            setNotice("");
          }}
        >
          {signup ? "Já tenho conta" : "Primeiro acesso? Criar conta"}
        </Button>
        <Button variant="ghost" asChild className="mt-5 w-full text-muted-foreground">
          <Link to="/">
            <ArrowLeft />
            Voltar ao atendimento
          </Link>
        </Button>
      </main>
    </>
  );
}
