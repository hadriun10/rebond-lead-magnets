import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

// Test OCEAN (Big Five) : calcul, routes sur un stockage en mémoire, écrans et SEO, sans base ni IA.
export default defineConfig({
  plugins: [react()],
  resolve: { alias: {
    "@": path.resolve(import.meta.dirname, "../client/src"),
    "@shared": path.resolve(import.meta.dirname, "../shared"),
    "@assets": path.resolve(import.meta.dirname, "../client/src/assets"),
  } },
  test: {
    include: ["tests/ocean*.test.{ts,tsx}"],
    maxWorkers: 1, fileParallelism: false, testTimeout: 15000,
  },
});
