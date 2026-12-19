import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { SANDBOX_ISS } from "./src/sandbox";

/** Fills the colours index.html needs before the app loads (browser bar, dark pre-paint) from src/theme/theme.json. */
function themeInHtml(): Plugin {
  return {
    name: "theme-in-html",
    transformIndexHtml(html) {
      const theme = JSON.parse(readFileSync(new URL("./src/theme/theme.json", import.meta.url), "utf8"));
      return html
        .split("%THEME_LIGHT_SURFACE%").join( theme.color.light.surface.$value)
        .split("%THEME_DARK_SURFACE%").join( theme.color.dark.surface.$value);
    },
  };
}

/** The origin of a configured server address, or nothing if it isn't a valid https address. */
const originOf = (url?: string) => {
  try {
    const u = new URL(url ?? "");
    return u.protocol === "https:" ? u.origin : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Content Security Policy for the built app, as a <meta> tag in index.html.
 * The app may only load its own files, and may only talk to the FHIR servers it's
 * configured for, plus any extra hosts in VITE_CSP_CONNECT (such as a separate
 * sign-in server). Built here, not in vercel.json, because the servers differ per deployment.
 */
function contentSecurityPolicy(env: Record<string, string>): Plugin {
  return {
    name: "content-security-policy",
    apply: "build",
    enforce: "post",
    transformIndexHtml(html) {
      // Allow the one inline script (the dark-mode pre-paint) by its hash, and nothing else inline.
      const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
        .map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
      const extra = (env.VITE_CSP_CONNECT ?? "").split(/\s+/).map(originOf);
      const connect = new Set(["'self'", ...[env.VITE_SANDBOX_ISS ?? SANDBOX_ISS, env.VITE_PROVIDER_ISS, ...extra].map(originOf).filter(Boolean)]);
      const policy = [
        "default-src 'self'",
        `script-src 'self' ${hashes.join(" ")}`,
        "style-src 'self' 'unsafe-inline'", // MUI adds its styles at runtime
        "img-src 'self' data: blob:",
        "font-src 'self'",
        `connect-src ${[...connect].join(" ")}`,
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'self'",
        "upgrade-insecure-requests",
      ].join("; ");
      return html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`);
    },
  };
}

/**
 * The version shown in Settings → About. It comes from package.json, so it changes when
 * the version is bumped for a release. Production builds show just the version; preview
 * and local builds add the commit, so you can tell which build you're looking at.
 */
function appVersion(): string {
  const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));
  if (process.env.VERCEL_ENV === "production") return version;
  let commit = process.env.VERCEL_GIT_COMMIT_SHA;
  if (!commit) {
    try {
      commit = execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim();
    } catch {
      commit = undefined;
    }
  }
  return commit ? `${version} · ${commit.slice(0, 7)}` : version;
}

export default defineConfig(({ mode }) => ({
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  plugins: [react(), themeInHtml(), contentSecurityPolicy(loadEnv(mode, process.cwd(), "VITE_"))],
  build: {
    chunkSizeWarningLimit: 900,
  },
}));
