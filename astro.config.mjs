import { execSync } from "node:child_process";
import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

import wix from "@wix/astro";
import wixPages from "@wix/astro-pages";
import wixHostingAdapter from "@wix/astro-wix-hosting-adapter";

// Commit identifier written into every page, to confirm which build Wix serves.
const buildId = (() => {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "unknown";
  }
})();

export default defineConfig({
  integrations: [
    react(),
    // This project consumes Wix APIs but does not define Wix backend extensions.
    // Disabling their dev-server hook avoids a Wix/Vite restart race where
    // `wix:server:start` can run before `wix:model:setup`.
    wix({ backendExtensions: false }),
    wixPages(),
  ],

  server: {
    host: true,
    port: 4321,
  },

  vite: {
    define: { __CIRCLES_BUILD__: JSON.stringify(buildId) },
    plugins: [tailwindcss()],
  },

  adapter: wixHostingAdapter(),

  image: {
    domains: ["static.wixstatic.com"],
  },

  output: "server",
});
