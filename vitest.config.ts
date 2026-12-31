import { defineConfig } from "vitest/config";
import path from "node:path";
export default defineConfig({
  resolve: { preserveSymlinks: true, alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/server-only.ts") } },
  test: { include: ["tests/**/*.test.ts"], testTimeout: 20000, hookTimeout: 30000, pool: "forks", maxWorkers: 1, minWorkers: 1 },
});
