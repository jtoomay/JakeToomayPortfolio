import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Playwright output and the per-flavour e2e builds.
    "test-results/**",
    "playwright-report/**",
    "blob-report/**",
    "playwright/.cache/**",
    "e2e/.auth/**",
    ".next-e2e-*/**",
    // Vitest coverage reports.
    "coverage/**",
    // Claude Code worktrees are separate checkouts with their own builds.
    ".claude/**",
  ]),
]);

export default eslintConfig;
