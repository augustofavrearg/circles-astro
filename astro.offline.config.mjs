import { execSync } from "node:child_process";
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// Versioned offline profile: fixtures only, without the Wix-managed runtime.
// Commit identifier written into every page, to confirm which build Wix serves.
const buildId = (() => {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
})();

export default defineConfig({
  integrations: [react()],
  devToolbar: { enabled: false },
  output: "server",
  vite: { define: { __CIRCLES_BUILD__: JSON.stringify(buildId) }, plugins: [tailwindcss()] },
});
