import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "./theme";

/** Botão de alternar entre modo claro e escuro; a escolha fica salva no navegador. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const label = dark ? "Ativar modo claro" : "Ativar modo escuro";
  return (
    <Button
      variant="ghost"
      size="icon"
      className="theme-toggle"
      title={label}
      aria-label={label}
      aria-pressed={dark}
      onClick={toggle}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}
