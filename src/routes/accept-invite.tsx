import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { KeyRound } from "lucide-react";
import { toast } from "sonner";
import type { AuthError, EmailOtpType } from "@supabase/supabase-js";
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

type Status = "loading" | "ready" | "no-session" | "link-error";

/** Mensagem legível para o erro que o Supabase devolve ao trocar a senha. */
function passwordErrorMessage(error: AuthError): string {
  const code = error.code ?? "";
  if (code === "weak_password") {
    const reasons = (error as AuthError & { reasons?: string[] }).reasons ?? [];
    if (reasons.includes("pwned"))
      return "Essa senha aparece em vazamentos públicos. Escolha uma senha diferente.";
    if (reasons.includes("characters"))
      return "A senha precisa ter letras maiúsculas, minúsculas, números e símbolos.";
    if (reasons.includes("length")) return "A senha é curta demais.";
    return "Senha fraca. Use uma senha mais longa e menos previsível.";
  }
  if (code === "same_password") return "A nova senha precisa ser diferente da atual.";
  if (
    code === "session_not_found" ||
    code === "session_expired" ||
    code === "bad_jwt" ||
    error.name === "AuthSessionMissingError"
  )
    return "O link do convite expirou. Peça ao administrador para reenviar o convite.";
  if (code === "reauthentication_needed")
    return "Por segurança, abra novamente o link do convite e defina a senha logo em seguida.";
  if (code === "over_request_rate_limit")
    return "Muitas tentativas. Aguarde um minuto e tente de novo.";
  return `Não foi possível salvar a senha: ${error.message}`;
}

/** Erros que o Supabase põe na URL quando o link do convite já foi usado ou expirou. */
function linkErrorFromUrl(): string | null {
  const params = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
  const code = params.get("error_code") ?? params.get("error");
  if (!code) return null;
  if (code === "otp_expired")
    return "Este link de convite expirou ou já foi usado. Peça ao administrador para reenviar o convite.";
  return params.get("error_description")?.replace(/\+/g, " ") ?? "O link do convite é inválido.";
}

function AcceptInvite() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<Status>("loading");
  const [email, setEmail] = useState<string | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    const apply = (session: { user: { email?: string } } | null) => {
      if (!active) return;
      if (session) {
        setEmail(session.user.email ?? null);
        setStatus("ready");
      }
    };

    const { data } = supabase.auth.onAuthStateChange((_e, session) => apply(session));

    void (async () => {
      const urlError = linkErrorFromUrl();
      if (urlError) {
        // O link falhou: não reaproveita uma sessão antiga (ex.: do admin) neste navegador.
        await supabase.auth.signOut({ scope: "local" });
        if (!active) return;
        setLinkError(urlError);
        setStatus("link-error");
        return;
      }

      const query = new URLSearchParams(window.location.search);
      const code = query.get("code");
      const tokenHash = query.get("token_hash");
      const type = query.get("type") as EmailOtpType | null;
      if (code) {
        // Fluxo PKCE (?code=...).
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) console.error("[accept-invite] exchangeCodeForSession", error);
      } else if (tokenHash && type) {
        // Template de e-mail com {{ .TokenHash }} (?token_hash=...&type=invite).
        const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
        if (error) {
          console.error("[accept-invite] verifyOtp", error);
          if (!active) return;
          setLinkError(
            "Este link de convite expirou ou já foi usado. Peça ao administrador para reenviar o convite.",
          );
          setStatus("link-error");
          return;
        }
      }
      if (code || tokenHash) window.history.replaceState(null, "", window.location.pathname);

      // Fluxo implícito (#access_token=...): o supabase-js já lê o hash ao iniciar.
      const { data: sessionData } = await supabase.auth.getSession();
      if (!active) return;
      if (sessionData.session) apply(sessionData.session);
      else setStatus((s) => (s === "loading" ? "no-session" : s));
    })();

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const message =
    status === "ready"
      ? "Crie sua senha para entrar no painel de atendimento."
      : status === "loading"
        ? "Validando o convite…"
        : status === "link-error"
          ? linkError
          : "Abra esta página pelo link do convite enviado ao seu e-mail.";

  return (
    <>
      <BrandHeader admin />
      <main className="auth-section">
        <div className="auth-icon">
          <KeyRound />
        </div>
        <h1>Bem-vindo à equipe.</h1>
        <p role={status === "link-error" ? "alert" : undefined}>{message}</p>
        {status === "ready" && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (password !== confirm) {
                toast.error("As senhas não conferem.");
                return;
              }
              setBusy(true);
              const { data: current } = await supabase.auth.getSession();
              if (!current.session) {
                setBusy(false);
                setStatus("no-session");
                toast.error("Sua sessão do convite expirou. Abra novamente o link do e-mail.");
                return;
              }
              const { error } = await supabase.auth.updateUser({ password });
              setBusy(false);
              if (error) {
                console.error("[accept-invite] updateUser", error);
                toast.error(passwordErrorMessage(error));
                return;
              }
              toast.success("Senha criada.");
              await navigate({ to: "/dashboard", replace: true });
            }}
          >
            {email && (
              <p className="mb-4 text-sm opacity-80">
                Conta: <strong>{email}</strong>
              </p>
            )}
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
            <label className="form-field">
              Confirme a senha
              <Input
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </label>
            <p className="mb-4 text-sm opacity-80">
              Use ao menos 8 caracteres, misturando letras maiúsculas, minúsculas, números e
              símbolos.
            </p>
            <Button className="h-12 w-full" disabled={busy}>
              {busy ? "Aguarde…" : "Criar senha e entrar"}
            </Button>
          </form>
        )}
      </main>
    </>
  );
}
