import { useState } from "react";
import { useSuspenseQuery, useQueryClient, useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  ArrowLeft,
  BookOpen,
  Check,
  CircleHelp,
  Clock3,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
} from "lucide-react";
import { BarChart, Bar, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { BrandHeader } from "./Brand";
import { adminOptions } from "./queries";
import { summarize, type Knowledge } from "./domain";
import { saveKnowledge, deleteKnowledge, learnQuestion, saveProfile } from "./functions";

import {Conversations,conversationsOptions} from './Conversations';
import {Users,VoiceSettings} from './StaffSettings';
import {canAccess,conversationMetrics,latencyWithinTarget} from './conversation-domain';
type View = "dashboard" | "pending" | "knowledge" | "profile" | "conversations" | "users" | "voice";
export function AdminPanel() {
  const { data } = useSuspenseQuery(adminOptions);
  const client = useQueryClient();
  const navigate = useNavigate();
  const save = useServerFn(saveKnowledge),
    remove = useServerFn(deleteKnowledge),
    learn = useServerFn(learnQuestion),
    profile = useServerFn(saveProfile);
  const [view, setView] = useState<View>(data.role==='admin'?"dashboard":"conversations");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Knowledge | null>(null);
  const [dialog, setDialog] = useState(false);
  const [q, setQ] = useState("");
  const [a, setA] = useState("");
  const [category, setCategory] = useState("Geral");
  const [busy, setBusy] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pendingAnswer, setPendingAnswer] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [name, setName] = useState(data.profile.display_name);
  const [voice, setVoice] = useState(data.profile.voice_enabled);
  const {data:conversations}=useQuery(conversationsOptions);
  const real=conversationMetrics(conversations?.sessions??[],data.interactions,conversations?.messages??[]);
  const stats = {...summarize(data.interactions),...real};
  const pending = data.interactions.filter((r) => r.status !== "answered");
  const filtered = data.knowledge.filter((r) =>
    `${r.question} ${r.answer} ${r.category}`.toLowerCase().includes(search.toLowerCase()),
  );
  const refresh = () => client.invalidateQueries({ queryKey: adminOptions.queryKey });
  const action = async (fn: () => Promise<unknown>, message: string) => {
    setBusy(true);
    try {
      await fn();
      await refresh();
      toast.success(message);
      setDialog(false);
      setPendingId(null);
      setDeleteId(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível concluir.");
    } finally {
      setBusy(false);
    }
  };
  const titles: Record<View, string> = {
    dashboard: "Visão geral",
    pending: "Perguntas não respondidas",
    knowledge: "Base de conhecimento",
    profile: "Meu perfil",
    conversations:"Conversas",users:"Gestão de usuários",voice:"Configurações do avatar",
  };
  const open = (entry: Knowledge | null) => {
    setEditing(entry);
    setQ(entry?.question ?? "");
    setA(entry?.answer ?? "");
    setCategory(entry?.category ?? "Geral");
    setDialog(true);
  };
  const pendingTable = (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>PERGUNTA</th>
            <th>DATA E HORA</th>
            <th>STATUS</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {pending.map((row) => (
            <tr key={row.id}>
              <td className="min-w-48">{row.question}</td>
              <td className="whitespace-nowrap text-muted-foreground">
                {new Date(row.created_at).toLocaleString("pt-BR")}
              </td>
              <td>
                <span
                  className={
                    row.status === "learned"
                      ? "category-tag bg-success-soft text-success"
                      : "category-tag"
                  }
                >
                  {row.status === "learned" ? "Aprendida" : "Pendente"}
                </span>
              </td>
              <td>
                {row.status === "pending" && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPendingId(row.id);
                      setPendingAnswer("");
                    }}
                  >
                    <Plus />
                    Ensinar resposta
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!pending.length && (
        <div className="empty-state">
          <Check className="mx-auto mb-3 text-success" />
          Nenhuma pergunta pendente. Tudo em dia!
        </div>
      )}
    </div>
  );
  return (
    <div className="admin-page">
      <BrandHeader admin />
      <div className="admin-shell">
        <aside className="admin-sidebar">
          <p className="sidebar-label">ESPAÇO ADMINISTRATIVO</p>
          {(
            [
              { id: "dashboard", label: "Visão geral", Icon: LayoutDashboard },
              {id:"conversations",label:"Conversas",Icon:MessageSquare},
              {id:"voice",label:"Configurações do avatar",Icon:Activity},
              {id:"users",label:"Gestão de usuários",Icon:UserRound},
              { id: "pending", label: "Perguntas pendentes", Icon: CircleHelp },
              { id: "knowledge", label: "Base de conhecimento", Icon: BookOpen },
              { id: "profile", label: "Meu perfil", Icon: UserRound },
            ] as const
          ).filter(item=>canAccess(data.role,item.id)).map(({ id, label, Icon }) => (
            <Button
              key={id}
              variant="ghost"
              className={`nav-button ${view === id ? "active" : ""}`}
              onClick={() => {if(canAccess(data.role,id))setView(id);}}
            >
              <Icon />
              {label}
            </Button>
          ))}
          <div className="flex-1" />
          <Button variant="ghost" asChild className="nav-button">
            <Link to="/">
              <ArrowLeft />
              Atendimento
            </Link>
          </Button>
          <Button
            variant="ghost"
            className="nav-button text-muted-foreground"
            onClick={async () => {
              await client.cancelQueries();client.clear();
              await supabase.auth.signOut();
              await navigate({ to: "/auth",replace:true });
            }}
          >
            <LogOut />
            Sair
          </Button>
        </aside>
        <main className="admin-content">
          <div className="admin-title">
            <div>
              <h1>{titles[view]}</h1>
              <p>
                {view === "dashboard"
                  ? `Olá${data.profile.display_name ? `, ${data.profile.display_name}` : ""}. Aqui está o resumo da sua recepção.`
                  : view === "knowledge"
                    ? `${data.knowledge.length} respostas disponíveis para a FlowTalk.`
                    : view === "pending"
                      ? `${stats.pending} perguntas aguardam uma resposta.`
                      : "Suas informações e preferências."}
              </p>
            </div>
            {view === "knowledge" && data.role==='admin' ? (
              <Button onClick={() => open(null)}>
                <Plus />
                Nova resposta
              </Button>
            ) : (
              <span className="availability">
                <span className="status-dot" />
                FlowTalk online
              </span>
            )}
          </div>
          {view === "dashboard" && (
            <>
              <div className="metric-grid">
                {[
                  {
                    label: "Atendimentos hoje",
                    value: stats.total || "Sem dados ainda",
                    sub: "Conversas iniciadas",
                    Icon: MessageSquare,
                  },
                  {
                    label: "Perguntas respondidas",
                    value: stats.percent===null?"Sem dados ainda":`${stats.percent}%`,
                    sub: "Dos atendimentos de hoje",
                    Icon: ShieldCheck,
                  },
                  {
                    label: "Tempo médio",
                    value: stats.average===null?"Sem dados ainda":`${stats.average.toFixed(1)}s`,
                    sub: "Meta de até 3 segundos",
                    Icon: Clock3,
                  },
                  {
                    label: "Perguntas pendentes",
                    value: stats.total?stats.pending:"Sem dados ainda",
                    sub: "Aguardando aprendizado",
                    Icon: CircleHelp,
                  },
                ].map(({ label, value, sub, Icon }) => (
                  <div className="metric" key={label}>
                    <div className="metric-top">
                      <span>{label}</span>
                      <Icon />
                    </div>
                    <div className={`metric-value ${label==='Tempo médio'&&stats.average!==null?(latencyWithinTarget(stats.average)?'text-success':'text-destructive'):''}`}>{value}</div>
                    <p className="metric-sub">{sub}</p>
                  </div>
                ))}
              </div>
              <div className="analytics-grid">
                <section>
                  <h2 className="section-title">
                    <Activity />
                    Atendimentos por hora{" "}
                    <span className="ml-auto text-[10px] font-normal text-muted-foreground">
                      Hoje
                    </span>
                  </h2>
                  <div className="chart-area">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.hourly}>
                        <CartesianGrid stroke="var(--border)" vertical={false} />
                        <XAxis
                          dataKey="hour"
                          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                          interval={3}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}
                          width={25}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="total"
                          name="Atendimentos"
                          fill="var(--primary)"
                          radius={[3, 3, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </section>
                <section>
                  <h2 className="section-title">
                    <MessageSquare />
                    Perguntas mais frequentes
                  </h2>
                  {stats.ranking.map(([text, count], i) => (
                    <div className="ranking-row" key={text}>
                      <span className="ranking-number">0{i + 1}</span>
                      <span>{text}</span>
                      <strong>{count}</strong>
                    </div>
                  ))}
                  {!stats.ranking.length && (
                    <div className="empty-state">Os primeiros atendimentos aparecerão aqui.</div>
                  )}
                </section>
              </div>
              <section className="border-t border-border pt-7">
                <div className="flex items-center justify-between">
                  <h2 className="section-title">
                    <CircleHelp />
                    Perguntas não respondidas
                  </h2>
                  <Button variant="link" size="sm" onClick={() => setView("pending")}>
                    Ver todas
                  </Button>
                </div>
                {pendingTable}
              </section>
            </>
          )}
          {view === "conversations" && <Conversations/>}
          {view === "voice" && data.role==='admin' && <VoiceSettings/>}
          {view === "users" && data.role==='admin' && <Users/>}
          {view === "pending" && pendingTable}
          {view === "knowledge" && (
            <>
              <div className="relative mb-6 max-w-md">
                <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
                <Input
                  className="h-10 pl-10"
                  aria-label="Pesquisar base de conhecimento"
                  placeholder="Buscar pergunta, resposta ou categoria"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>PERGUNTA E RESPOSTA</th>
                      <th>CATEGORIA</th>
                      <th>AÇÕES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          <div className="mb-2 font-medium">{entry.question}</div>
                          <p className="max-w-2xl text-[11px] leading-relaxed text-muted-foreground">
                            {entry.answer}
                          </p>
                        </td>
                        <td>
                          <span className="category-tag">{entry.category}</span>
                        </td>
                        <td>
                          <div className="flex gap-1">{data.role==='admin' && <>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Editar resposta"
                              aria-label={`Editar ${entry.question}`}
                              onClick={() => open(entry)}
                            >
                              <Pencil />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Excluir resposta"
                              aria-label={`Excluir ${entry.question}`}
                              onClick={() => setDeleteId(entry.id)}
                            >
                              <Trash2 />
                            </Button>
                          </> }</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!filtered.length && (
                  <div className="empty-state">Nenhuma resposta encontrada.</div>
                )}
              </div>
            </>
          )}
          {view === "profile" && (
            <form
              className="profile-form"
              onSubmit={(e) => {
                e.preventDefault();
                void action(
                  () => profile({ data: { display_name: name, voice_enabled: voice } }),
                  "Perfil atualizado.",
                );
              }}
            >
              <label className="form-field">
                Nome de exibição
                <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="form-field">
                E-mail
                <Input readOnly value={String(data.email)} />
              </label>
              <label className="mb-6 flex items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={voice}
                  onChange={(e) => setVoice(e.target.checked)}
                />
                Ativar voz por padrão
              </label>
              <Button disabled={busy}>Salvar perfil</Button>
            </form>
          )}
        </main>
      </div>
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Editar resposta" : "Nova resposta"}</DialogTitle>
            <DialogDescription>
              Conteúdo público aprovado para a base da FlowTalk.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void action(
                () =>
                  save({
                    data: {
                      ...(editing ? { id: editing.id } : {}),
                      question: q,
                      answer: a,
                      category,
                    },
                  }),
                "Resposta salva na base.",
              );
            }}
          >
            <label className="form-field">
              Pergunta
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                required
                minLength={3}
                maxLength={500}
              />
            </label>
            <label className="form-field">
              Resposta
              <Textarea
                value={a}
                onChange={(e) => setA(e.target.value)}
                required
                maxLength={5000}
                rows={5}
              />
            </label>
            <label className="form-field">
              Categoria
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                maxLength={80}
              />
            </label>
            <Button disabled={busy} className="w-full">
              {busy ? "Salvando…" : "Salvar resposta"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!pendingId}
        onOpenChange={(open) => {
          if (!open) setPendingId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ensinar uma nova resposta</DialogTitle>
            <DialogDescription>
              {data.interactions.find((r) => r.id === pendingId)?.question}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (pendingId)
                void action(
                  () => learn({ data: { id: pendingId, answer: pendingAnswer } }),
                  "Pergunta aprendida! A FlowTalk já pode responder.",
                );
            }}
          >
            <label className="form-field">
              Resposta aprovada
              <Textarea
                value={pendingAnswer}
                onChange={(e) => setPendingAnswer(e.target.value)}
                rows={6}
                required
                maxLength={5000}
              />
            </label>
            <Button className="w-full" disabled={busy}>
              Salvar e ensinar
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleteId}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir esta resposta?</DialogTitle>
            <DialogDescription>
              A FlowTalk deixará de usar esta resposta nos próximos atendimentos.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteId(null)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => {
                if (deleteId)
                  void action(() => remove({ data: { id: deleteId } }), "Resposta excluída.");
              }}
            >
              Excluir resposta
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
