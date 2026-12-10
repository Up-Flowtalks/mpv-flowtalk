import { describe, expect, it } from "vitest";
import { parseStoredTheme, resolveTheme, themeInitScript, THEME_STORAGE_KEY } from "./theme";

describe("tema", () => {
  it("aceita só light/dark como escolha salva", () => {
    expect(parseStoredTheme("dark")).toBe("dark");
    expect(parseStoredTheme("light")).toBe("light");
    expect(parseStoredTheme("system")).toBeNull();
    expect(parseStoredTheme(null)).toBeNull();
  });

  it("escolha salva vence o tema do sistema", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("sem escolha salva, segue o sistema", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });

  it("script inicial lê a mesma chave do localStorage", () => {
    expect(themeInitScript).toContain(THEME_STORAGE_KEY);
    expect(() => new Function(themeInitScript)).not.toThrow();
  });
});
