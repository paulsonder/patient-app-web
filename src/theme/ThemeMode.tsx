import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { CssBaseline, ThemeProvider, useMediaQuery } from "@mui/material";
import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { prefixer } from "stylis";
import rtlPlugin from "stylis-plugin-rtl";
import { textDir } from "../i18n";
import { buildTheme } from "./theme";
import { themes, type ThemeName } from "./tokens";

// Right-to-left languages get a style cache that mirrors the CSS (margins,
// padding, left/right positions), so components don't need RTL variants.
const caches = {
  ltr: createCache({ key: "mui" }),
  rtl: createCache({ key: "muirtl", stylisPlugins: [prefixer, rtlPlugin] }),
};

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
  // The language provider re-mounts this tree when the language changes, so reading it here is enough.
  const dir = textDir();
  const theme = useMemo(() => buildTheme(resolved, dir), [resolved, dir]);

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
      <CacheProvider value={caches[dir]}>
        <ThemeProvider theme={theme}>
          <CssBaseline enableColorScheme />
          {children}
        </ThemeProvider>
      </CacheProvider>
    </Ctx.Provider>
  );
}

export const useThemePreference = () => useContext(Ctx);
