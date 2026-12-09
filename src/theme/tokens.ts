// Colour roles exported from the Figma "Theme" variable collection
// (file "App", page "Version 2 – Refresh (M3)"). Keep the two in sync.
// Add a new brand by adding a mode here; components only use roles.

export type ThemeName = "baseline" | "nhs";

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

export const themes: Record<ThemeName, { label: string; colours: ColourRoles }> = {
  baseline: {
    label: "Material 3 baseline",
    colours: {
      primary: "#6750a4",
      onPrimary: "#ffffff",
      primaryContainer: "#eaddff",
      onPrimaryContainer: "#4f378a",
      secondary: "#625b71",
      secondaryContainer: "#e8def8",
      onSecondaryContainer: "#4a4459",
      tertiaryContainer: "#ffd8e4",
      onTertiaryContainer: "#633b48",
      error: "#b3261e",
      errorContainer: "#f9dedc",
      onErrorContainer: "#852221",
      successContainer: "#e8def8",
      onSuccessContainer: "#4a4459",
      primaryButton: "#6750a4",
      surface: "#fef7ff",
      onSurface: "#1d1b20",
      onSurfaceVariant: "#49454f",
      surfaceContainer: "#f3edf7",
      surfaceContainerLow: "#f7f2fa",
      surfaceContainerHigh: "#ece6f0",
      surfaceContainerHighest: "#e6e0e9",
      outline: "#79747e",
      outlineVariant: "#cac4d0",
    },
  },
  nhs: {
    label: "NHS",
    colours: {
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
    },
  },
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
