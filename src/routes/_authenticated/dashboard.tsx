import { createFileRoute } from "@tanstack/react-router";
import { adminOptions } from "@/modules/flowtalk/queries";
import { AdminPanel } from "@/modules/flowtalk/AdminPanel";
export const Route = createFileRoute("/_authenticated/dashboard")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminOptions),
  head: () => ({
    meta: [
      { title: "Dashboard | FlowTalk T-Systems" },
      {
        name: "description",
        content: "Métricas, perguntas pendentes e base de conhecimento da recepção FlowTalk.",
      },
      { property: "og:title", content: "Dashboard | FlowTalk" },
      { property: "og:description", content: "Acompanhe e gerencie os atendimentos da FlowTalk." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  errorComponent: ({ error }) => (
    <div className="auth-section">
      <h1>Acesso não autorizado</h1>
      <p>{error instanceof Error ? error.message : 'Não foi possível abrir o painel.'}</p>
      <p>Solicite a autorização administrativa para sua conta.</p>
    </div>
  ),
  component: AdminPanel,
});
