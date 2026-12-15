import { defineConfig } from "vitest/config";
import path from "node:path";
// Sans base de données : les routes reçoivent un stockage et des quotas en mémoire.
export default defineConfig({
  resolve: { alias: { "@": path.resolve("client/src"), "@shared": path.resolve("shared") } },
  test: {
    include: ["tests/offersLead*.test.ts"],
    maxWorkers: 1, fileParallelism: false, testTimeout: 15000,
    setupFiles: ["tests/setup/recette-network.ts"],
  },
});
