import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CssBaseline, ThemeProvider, useMediaQuery } from "@mui/material";
import { buildTheme } from "./theme";
import { themes, type ThemeName } from "./tokens";

/** What the person chose in Settings: follow the device, or a fixed theme. */
export type ThemePreference = "system" | ThemeName;

const KEY = "patient-app.theme";
// Light is the default until the person chooses otherwise.
const DEFAULT: ThemePreference = "light";

function saved(): ThemePreference {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "system" || v === "light" || v === "dark") return v;
  } catch {
    /* storage unavailable */
  }
  return DEFAULT;
}

const Ctx = createContext<{ preference: ThemePreference; resolved: ThemeName; setPreference: (p: ThemePreference) => void }>({
  preference: DEFAULT,
  resolved: "light",
  setPreference: () => {},
});

export function ThemeMode({ children }: { children: ReactNode }) {
  const [preference, setState] = useState<ThemePreference>(saved);
  const systemDark = useMediaQuery("(prefers-color-scheme: dark)", { noSsr: true });
  const resolved: ThemeName = preference === "system" ? (systemDark ? "dark" : "light") : preference;
  const theme = useMemo(() => buildTheme(resolved), [resolved]);

  const setPreference = useCallback((p: ThemePreference) => {
    try {
      localStorage.setItem(KEY, p);
    } catch {
      /* ignore */
    }
    setState(p);
  }, []);

  // Browser chrome (address bar on phones) follows the page background.
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themes[resolved].surface);
    document.documentElement.style.background = themes[resolved].surface;
  }, [resolved]);

  return (
    <Ctx.Provider value={{ preference, resolved, setPreference }}>
      <ThemeProvider theme={theme}>
        <CssBaseline enableColorScheme />
        {children}
      </ThemeProvider>
    </Ctx.Provider>
  );
}

export const useThemePreference = () => useContext(Ctx);
