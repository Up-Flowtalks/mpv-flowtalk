import {useEffect,useRef,useState,useCallback} from 'react';
import {useServerFn} from '@tanstack/react-start';
import {toast} from 'sonner';
import {askQuestion} from './functions';
import {startConversation,visitorConversation,closeConversation,messageAudio,recordAudioStart} from './conversations.functions';
import type {Language} from './conversation-domain';
export type KioskState='idle'|'listening'|'thinking'|'speaking'|'human';
export function useKioskSession(muted:boolean){
 const ask=useServerFn(askQuestion),start=useServerFn(startConversation),poll=useServerFn(visitorConversation),close=useServerFn(closeConversation),generate=useServerFn(messageAudio),record=useServerFn(recordAudioStart);
 const [state,setState]=useState<KioskState>('idle');const [result,setResult]=useState<Awaited<ReturnType<typeof askQuestion>>|null>(null);const [language,setLanguage]=useState<Language>('pt-BR');const [mode,setMode]=useState<'auto'|Language>('auto');const session=useRef<{id:string;token:string}|null>(null);const active=useRef(true);const generation=useRef(0);const busy=useRef(false);const played=useRef(new Set<string>());const audio=useRef<HTMLAudioElement|null>(null);const ctx=useRef<AudioContext|null>(null);const frame=useRef(0);const endOfSpeech=useRef(0);const lastInteraction=useRef(Date.now());const mutedRef=useRef(muted);const [mouth,setMouth]=useState(0);const modeRef=useRef(mode);const languageRef=useRef(language);
 useEffect(()=>{mutedRef.current=muted;modeRef.current=mode;languageRef.current=language;},[muted,mode,language]);
 const stop=useCallback(()=>{generation.current++;audio.current?.pause();audio.current=null;cancelAnimationFrame(frame.current);setMouth(0);window.speechSynthesis?.cancel();setState(s=>s==='speaking'?'idle':s);},[]);
 const reset=useCallback(()=>{stop();const previous=session.current;session.current=null;if(previous)void close({data:{token:previous.token}}).catch(()=>{});played.current.clear();setResult(null);setState('idle');busy.current=false;lastInteraction.current=Date.now();},[close,stop]);
 const play=async(messageId:string,token:string)=>{
  if(played.current.has(messageId)||mutedRef.current)return;played.current.add(messageId);const version=++generation.current;
  try{const response=await generate({data:{token,messageId}});if(!active.current||version!==generation.current||mutedRef.current)return;
   const sound=new Audio(response.audio);audio.current=sound;const context=ctx.current??new AudioContext();ctx.current=context;await context.resume();const source=context.createMediaElementSource(sound);const analyser=context.createAnalyser();analyser.fftSize=256;source.connect(analyser);analyser.connect(context.destination);const samples=new Uint8Array(analyser.fftSize);
   const animate=()=>{if(version!==generation.current)return;analyser.getByteTimeDomainData(samples);let power=0;for(const v of samples)power+=(v-128)**2;setMouth(Math.min(1,Math.sqrt(power/samples.length)/28));frame.current=requestAnimationFrame(animate);};
   sound.onplaying=()=>{if(!active.current)return;setState('speaking');animate();if(endOfSpeech.current>0)void record({data:{token,messageId,latencyMs:Math.min(120000,Math.round(performance.now()-endOfSpeech.current))}}).catch(()=>{});};
   const done=()=>{source.disconnect();cancelAnimationFrame(frame.current);if(active.current){setMouth(0);setState('idle');}audio.current=null;};sound.onended=done;sound.onerror=done;await sound.play();
  }catch{if(active.current){setState('idle');toast.error(languageRef.current==='en-US'?'Audio unavailable. Read the captions.':'Áudio indisponível. A resposta está nas legendas.');}}
 };
 const submit=async(text:string)=>{
  if(busy.current||text.trim().length<3)return;lastInteraction.current=Date.now();busy.current=true;stop();setState('thinking');endOfSpeech.current=performance.now();const version=generation.current;
  try{if(!session.current)session.current=await start({data:{language:modeRef.current==='en-US'?'en-US':languageRef.current}});const current=session.current;const response=await ask({data:{question:text,token:current.token,language:modeRef.current}});if(!active.current||version!==generation.current)return;setLanguage(response.language);setResult(response);if(response.human)setState('human');else if(response.messageId)void play(response.messageId,current.token);else setState('idle');
  }catch{if(active.current){setState('idle');toast.error(languageRef.current==='en-US'?'Please try again.':'Não consegui consultar a base. Tente novamente.');}}finally{busy.current=false;}
 };
 const playRef=useRef(play);useEffect(()=>{playRef.current=play;});
 useEffect(()=>{
  active.current=true;let polling=false;const timer=window.setInterval(async()=>{const current=session.current;if(!current||polling)return;polling=true;try{const response=await poll({data:{token:current.token}});if(session.current?.token!==current.token||!active.current)return;if(response.status==='closed'){reset();return;}if(response.status==='human'){if(audio.current){stop();}setState(s=>s==='listening'?'listening':'human');}
   const latest=response.messages.filter(m=>m.speaker==='attendant').at(-1);if(latest&&!played.current.has(latest.id)){lastInteraction.current=Date.now();setResult(r=>({...r,id:latest.interaction_id??latest.id,question:r?.question??'',answer:latest.body,answered:false,source:null,messageId:latest.id,language:response.language==='en-US'?'en-US':'pt-BR',human:true}));void playRef.current(latest.id,current.token);}else if(response.status==='active'){setState(s=>s==='human'?'idle':s);}
  }catch{/* A transient poll error must not discard the conversation. */}finally{polling=false;}},2000);
  const idle=window.setInterval(()=>{if(Date.now()-lastInteraction.current>=60000)reset();},1000);const touch=()=>{lastInteraction.current=Date.now();};window.addEventListener('pointerdown',touch);window.addEventListener('keydown',touch);
  return()=>{active.current=false;clearInterval(timer);clearInterval(idle);window.removeEventListener('pointerdown',touch);window.removeEventListener('keydown',touch);audio.current?.pause();cancelAnimationFrame(frame.current);void ctx.current?.close();ctx.current=null;};
 },[poll,reset,stop]);
 useEffect(()=>{if(muted)stop();},[muted,stop]);
 return {state,setState,result,submit,reset,stop,language,mode,setMode:(v:'auto'|Language)=>{setMode(v);if(v!=='auto')setLanguage(v);},mouth};
}
