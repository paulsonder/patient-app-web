import type { ThemeName } from "./theme/tokens";

// Deployment configuration. Everything here can be set per deployment with
// environment variables (see .env.example) — no code changes needed.

export type Provider =
  | { id: string; name: string; description: string; kind: "demo" }
  | {
      id: string;
      name: string;
      description: string;
      kind: "smart";
      iss: string;
      clientId: string;
      scope: string;
    };

const env = import.meta.env;

const DEFAULT_SCOPE = "openid fhirUser launch/patient patient/*.read offline_access";

function smartProvider(
  id: string,
  name: string,
  description: string,
  iss: string | undefined,
  clientId: string | undefined,
  scope?: string,
): Provider | null {
  if (!iss) return null;
  return {
    id,
    name,
    description,
    kind: "smart",
    iss,
    clientId: clientId || "fhir-patient-app",
    scope: scope || DEFAULT_SCOPE,
  };
}

export const providers: Provider[] = [
  env.VITE_ENABLE_DEMO !== "false"
    ? {
        id: "demo",
        name: "Demo District Hospital",
        description: "Synthetic demo patient · works offline",
        kind: "demo" as const,
      }
    : null,
  smartProvider(
    "smart-sandbox",
    "SMART Health IT sandbox",
    "Public test server · pick any test patient",
    env.VITE_SANDBOX_ISS ??
      // Patient standalone launch, public client, patient picker.
      // The /sim/<…>/ segment is the SMART launcher's base64url launch options.
      "https://launch.smarthealthit.org/v/r4/sim/WzMsIiIsIiIsIkFVVE8iLDAsMCwwLCIiLCIiLCIiLCIiLCIiLCIiLCIiLDAsMSwiIl0/fhir",
    env.VITE_SANDBOX_CLIENT_ID,
    env.VITE_SANDBOX_SCOPE,
  ),
  smartProvider(
    "custom",
    env.VITE_PROVIDER_NAME ?? "Your provider",
    env.VITE_PROVIDER_DESCRIPTION ?? "SMART on FHIR",
    env.VITE_PROVIDER_ISS,
    env.VITE_PROVIDER_CLIENT_ID,
    env.VITE_PROVIDER_SCOPE,
  ),
].filter((p): p is Provider => p !== null);

export const defaultTheme: ThemeName = env.VITE_DEFAULT_THEME === "baseline" ? "baseline" : "nhs";

export const appName: string = env.VITE_APP_NAME ?? "Your health record";
