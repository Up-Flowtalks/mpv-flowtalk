import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { anonymize, findAnswer, UNKNOWN_ANSWER } from "./domain";

export const askQuestion = createServerFn({ method: "POST" })
 .inputValidator((input: unknown) => z.object({question:z.string().trim().min(3).max(500),token:z.string().uuid(),language:z.enum(['auto','pt-BR','en-US']).default('auto')}).parse(input))
 .handler(async({data})=>{
  const start=Date.now();const {visitorSession,translate,detectLanguage}=await import('./conversation.server');const {UNKNOWN_EN}=await import('./conversation-domain');
  const {db,session}=await visitorSession(data.token);if(session.status==='closed')throw new Error('Conversa encerrada.');
  const question=anonymize(data.question);const language=data.language==='auto'?await detectLanguage(question):data.language;
  const {count,error:rateError}=await db.from('interactions').select('id',{count:'exact',head:true}).gte('created_at',new Date(Date.now()-60000).toISOString());if(rateError||(count??0)>=100)throw new Error('Tente novamente em um minuto.');
  const lookup=language==='en-US'?await translate(question,'pt-BR'):question;
  const {data:knowledge,error}=await db.from('knowledge').select('*').order('updated_at',{ascending:false}).limit(1000);if(error)throw new Error('Não foi possível consultar a base.');
  const match=findAnswer(lookup,knowledge??[]);const answer=match?(language==='en-US'?await translate(match.answer,'en-US'):match.answer):(language==='en-US'?UNKNOWN_EN:UNKNOWN_ANSWER);
  await db.from('conversations').update({language}).eq('id',session.id);
  const {data:id,error:saveError}=await db.rpc('record_conversation_question',{_session:session.id,_question:question,_answer:answer,// SQL accepts NULL for unknown questions; generated RPC types mark it non-null.
  _knowledge:match?.id??(null as unknown as string),_ms:Date.now()-start});if(saveError||!id)throw new Error('Não foi possível registrar o atendimento.');
  const {data:message}=await db.from('conversation_messages').select('id').eq('interaction_id',id).eq('speaker','avatar').maybeSingle();
  return {id,question,answer:message?answer:'',answered:!!match&&!!message,source:match?.source_url??null,messageId:message?.id??null,language,human:!message};
 });
export const adminData = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const {staffRole}=await import('./conversation.server');
    const role=await staffRole(context.supabase,context.userId);
    const [knowledge, interactions, profile] = await Promise.all([
      context.supabase
        .from("knowledge")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(1000),
      (role==='admin'?context.supabase.from('interactions').select('*'):context.supabase.from('interactions').select('*').eq('status','pending')).order('created_at',{ascending:false}).limit(10000),
      context.supabase.from("profiles").select("*").eq("id", context.userId).single(),
    ]);
    if (knowledge.error || interactions.error || profile.error)
      throw new Error("Não foi possível carregar o painel.");
    return {
      knowledge: knowledge.data,
      interactions: interactions.data,
      profile: profile.data,
      email: context.claims.email ?? "",
      role,
    };
  });
const entrySchema = z.object({
  id: z.string().uuid().optional(),
  question: z.string().trim().min(3).max(500),
  answer: z.string().trim().min(1).max(5000),
  category: z.string().trim().min(1).max(80),
});
export const saveKnowledge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => entrySchema.parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("Acesso negado.");
    const payload = {
      question: anonymize(data.question),
      answer: data.answer,
      category: data.category,
      updated_at: new Date().toISOString(),
    };
    const result = data.id
      ? await context.supabase.from("knowledge").update(payload).eq("id", data.id)
      : await context.supabase.from("knowledge").insert(payload);
    if (result.error) throw new Error("Não foi possível salvar a resposta.");
    return { ok: true };
  });
export const deleteKnowledge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: allowed } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!allowed) throw new Error("Acesso negado.");
    const { error } = await context.supabase.from("knowledge").delete().eq("id", data.id);
    if (error) throw new Error("Não foi possível excluir.");
    return { ok: true };
  });
export const learnQuestion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ id: z.string().uuid(), answer: z.string().trim().min(1).max(5000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("learn_question", {
      _interaction_id: data.id,
      _answer: data.answer,
    });
    if (error) throw new Error("Não foi possível ensinar esta resposta.");
    return { ok: true };
  });
export const saveProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ display_name: z.string().trim().max(100), voice_enabled: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.from("profiles").update(data).eq("id", context.userId);
    if (error) throw new Error("Não foi possível salvar o perfil.");
    return { ok: true };
  });
