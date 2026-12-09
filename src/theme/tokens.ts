// Colour roles exported from the Figma "Theme" variable collection (file "App").
// Keep the two in sync; components only use roles, never raw hex.

export interface ColourRoles {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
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

/** NHS colour scheme, as Material 3 colour roles. */
export const colours: ColourRoles = {
  primary: "#005eb8",
  onPrimary: "#ffffff",
  primaryContainer: "#ccdff1",
  onPrimaryContainer: "#003087",
  secondary: "#4c6272",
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
  surface: "#f0f4f5",
  onSurface: "#212b32",
  onSurfaceVariant: "#4c6272",
  surfaceContainer: "#ffffff",
  surfaceContainerLow: "#ffffff",
  surfaceContainerHigh: "#e8edee",
  surfaceContainerHighest: "#d8dde0",
  outline: "#768692",
  outlineVariant: "#d8dde0",
};

// Material 3 type scale, set in Noto Sans (matches the Figma "Noto Sans/…" styles).
export const typeScale = {
  displaySmall: { fontSize: 36, lineHeight: "44px", fontWeight: 400 },
  headlineMedium: { fontSize: 28, lineHeight: "36px", fontWeight: 400 },
  headlineSmall: { fontSize: 24, lineHeight: "32px", fontWeight: 400 },
  titleLarge: { fontSize: 22, lineHeight: "28px", fontWeight: 400 },
  titleMedium: { fontSize: 16, lineHeight: "24px", fontWeight: 500 },
  titleSmall: { fontSize: 14, lineHeight: "20px", fontWeight: 500 },
  bodyLarge: { fontSize: 16, lineHeight: "24px", fontWeight: 400 },
  bodyMedium: { fontSize: 14, lineHeight: "20px", fontWeight: 400 },
  bodySmall: { fontSize: 12, lineHeight: "16px", fontWeight: 400 },
  labelLarge: { fontSize: 14, lineHeight: "20px", fontWeight: 500 },
  labelMedium: { fontSize: 12, lineHeight: "16px", fontWeight: 500 },
  labelSmall: { fontSize: 11, lineHeight: "16px", fontWeight: 500 },
} as const;
