import type { Tables } from "@/integrations/supabase/types";
export type Knowledge = Tables<"knowledge">;
export type Interaction = Tables<"interactions">;
export const VOICE_LANGUAGE = "pt-BR";
export const SIMILARITY_THRESHOLD = 0.46;
export const UNKNOWN_ANSWER =
  "Essa pergunta eu ainda não sei responder. Já registrei para nossa equipe e em breve vou aprender.";
export function anonymize(text: string): string {
  return text
    .trim()
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi, "[e-mail removido]")
    .replace(/\b\d{3}[.\s]?\d{3}[.\s]?\d{3}[-\s]?\d{2}\b/g, "[documento removido]")
    .replace(/(?:\+?55\s*)?(?:\(?\d{2}\)?[\s.-]*)?\d{4,5}[\s.-]?\d{4}\b/g, "[telefone removido]")
    .replace(/\b(?:meu nome [ée]|me chamo|sou o|sou a)\s+[^,.!?;]+[,.!?;]?/gi, "[nome removido].");
}
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/t[ -]?systems/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const stop = new Set([
  "o",
  "a",
  "os",
  "as",
  "um",
  "uma",
  "de",
  "do",
  "da",
  "dos",
  "das",
  "no",
  "na",
  "nos",
  "nas",
  "em",
  "e",
  "que",
  "qual",
  "quais",
  "como",
  "para",
  "por",
  "com",
  "sobre",
  "voces",
  "voce",
  "eu",
  "me",
  "aqui",
  "tem",
  "pode",
  "poderia",
  "me",
  "ao",
  "se",
  "é",
  "ser",
  "essa",
  "esse",
  "isso",
]);
const aliases: Record<string, string> = {
  emprego: "carreira",
  trabalhar: "carreira",
  vagas: "carreira",
  carreiras: "carreira",
  cloud: "nuvem",
  faz: "servicos",
  oferece: "servicos",
  servico: "servicos",
  atua: "presenca",
  onde: "local",
  escritorios: "local",
  escritorio: "local",
  ia: "inteligencia",
  artificial: "inteligencia",
  seguranca: "ciberseguranca",
  grupo: "telekom",
};
function tokens(text: string): Set<string> {
  return new Set(
    normalize(text)
      .split(" ")
      .filter((t) => t.length > 1 && !stop.has(t))
      .map((t) => aliases[t] ?? t),
  );
}
export function findAnswer(question: string, knowledge: Knowledge[]): Knowledge | null {
  const exact = knowledge.find((k) => normalize(k.question) === normalize(question));
  if (exact) return exact;
  // Specific facts must not be inferred from a broad answer about the same topic.
  const specificIntent = /\b(preco|custa|custo|salario|salarios|horario|horarios|ceo|presidente|diretor|senha|password|cpf|cnpj|numero)\b/;
  const requestedIntent = normalize(question).match(specificIntent)?.[0];
  if (requestedIntent) {
    knowledge = knowledge.filter(k => normalize(k.question).includes(requestedIntent));
  }
  const asked = tokens(question);
  if (!asked.size) return null;
  let best: Knowledge | null = null;
  let score = SIMILARITY_THRESHOLD;
  for (const row of knowledge) {
    const main = tokens(row.question);
    const all = tokens(`${row.question} ${row.keywords}`);
    const overlap = [...asked].filter((t) => all.has(t)).length;
    const mainOverlap = [...asked].filter((t) => main.has(t)).length;
    const current =
      (overlap / asked.size) * 0.65 + (mainOverlap / Math.max(asked.size, main.size)) * 0.35;
    if (current >= score && mainOverlap > 0) {
      best = row;
      score = current;
    }
  }
  return best;
}
export function summarize(rows: Interaction[], now = new Date()) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const today = rows.filter((r) => new Date(r.created_at) >= start);
  const answered = today.filter((r) => r.status !== "pending").length;
  const hourly = Array.from({ length: 24 }, (_, hour) => ({
    hour: `${String(hour).padStart(2, "0")}h`,
    total: today.filter((r) => new Date(r.created_at).getHours() === hour).length,
  }));
  const ranking = new Map<string, number>();
  rows.forEach((r) => ranking.set(r.question, (ranking.get(r.question) ?? 0) + 1));
  return {
    total: today.length,
    percent: today.length ? Math.round((answered / today.length) * 100) : 0,
    average: today.length ? today.reduce((n, r) => n + r.response_ms, 0) / today.length : 0,
    pending: rows.filter((r) => r.status === "pending").length,
    hourly,
    ranking: [...ranking].sort((a, b) => b[1] - a[1]).slice(0, 5),
  };
}
