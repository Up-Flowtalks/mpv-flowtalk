import { describe, expect, it } from 'vitest'
import { anonymize, findAnswer, summarize, UNKNOWN_ANSWER, VOICE_LANGUAGE, type Knowledge, type Interaction } from './domain'
const seed: Knowledge[] = [
 {id:'1', question:'O que a T-Systems faz?',answer:'Serviços de TI.',category:'Institucional',keywords:'serviços tecnologia',source_url:null,created_at:'2026-12-09T12:00:00Z',updated_at:'2026-12-09T12:00:00Z'},
 {id:'2', question:'Como trabalhar aqui?',answer:'Consulte as carreiras.',category:'Carreiras',keywords:'trabalhar emprego carreira vagas',source_url:null,created_at:'2026-12-09T12:00:00Z',updated_at:'2026-12-09T12:00:00Z'},
 {id:'3', question:'A T-Systems trabalha com SAP?',answer:'Oferece serviços SAP.',category:'SAP',keywords:'sap erp migração',source_url:null,created_at:'2026-12-09T12:00:00Z',updated_at:'2026-12-09T12:00:00Z'},
]
describe('FlowTalk rules',()=>{
 it('answers a quick suggestion only with knowledge content',()=>{expect(findAnswer('O que a T-Systems faz?',seed)?.answer).toBe('Serviços de TI.')})
 it('finds similar career questions',()=>{expect(findAnswer('Há vagas de emprego?',seed)?.id).toBe('2')})
 it('rejects an out-of-scope question',()=>{expect(findAnswer('Qual a previsão do tempo amanhã?',seed)).toBeNull()})
 it('does not invent specific prices from a broad SAP answer',()=>{expect(findAnswer('Qual o preço do SAP?',seed)).toBeNull()})
 it('can answer a previously unknown question once learned',()=>{const learned={...seed[0],id:'4',question:'Qual a previsão do tempo amanhã?',answer:'Não oferecemos previsão meteorológica.',category:'Aprendidas',keywords:'',source_url:null,created_at:'2026-12-09T12:00:00Z',updated_at:'2026-12-09T12:00:00Z'} satisfies Knowledge;expect(findAnswer(learned.question,[...seed,learned])?.answer).toBe(learned.answer)})
 it('removes an email before storing a question',()=>{expect(anonymize('Contato teste@example.com')).toBe('Contato [e-mail removido]')})
 it('removes a Brazilian phone number',()=>{expect(anonymize('Meu telefone (11) 98888-7777')).toBe('Meu telefone [telefone removido]')})
 it('removes CPF',()=>{expect(anonymize('CPF 123.456.789-00')).toBe('CPF [documento removido]')})
 it('removes a self-introduced name',()=>{expect(anonymize('Me chamo Ana Silva. Como trabalhar aqui?')).toBe('[nome removido]. Como trabalhar aqui?')})
 it('uses Brazilian Portuguese for speech',()=>{expect(VOICE_LANGUAGE).toBe('pt-BR')})
 it('returns the requested unknown answer',()=>{expect(UNKNOWN_ANSWER).toBe('Essa pergunta eu ainda não sei responder. Já registrei para nossa equipe e em breve vou aprender.')})
 it('counts today separately and calculates metrics',()=>{const now=new Date(2026,11,9,14);const rows:Interaction[]=[{id:'1',question:'SAP?',answer:'Sim',status:'answered',response_ms:500,knowledge_id:null,conversation_id:null,created_at:new Date(2026,11,9,12).toISOString()},{id:'2',question:'Outra?',answer:null,status:'pending',response_ms:1500,knowledge_id:null,conversation_id:null,created_at:new Date(2026,11,9,13).toISOString()},{id:'3',question:'Ontem?',answer:'Sim',status:'answered',response_ms:10000,knowledge_id:null,conversation_id:null,created_at:new Date(2026,11,8,13).toISOString()}];const stats=summarize(rows,now);expect(stats.total).toBe(2);expect(stats.percent).toBe(50);expect(stats.average).toBe(1000);expect(stats.pending).toBe(1);expect(stats.hourly[12]?.total).toBe(1)})
})