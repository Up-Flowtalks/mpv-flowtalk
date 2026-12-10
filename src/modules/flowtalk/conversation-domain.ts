export type Language = 'pt-BR' | 'en-US';
// Vozes masculinas maduras do Otto (vozes padrão do ElevenLabs, multilíngues no eleven_v3: PT-BR e EN).
// A primeira é a padrão: um valor salvo que não esteja nesta lista cai nela.
export const VOICES = [
  {id:'FrS6cKLB1wg4WYgPa9GW',name:'Wyatt — mentor experiente (padrão)'},
  {id:'gOupLcAkjEnguROwi4oS',name:'Darian — calmo e acolhedor'},
  {id:'AaOhDHYJ1XLZk74lXhdE',name:'Caleb — guia de confiança'},
] as const;
export const VOICE_IDS = VOICES.map(v=>v.id) as [typeof VOICES[number]['id'], ...typeof VOICES[number]['id'][]];
export function canAccess(role: string, view: string) { return role === 'admin' || (role === 'attendant' && ['conversations','knowledge','pending'].includes(view)); }
export function brasiliaDay(date: Date) { return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(date); }
export function conversationMetrics(sessions: {started_at:string}[], questions: {created_at:string;status:string}[], messages:{created_at:string;audio_latency_ms:number|null}[], now=new Date()) {
 const day=brasiliaDay(now); const today=questions.filter(q=>brasiliaDay(new Date(q.created_at))===day); const latency=messages.filter(m=>m.audio_latency_ms!==null&&brasiliaDay(new Date(m.created_at))===day);
 return {total:sessions.filter(s=>brasiliaDay(new Date(s.started_at))===day).length,percent:today.length?Math.round(today.filter(q=>q.status==='answered').length/today.length*100):null,average:latency.length?latency.reduce((n,m)=>n+(m.audio_latency_ms??0),0)/latency.length/1000:null,pending:questions.filter(q=>q.status==='pending').length};
}
export function latencyWithinTarget(seconds:number) {return seconds<=3;}
export const UNKNOWN_EN="I don't have an answer to that question yet. I've registered it for our team, and I'll learn the answer soon.";
