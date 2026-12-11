// Colour roles exported from the Figma "Theme" variable collection (file "App").
// Keep the two in sync; components only use roles, never raw hex.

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

/**
 * The two themes, as Material 3 colour roles. Every text role meets WCAG AA
 * (4.5:1) on the surfaces it is used on, in both themes; run
 * `npm run contrast` to check after changing a value.
 */
export const themes: Record<ThemeName, ColourRoles> = {
  light: {
    primary: "#005eb8",
    onPrimary: "#ffffff",
    primaryContainer: "#ccdff1",
    onPrimaryContainer: "#003087",
    secondary: "#4c6272",
    onSecondary: "#ffffff",
    secondaryContainer: "#ccdff1",
    onSecondaryContainer: "#003087",
    tertiaryContainer: "#fff1d2",
    onTertiaryContainer: "#664a0b",
    error: "#d5281b",
    errorContainer: "#f7d4d1",
    onErrorContainer: "#801810",
    successContainer: "#cce5d8",
    onSuccessContainer: "#004c23",
    primaryButton: "#007f3b",
    onPrimaryButton: "#ffffff",
    surface: "#f0f4f5",
    onSurface: "#212b32",
    onSurfaceVariant: "#4c6272",
    surfaceContainer: "#ffffff",
    surfaceContainerLow: "#ffffff",
    surfaceContainerHigh: "#e8edee",
    surfaceContainerHighest: "#d8dde0",
    outline: "#768692",
    outlineVariant: "#d8dde0",
  },
  // Dark: light tints of the same hues on blue-grey surfaces. The green
  // call-to-action keeps white text (5.1:1) so it reads the same in both.
  dark: {
    primary: "#9ccaff",
    onPrimary: "#00315f",
    primaryContainer: "#173e66",
    onPrimaryContainer: "#d3e5ff",
    secondary: "#b0c6d6",
    onSecondary: "#1b3442",
    secondaryContainer: "#1f3b58",
    onSecondaryContainer: "#d3e5ff",
    tertiaryContainer: "#4d3a0c",
    onTertiaryContainer: "#ffe08c",
    error: "#ffb4ab",
    errorContainer: "#6b1d16",
    onErrorContainer: "#ffdad5",
    successContainer: "#123f27",
    onSuccessContainer: "#b2ecc8",
    primaryButton: "#007f3b",
    onPrimaryButton: "#ffffff",
    surface: "#0f1417",
    onSurface: "#e2e7ea",
    onSurfaceVariant: "#b3c0c9",
    surfaceContainer: "#1a2125",
    surfaceContainerLow: "#1a2125",
    surfaceContainerHigh: "#263036",
    surfaceContainerHighest: "#323d44",
    outline: "#8a99a4",
    outlineVariant: "#3a464e",
  },
};

/**
 * Avatar colours for the people on an account, in list order (you first). Their own hues
 * (violet, teal, magenta, orange, lime, indigo), kept away from the theme's blue, amber, green and
 * red so an avatar never looks like a card, status or button. Each pair is [background, initials];
 * initials meet 7:1 in both themes. Six people get six different colours; a seventh starts again.
 */
export const avatarColours: Record<ThemeName, readonly (readonly [string, string])[]> = {
  light: [
    ["#e9ddff", "#4a2a8a"], // violet
    ["#c8ece9", "#00504b"], // teal
    ["#fbd7ec", "#7a1d58"], // magenta
    ["#ffdcc6", "#7a3300"], // orange
    ["#e2eebb", "#3c4a00"], // lime
    ["#dde0ff", "#2f3b8f"], // indigo
  ],
  dark: [
    ["#4a3580", "#eadcff"],
    ["#0f4f4b", "#b8efe9"],
    ["#6b2453", "#ffd8ee"],
    ["#6e3510", "#ffdbc8"],
    ["#3d4a0d", "#dcef9e"],
    ["#313d85", "#dee0ff"],
  ],
};

/** Text/background pairs checked by `npm run contrast` (text roles need 4.5:1). */
export const contrastPairs: [keyof ColourRoles, keyof ColourRoles][] = [
  ["onSurface", "surface"], ["onSurface", "surfaceContainerLow"], ["onSurface", "surfaceContainerHigh"],
  ["onSurfaceVariant", "surface"], ["onSurfaceVariant", "surfaceContainerLow"], ["onSurfaceVariant", "surfaceContainerHigh"],
  ["onSurfaceVariant", "surfaceContainerHighest"], ["onSurfaceVariant", "secondaryContainer"],
  ["onPrimaryContainer", "primaryContainer"], ["onSecondaryContainer", "secondaryContainer"], ["onTertiaryContainer", "tertiaryContainer"],
  ["onErrorContainer", "errorContainer"], ["onSuccessContainer", "successContainer"],
  ["primary", "surface"], ["primary", "surfaceContainerLow"], ["error", "surfaceContainerLow"],
  ["onPrimary", "primary"], ["primary", "secondaryContainer"], ["onSecondary", "secondary"], ["onPrimaryButton", "primaryButton"],
];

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
