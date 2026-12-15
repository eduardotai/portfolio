import { defineConfig } from "vite";
import { renderApp } from "./src/render.ts";

// The page is rendered to static HTML at build time; main.ts only adds interactivity.
export default defineConfig({
  plugins: [{ name: "prerender", transformIndexHtml: (html) => html.replace("<!--app-->", renderApp()) }],
  build: { outDir: "dist", assetsInlineLimit: 0 },
});
