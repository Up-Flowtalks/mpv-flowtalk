import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import {
  ArrowRight,
  AudioLines,
  Building2,
  BriefcaseBusiness,
  Check,
  Globe2,
  Keyboard,
  Maximize,
  MessageSquare,
  Mic,
  RotateCcw,
  Send,
  ShieldCheck,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandHeader } from "@/modules/flowtalk/Brand";
import {useKioskSession} from "@/modules/flowtalk/useKioskSession";
import { recognitionConstructor, type VoiceRecognition } from "@/modules/flowtalk/Speech";

import avatar from "@/assets/receptionist.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FlowTalk | Recepção virtual T-Systems" },
      {
        name: "description",
        content:
          "Converse com a recepcionista virtual da T-Systems e conheça nossos serviços, atuação e carreiras.",
      },
      { property: "og:title", content: "FlowTalk | Recepção virtual T-Systems" },
      { property: "og:description", content: "Uma conversa conecta você à T-Systems." },
      { property: "og:type", content: "website" },
      {property:"og:image",content:avatar.url},{name:"twitter:image",content:avatar.url},
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});
function Index() {
  const [muted,setMuted]=useState(false);
  const [typed,setTyped]=useState(false);
  const [question,setQuestion]=useState('');
  const {state,setState,result,submit,reset,stop,language,mode,setMode,mouth}=useKioskSession(muted);
  const recognition=useRef<VoiceRecognition|null>(null);
  const mouthElement=useRef<HTMLSpanElement|null>(null);
  useEffect(()=>{mouthElement.current?.style.setProperty('--mouth-open',String(mouth));},[mouth]);
  useEffect(()=>()=>recognition.current?.abort(),[]);
  const en=language==='en-US';
  const t=(pt:string,english:string)=>en?english:pt;
  const listen = () => {
    if (state === "listening") {
      recognition.current?.abort();
      setState("idle");
      return;
    }
    stop();
    const Constructor = recognitionConstructor();
    if (!Constructor) {
      setTyped(true);
      toast.info(
        "Este navegador não oferece reconhecimento de voz. Você pode digitar sua pergunta.",
      );
      return;
    }
    const r = new Constructor();
    recognition.current = r;
    r.lang = language;
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript;
      if (text) void submit(text);
    };
    r.onerror = (e) => {
      setState("idle");
      if (e.error !== "aborted") {
        setTyped(true);
        toast.error(
          e.error === "not-allowed"
            ? "Permita o microfone ou digite sua pergunta."
            : "Não consegui ouvir. Tente novamente.",
        );
      }
    };
    r.onend = () => setState((s) => (s === "listening" ? "idle" : s));
    try {
      r.start();
      setState("listening");
    } catch {
      setState("idle");
      setTyped(true);
    }
  };
  const labels: Record<typeof state, string> = {
    idle: t("Pronta para conversar","Ready to talk"),
    listening: t("Estou ouvindo você","I’m listening"),
    thinking: t("Consultando a base","Checking our knowledge"),
    speaking: t("Respondendo para você","Speaking to you"),
    human:t("Atendente conectado","Receptionist connected"),
  };
  return (
    <>
      <BrandHeader />
      <main className="kiosk">
        <div className="kiosk-top">
          <span className="availability">
            <span className="status-dot" />
            {t('Disponível para atender','Available to help')}
          </span>
          <div className="kiosk-controls">
            <select aria-label={t('Idioma','Language')} value={mode} onChange={e=>setMode(e.target.value==='en-US'?'en-US':e.target.value==='pt-BR'?'pt-BR':'auto')}><option value="auto">{t('Automático','Automatic')}</option><option value="pt-BR">🇧🇷 Português</option><option value="en-US">🇺🇸 English</option></select>
            {state==='speaking'&&<Button variant="outline" onClick={stop}><X/>{t('Interromper fala','Stop speaking')}</Button>}
            <Button
              variant="ghost"
              size="icon"
              title={muted ? "Ativar voz" : "Silenciar voz"}
              aria-label={muted ? "Ativar voz" : "Silenciar voz"}
              onClick={() => {
                setMuted(!muted);
                stop();
                if (state === "speaking") setState("idle");
              }}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Tela cheia"
              aria-label="Tela cheia"
              onClick={() => {
                if (document.fullscreenElement) void document.exitFullscreen();
                else
                  void document.documentElement
                    .requestFullscreen()
                    .catch(() => toast.info("Tela cheia não disponível neste navegador."));
              }}
            >
              <Maximize />
            </Button>
          </div>
        </div>
        <section className="welcome-row">
          <div className="welcome-copy">
            <div className="eyebrow">{t('CONEXÕES QUE TRANSFORMAM','CONNECTIONS THAT TRANSFORM')}</div>
            <h1>
              {t('Olá, eu sou a','Hello, I am')}<br />
              <span>FlowTalk.</span>
            </h1>
            <p>{t('Sua conexão com a T-Systems começa com uma conversa.','Your connection with T-Systems starts with a conversation.')}</p>
            <div className="welcome-divider" />
            <div className="welcome-note">
              <ShieldCheck size={20} className="shrink-0" />
              <span>
                {t('Um atendimento simples, seguro','Simple, secure assistance')}
                <br />{t('e sem precisar se identificar.','without personal information.')}
              </span>
            </div>
          </div>
          <div className="avatar-column">
            <div className={`avatar-stage ${state}`}>
              <img
                src={avatar.url}
                alt="FlowTalk, recepcionista virtual vestindo a camisa magenta da T-Systems"
              />
              <span ref={mouthElement} className="avatar-mouth" /><span className="avatar-blink"/>
            </div>
            <div className="avatar-caption" aria-live="polite">
              <AudioLines size={15} />
              {labels[state]}
            </div>
          </div>
          <div className="conversation">
            <div className="conversation-heading">
              <span>
                <MessageSquare size={15} />
                {t('Nossa conversa','Our conversation')}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Nova conversa"
                title="Nova conversa"
                disabled={state === "thinking"}
                onClick={() => {
                  recognition.current?.abort();reset();
                }}
              >
                <RotateCcw className="size-3" />
              </Button>
            </div>
            <div className="conversation-body" aria-live="polite">
              {result ? (
                <>
                  <div className="chat-speaker">{t('VOCÊ','YOU')}</div>
                  <div className="chat-question">{result.question}</div>
                  <div className="chat-speaker">FLOWTALK</div>
                  <p>{result.answer || t('Um atendente responderá em instantes.','A receptionist will respond shortly.')}</p>
                  {result.answered && (
                    <span className="mt-3 flex items-center gap-1 text-[10px] text-success">
                      <Check size={12} />
                      {t('Resposta da base de conhecimento','Answer from our knowledge base')}
                    </span>
                  )}
                </>
              ) : (
                <>
                  <div className="chat-empty-icon">
                    <MessageSquare size={20} />
                  </div>
                  <h3>{t('Que bom ter você aqui!','It’s great to have you here!')}</h3>
                  <p>
                    {t('Estou por aqui para conversar sobre a T-Systems. O que você gostaria de saber?','I’m here to talk about T-Systems. What would you like to know?')}
                  </p>
                </>
              )}
            </div>
            <div className="conversation-footer">
              <ShieldCheck size={12} />
              {t('Sua privacidade vem em primeiro lugar.','Your privacy comes first.')}
            </div>
          </div>
        </section>
        <div className="mic-area">
          <Button
            className={`mic-button ${state}`}
            disabled={state === "thinking"}
            onClick={listen}
          >
            <Mic />
            {state === "listening"
              ? t(t(t(t(t(t(t(t(t(t("Estou ouvindo…","I’m listening…"),"I’m listening…"),"I’m listening…"),"I’m listening…"),"I’m listening…"),"I’m listening…"),"I’m listening…"),"I’m listening…"),"I’m listening…"),"I’m listening…")
              : state === "thinking"
                ? t(t(t(t(t(t(t(t(t(t("Um instante…","One moment…"),"One moment…"),"One moment…"),"One moment…"),"One moment…"),"One moment…"),"One moment…"),"One moment…"),"One moment…"),"One moment…")
                : t(t(t(t(t(t(t(t(t(t("Toque para falar","Tap to speak"),"Tap to speak"),"Tap to speak"),"Tap to speak"),"Tap to speak"),"Tap to speak"),"Tap to speak"),"Tap to speak"),"Tap to speak"),"Tap to speak")}
          </Button>
          <div className="mic-caption">
            {state === "listening"
              ? t(t(t(t(t(t(t(t(t(t("Pode falar. Estou ouvindo você.","Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening."),"Go ahead. I’m listening.")
              : t(t(t(t(t(t(t(t(t(t("Vamos conversar? Estou pronta para ouvir.","Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen."),"Let’s talk. I’m ready to listen.")}
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="mt-2 text-[10px] text-muted-foreground"
            onClick={() => setTyped(!typed)}
          >
            {typed ? <X /> : <Keyboard />}
            {typed ? t(t(t(t(t(t(t(t(t(t("Fechar teclado","Close keyboard"),"Close keyboard"),"Close keyboard"),"Close keyboard"),"Close keyboard"),"Close keyboard"),"Close keyboard"),"Close keyboard"),"Close keyboard"),"Close keyboard") : t(t(t(t(t(t(t(t(t(t("Prefiro digitar","Type instead"),"Type instead"),"Type instead"),"Type instead"),"Type instead"),"Type instead"),"Type instead"),"Type instead"),"Type instead"),"Type instead")}
          </Button>
          {typed && (
            <form
              className="typed-form"
              onSubmit={(e) => {
                e.preventDefault();
                void submit(question);setQuestion('');setQuestion('');setQuestion('');setQuestion('');setQuestion('');setQuestion('');setQuestion('');setQuestion('');setQuestion('');setQuestion('');
              }}
            >
              <Input
                aria-label="Sua pergunta"
                placeholder={t("O que você gostaria de saber?","What would you like to know?")}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                maxLength={500}
              />
              <Button
                size="icon"
                title="Enviar pergunta"
                aria-label="Enviar pergunta"
                disabled={question.trim().length < 3 || state === "thinking"}
              >
                <Send />
              </Button>
            </form>
          )}
        </div>
        <section className="suggestions">
          <div className="suggestion-label">{t('Por onde você quer começar?','Where would you like to start?')}</div>
          <div className="suggestion-row">
            {[
              { text: t("O que a T-Systems faz?","What does T-Systems do?"), Icon: Building2 },
              { text: t("Onde atua no Brasil?","Where does T-Systems operate in Brazil?"), Icon: Globe2 },
              { text: t("Como trabalhar aqui?","How can I work here?"), Icon: BriefcaseBusiness },
            ].map(({ text, Icon }) => (
              <Button
                key={text}
                className="suggestion-button"
                variant="outline"
                disabled={state === "thinking"}
                onClick={() => void submit(text)}
              >
                <Icon />
                {text}
                <ArrowRight />
              </Button>
            ))}
          </div>
        </section>
      </main>
      <footer className="kiosk-footer">
        <span>
          <ShieldCheck size={13} />
          Não gravamos áudio. Não solicitamos dados pessoais.
        </span>
        <span>
          Feito para conectar pessoas.{" "}
          <strong className="font-medium text-foreground">Powered by T-Systems.</strong>
        </span>
        <span>
          {en?'English (US)':'{en?'English (US)':'{en?'English (US)':'{en?'English (US)':'{en?'English (US)':'{en?'English (US)':'{en?'English (US)':'{en?'English (US)':'{en?'English (US)':'{en?'English (US)':'Português (BR)'}'}'}'}'}'}'}'}'}'}
          <span className="status-dot" />
        </span>
      </footer>
    </>
  );
}
