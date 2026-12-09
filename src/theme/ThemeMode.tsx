import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { CssBaseline, ThemeProvider } from "@mui/material";
import { buildTheme } from "./theme";
import type { ThemeName } from "./tokens";
import { defaultTheme } from "../config";

const KEY = "fpa.theme";
const Ctx = createContext<{ name: ThemeName; setName: (n: ThemeName) => void }>({ name: defaultTheme, setName: () => {} });

function initial(): ThemeName {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "nhs" || v === "baseline") return v;
  } catch {
    /* ignore */
  }
  return defaultTheme;
}

export function ThemeMode({ children }: { children: ReactNode }) {
  const [name, setNameState] = useState<ThemeName>(initial);
  const theme = useMemo(() => buildTheme(name), [name]);
  const setName = (n: ThemeName) => {
    setNameState(n);
    try {
      localStorage.setItem(KEY, n);
    } catch {
      /* ignore */
    }
  };
  return (
    <Ctx.Provider value={{ name, setName }}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </Ctx.Provider>
  );
}

export const useThemeMode = () => useContext(Ctx);
