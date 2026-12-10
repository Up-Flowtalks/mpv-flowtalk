import { useCallback, useEffect, useState } from "react";

/** Tema efetivamente aplicado na página. */
export type Theme = "light" | "dark";

/** Chave do localStorage com a escolha do usuário (ausente = seguir o sistema). */
export const THEME_STORAGE_KEY = "flowtalk-theme";

/** Lê a escolha salva; qualquer valor desconhecido conta como "seguir o sistema". */
export function parseStoredTheme(value: string | null | undefined): Theme | null {
  return value === "light" || value === "dark" ? value : null;
}

/** Escolha salva vence; sem escolha, segue o tema do sistema operacional. */
export function resolveTheme(stored: Theme | null, systemPrefersDark: boolean): Theme {
  return stored ?? (systemPrefersDark ? "dark" : "light");
}

/**
 * Script executado no <head> antes da pintura, para não piscar o tema claro
 * quando o usuário prefere o escuro. Precisa ser autocontido (sem imports).
 */
export const themeInitScript = `(function(){try{var s=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});var d=s==="dark"||(s!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
}

function readStored(): Theme | null {
  try {
    return parseStoredTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Estado do tema com persistência local e acompanhamento do tema do sistema. */
export function useTheme() {
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => {
      const next = resolveTheme(readStored(), media.matches);
      applyTheme(next);
      setThemeState(next);
    };
    sync();
    // Sem escolha salva, acompanha a troca de tema do sistema em tempo real.
    media.addEventListener("change", sync);
    // Mantém várias abas (quiosque + painel) em sincronia.
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) sync();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", sync);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const setTheme = useCallback((next: Theme) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Sem localStorage (modo privado restrito): aplica só nesta visita.
    }
    applyTheme(next);
    setThemeState(next);
  }, []);

  const toggle = useCallback(
    () => setTheme(theme === "dark" ? "light" : "dark"),
    [theme, setTheme],
  );

  return { theme, setTheme, toggle };
}
