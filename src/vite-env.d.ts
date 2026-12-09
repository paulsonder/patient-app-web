/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_APP_NAME?: string;
  readonly VITE_DEFAULT_THEME?: "baseline" | "nhs";
  readonly VITE_ENABLE_DEMO?: string;
  readonly VITE_SANDBOX_ISS?: string;
  readonly VITE_SANDBOX_CLIENT_ID?: string;
  readonly VITE_SANDBOX_SCOPE?: string;
  readonly VITE_PROVIDER_NAME?: string;
  readonly VITE_PROVIDER_DESCRIPTION?: string;
  readonly VITE_PROVIDER_ISS?: string;
  readonly VITE_PROVIDER_CLIENT_ID?: string;
  readonly VITE_PROVIDER_SCOPE?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
