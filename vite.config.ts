import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// `--mode web` produces a single self-contained index.html (for a browser demo).
// The default mode is what Tauri bundles into the Windows app.
export default defineConfig(({ mode }) => ({
  plugins: mode === "web" ? [react(), viteSingleFile()] : [react()],
  clearScreen: false,
  server: { port: 1420, strictPort: true },
  envPrefix: ["VITE_", "TAURI_ENV_"],
  build: {
    target: "es2021",
    outDir: mode === "web" ? "dist-web" : "dist",
    sourcemap: false,
  },
}));
