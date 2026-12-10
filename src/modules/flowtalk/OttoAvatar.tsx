import { useEffect, useMemo, useRef } from "react";
import ottoSvg from "@/assets/otto.svg?raw";

/** Visemas disponíveis no SVG (grupos #mouth-*). */
export type Viseme = "rest" | "mbp" | "a" | "e" | "o" | "u";
const VISEMES: Viseme[] = ["rest", "mbp", "a", "e", "o", "u"];

/**
 * Converte o volume da fala (0..1, vindo do AnalyserNode em useKioskSession)
 * em um visema. Alterna A/O e E/U para a boca não parecer mecânica.
 */
export function visemeFor(level: number, speaking: boolean, tick: number): Viseme {
  if (!speaking) return "rest";
  if (level < 0.08) return "mbp";
  if (level < 0.25) return tick % 2 ? "u" : "e";
  if (level < 0.5) return tick % 3 ? "e" : "o";
  return tick % 2 ? "a" : "o";
}

type Props = { mouth: number; speaking: boolean; className?: string };

/** Otto: avatar 2D vetorial com lip sync por visemas e piscar automático. */
export function OttoAvatar({ mouth, speaking, className }: Props) {
  const root = useRef<HTMLDivElement | null>(null);
  const tick = useRef(0);
  const last = useRef<Viseme | null>(null);
  const markup = useMemo(() => ({ __html: ottoSvg }), []);

  // Troca de boca conforme o volume do áudio.
  useEffect(() => {
    tick.current++;
    const next = visemeFor(mouth, speaking, Math.floor(tick.current / 4));
    if (next === last.current || !root.current) return;
    last.current = next;
    for (const v of VISEMES) {
      const g = root.current.querySelector<SVGGElement>(`#mouth-${v}`);
      if (g) g.style.display = v === next ? "inline" : "none";
    }
  }, [mouth, speaking]);

  // Piscar a cada 2,5 a 5,5 s.
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const blink = () => {
      const open = root.current?.querySelector<SVGGElement>("#eyes-open");
      const closed = root.current?.querySelector<SVGGElement>("#eyes-closed");
      if (open && closed) {
        open.style.display = "none";
        closed.style.display = "inline";
        window.setTimeout(() => {
          open.style.display = "inline";
          closed.style.display = "none";
        }, 130);
      }
      timer = window.setTimeout(blink, 2500 + Math.random() * 3000);
    };
    timer = window.setTimeout(blink, 2000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div
      ref={root}
      className={className}
      role="img"
      aria-label="Otto, recepcionista virtual da T-Systems vestindo camisa polo magenta"
      dangerouslySetInnerHTML={markup}
    />
  );
}
