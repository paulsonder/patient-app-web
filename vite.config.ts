import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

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

export default defineConfig({
  plugins: [react(), themeInHtml()],
  build: {
    chunkSizeWarningLimit: 900,
  },
});
