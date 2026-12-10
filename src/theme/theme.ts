import { createTheme } from "@mui/material/styles";
import { getLocale } from "../i18n";
import { themes, typeScale, type ColourRoles, type ThemeName } from "./tokens";

// Chinese, Japanese and Korean share characters that each draws differently,
// so the fonts for the current language go first.
const CJK = {
  zh: ['"PingFang SC"', '"Hiragino Sans GB"', '"Microsoft YaHei"', '"Noto Sans SC"', '"Noto Sans CJK SC"'],
  ja: ['"Hiragino Sans"', '"Hiragino Kaku Gothic ProN"', '"Yu Gothic UI"', "Meiryo", '"Noto Sans JP"', '"Noto Sans CJK JP"'],
  ko: ['"Apple SD Gothic Neo"', '"Malgun Gothic"', '"Noto Sans KR"', '"Noto Sans CJK KR"'],
};

function fontStack() {
  const l = getLocale();
  const first = l === "ja" || l === "ko" ? CJK[l] : [];
  const rest = [CJK.zh, CJK.ja, CJK.ko].filter((f) => f !== first).flat();
  return ['"Noto Sans"', ...first, ...rest, '"Noto Sans Arabic"', '"Noto Sans Bengali"', "Arial", "sans-serif"].join(", ");
}

declare module "@mui/material/styles" {
  interface Theme {
    roles: ColourRoles;
  }
  interface ThemeOptions {
    roles?: ColourRoles;
  }
}

export function buildTheme(mode: ThemeName, direction: "ltr" | "rtl" = "ltr") {
  const c = themes[mode];
  // Hover tint for filled buttons: darker on light, lighter on dark.
  const hover = mode === "dark" ? "brightness(1.15)" : "brightness(0.95)";
  return createTheme({
    direction,
    roles: c,
    palette: {
      mode,
      primary: { main: c.primary, contrastText: c.onPrimary },
      secondary: { main: c.secondary, contrastText: c.onSecondary },
      error: { main: c.error },
      background: { default: c.surface, paper: c.surfaceContainerLow },
      text: { primary: c.onSurface, secondary: c.onSurfaceVariant },
      divider: c.outlineVariant,
    },
    shape: { borderRadius: 4 },
    typography: {
      fontFamily: fontStack(),
      h1: typeScale.headlineMedium,
      h2: typeScale.headlineSmall,
      h3: typeScale.titleLarge,
      h4: typeScale.titleMedium,
      h5: typeScale.titleSmall,
      subtitle1: typeScale.bodyLarge,
      subtitle2: typeScale.labelLarge,
      body1: typeScale.bodyLarge,
      body2: typeScale.bodyMedium,
      caption: typeScale.bodySmall,
      overline: { ...typeScale.labelMedium, textTransform: "none", letterSpacing: 0 },
      button: { ...typeScale.labelLarge, textTransform: "none" },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: { backgroundColor: c.surface },
          // Material 3 list dividers: a 1px outline-variant line between adjacent list rows.
          // M3 inset divider: starts where the row's text starts (after any leading icon), runs to the end.
          ".list-row": { position: "relative" },
          ".list-row + .list-row::before": { content: '""', position: "absolute", top: 0, right: 0, left: "var(--divider-inset, 0px)", borderTop: `1px solid ${c.outlineVariant}`, pointerEvents: "none" },
        },
      },
      MuiMenu: {
        styleOverrides: { paper: { backgroundColor: c.surfaceContainerHigh, color: c.onSurface } },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: { root: { backgroundImage: "none" } },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 999, paddingInline: 16, minHeight: 40 },
          containedSecondary: {
            backgroundColor: c.secondaryContainer,
            color: c.onSecondaryContainer,
            "&:hover": { backgroundColor: c.secondaryContainer, filter: hover },
          },
          containedPrimary: {
            backgroundColor: c.primaryButton,
            color: c.onPrimaryButton,
            "&:hover": { backgroundColor: c.primaryButton, filter: mode === "dark" ? "brightness(1.1)" : "brightness(0.92)" },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 8, height: 24, fontSize: 12, fontWeight: 500 },
          label: { paddingInline: 8 },
          // Filter chips (clickable) use the full M3 size: 32px, Label Large, 16px side padding.
          clickable: { height: 32, fontSize: 14, lineHeight: "20px", letterSpacing: 0.1, "& .MuiChip-label": { paddingInline: 16 } },
          // Unselected filter chips: the theme outline (3:1 or more against the page), not MUI's default grey.
          outlined: { borderColor: c.outline, color: c.onSurface },
        },
      },
      MuiListItemButton: {
        styleOverrides: { root: { paddingTop: 12, paddingBottom: 12 } },
      },
      MuiBottomNavigation: {
        styleOverrides: { root: { backgroundColor: c.surfaceContainer, height: 80 } },
      },
    },
  });
}
