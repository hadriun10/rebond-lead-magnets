import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Diagnostic de recherche d'emploi : calcul pur, routes sur un stockage en mémoire et écran d'introduction, sans base.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: {
    "@": path.resolve("client/src"), "@shared": path.resolve("shared"), "@assets": path.resolve("client/src/assets"),
  } },
  test: {
    include: ["tests/diagnosticLead*.test.{ts,tsx}"],
    maxWorkers: 1, fileParallelism: false, testTimeout: 15000,
  },
});
