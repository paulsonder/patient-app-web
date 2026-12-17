// Colour roles. The values live in theme.json (W3C Design Tokens), matching the Figma "Theme"
// variable collection; components only use roles, never raw hex.
import themeFile from "./theme.json";
import rules from "./contrast-rules.json";

export interface ColourRoles {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  errorContainer: string;
  onErrorContainer: string;
  successContainer: string;
  onSuccessContainer: string;
  primaryButton: string;
  onPrimaryButton: string;
  surface: string;
  onSurface: string;
  onSurfaceVariant: string;
  surfaceContainer: string;
  surfaceContainerLow: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  outline: string;
  outlineVariant: string;
}

export type ThemeName = "light" | "dark";
export const roleNames = [
  "primary", "onPrimary", "primaryContainer", "onPrimaryContainer", "secondary", "onSecondary", "secondaryContainer", "onSecondaryContainer",
  "tertiaryContainer", "onTertiaryContainer", "error", "errorContainer", "onErrorContainer", "successContainer", "onSuccessContainer",
  "primaryButton", "onPrimaryButton", "surface", "onSurface", "onSurfaceVariant", "surfaceContainer", "surfaceContainerLow",
  "surfaceContainerHigh", "surfaceContainerHighest", "outline", "outlineVariant",
] as const satisfies readonly (keyof ColourRoles)[];

/** A theme file (src/theme/theme.json) in the W3C Design Tokens format. */
export interface ThemeFile {
  $description?: string;
  color: {
    $type?: "color";
    light: Record<string, { $value: string }>;
    dark: Record<string, { $value: string }>;
    avatar: Record<ThemeName, Record<string, { background: { $value: string }; text: { $value: string } }>>;
  };
}

const HEX = /^#[0-9a-f]{6}$/i;

/** Reads a theme file into colour roles and avatar colours; throws a readable error if a colour is missing or malformed. */
export function readTheme(file: ThemeFile) {
  const roles = (t: ThemeName): ColourRoles => {
    const out = {} as ColourRoles;
    for (const name of roleNames) {
      const v = file.color?.[t]?.[name]?.$value;
      if (!v || !HEX.test(v)) throw new Error(`theme.json: color.${t}.${name} must be a colour like "#005eb8" (got ${JSON.stringify(v)})`);
      out[name] = v.toLowerCase();
    }
    return out;
  };
  const avatars = (t: ThemeName) => Object.entries(file.color?.avatar?.[t] ?? {}).map(([name, a]) => {
    const pair = [a?.background?.$value, a?.text?.$value] as const;
    if (!pair.every((v) => v && HEX.test(v))) throw new Error(`theme.json: color.avatar.${t}.${name} needs a background and a text colour`);
    return [pair[0]!.toLowerCase(), pair[1]!.toLowerCase()] as const;
  });
  const result = { themes: { light: roles("light"), dark: roles("dark") }, avatarColours: { light: avatars("light"), dark: avatars("dark") } };
  if (!result.avatarColours.light.length || result.avatarColours.light.length !== result.avatarColours.dark.length) throw new Error("theme.json: give the same avatar colours (at least one) for light and dark");
  return result;
}

/**
 * The two themes, as Material 3 colour roles, and the avatar colours (people on an account, in list
 * order; a seventh person starts again). All colours come from src/theme/theme.json; every pairing
 * must pass src/theme/contrast-rules.json (`npm run contrast`, and the test suite).
 */
export const { themes, avatarColours } = readTheme(themeFile as ThemeFile);

/** Accessibility rules every theme must pass, shared with the generator and any theme-editing tool. */
export const contrastRules = rules as unknown as {
  text: { minimum: number; pairs: [keyof ColourRoles, keyof ColourRoles][] };
  nonText: { minimum: number; pairs: [keyof ColourRoles, keyof ColourRoles][] };
  avatar: { minimum: number; distinctFrom: (keyof ColourRoles)[] };
};

/** Text/background pairs that need 4.5:1 (kept for existing callers). */
export const contrastPairs = contrastRules.text.pairs;

// Material 3 type scale, set in Noto Sans (matches the Figma "Noto Sans/…" styles).
// Headings (page, sheet and dialog titles) are Medium so they lead the Medium card titles below them.
export const typeScale = {
  displaySmall: { fontSize: 36, lineHeight: "44px", fontWeight: 400 },
  headlineMedium: { fontSize: 28, lineHeight: "36px", fontWeight: 500 },
  headlineSmall: { fontSize: 24, lineHeight: "32px", fontWeight: 500 },
  titleLarge: { fontSize: 22, lineHeight: "28px", fontWeight: 500 },
  titleMedium: { fontSize: 16, lineHeight: "24px", fontWeight: 500 },
  titleSmall: { fontSize: 14, lineHeight: "20px", fontWeight: 500 },
  bodyLarge: { fontSize: 16, lineHeight: "24px", fontWeight: 400 },
  bodyMedium: { fontSize: 14, lineHeight: "20px", fontWeight: 400 },
  bodySmall: { fontSize: 12, lineHeight: "16px", fontWeight: 400 },
  labelLarge: { fontSize: 14, lineHeight: "20px", fontWeight: 500 },
  labelMedium: { fontSize: 12, lineHeight: "16px", fontWeight: 500 },
  labelSmall: { fontSize: 11, lineHeight: "16px", fontWeight: 500 },
} as const;
