import { resolve } from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@cauldron-crew/shared": resolve(import.meta.dirname, "shared/src/index.ts"),
    },
  },
  test: {
    include: ["shared/src/**/*.test.ts", "server/src/**/*.test.ts", "client/src/**/*.test.ts"],
    exclude: ["**/node_modules/**", "**/dist/**", "evals/**"],
    environment: "node",
    passWithNoTests: false,
  },
});
