// Single flat config for the whole monorepo (apps/wireframe keeps its own prototype config).
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";
import sonarjs from "eslint-plugin-sonarjs";
import nextVitals from "eslint-config-next/core-web-vitals";

const TS_FILES = ["**/*.{ts,tsx,mts,cts}"];
const WEB_FILES = ["apps/web/**/*.{js,jsx,mjs,ts,tsx}"];
const TEST_FILES = ["**/*.test.{ts,tsx}", "**/test/**", "**/e2e/**"];

export default defineConfig([
  globalIgnores([
    "**/node_modules/**",
    "**/dist/**",
    "**/.next/**",
    "**/out/**",
    "**/build/**",
    "**/coverage/**",
    "**/playwright-report/**",
    "**/test-results/**",
    "**/.lighthouseci/**",
    "**/next-env.d.ts",
    "apps/wireframe/**",
    "docs/**",
    "data/**",
    "backlog/**",
    ".claude/**",
    "scripts/**",
  ]),

  // Next.js rules (react, react-hooks, jsx-a11y, @next/next) scoped to the web app
  ...nextVitals
    .filter((config) => !(config.ignores && Object.keys(config).length === 1))
    .map((config) => ({ ...config, files: WEB_FILES })),
  {
    files: WEB_FILES,
    settings: { next: { rootDir: "apps/web" } },
    // Pages Router rule; this app uses the App Router only
    rules: { "@next/next/no-html-link-for-pages": "off" },
  },

  // Type-aware TypeScript rules everywhere
  {
    files: TS_FILES,
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/no-confusing-void-expression": "off",
      "@typescript-eslint/consistent-type-definitions": "off",
      // Hono context values set by middleware (c.get("user")!) make this rule mostly noise
      "@typescript-eslint/no-non-null-assertion": "off",
      // Empty strings (unset env vars, form fields) should fall back with `||`
      "@typescript-eslint/prefer-nullish-coalescing": [
        "error",
        { ignorePrimitives: { string: true } },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
    },
  },

  // Cognitive load / code smells
  {
    files: ["**/*.{js,mjs,ts,tsx}"],
    extends: [sonarjs.configs.recommended],
    rules: {
      "sonarjs/cognitive-complexity": ["error", 15],
      "sonarjs/todo-tag": "warn",
      // Duplicates @typescript-eslint/no-deprecated
      "sonarjs/deprecation": "off",
      "sonarjs/prefer-read-only-props": "off",
    },
  },

  // Tests: relax rules that fight test ergonomics
  {
    files: TEST_FILES,
    rules: {
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/require-await": "off",
      "sonarjs/no-floating-point-equality": "off",
      "sonarjs/no-alphabetical-sort": "off",
      // Playwright fixtures receive a `use` callback that is not a React hook
      "react-hooks/rules-of-hooks": "off",
      "sonarjs/no-hardcoded-passwords": "off",
      "sonarjs/pseudo-random": "off",
      "sonarjs/no-nested-functions": "off",
    },
  },

  // Baseline: violations that existed when the guardrails were introduced (VC-0015). They are
  // reported as warnings so CI stays green; fix them and shrink this list, never add to it.
  {
    files: [
      "apps/api/src/auth/auth.ts",
      "apps/api/src/auth/email.ts",
      "apps/api/src/auth/users.ts",
      "apps/api/src/middleware/auth.ts",
      "apps/api/src/services/prices/calc.ts",
      "apps/api/src/services/prices/index.ts",
      "apps/etl/src/**/*.ts",
      "apps/web/e2e/specs/auth/guards.spec.ts",
      "apps/web/src/app/admin/users/page.tsx",
      "apps/web/src/components/admin/UsersTable.tsx",
      "apps/web/src/components/auth/ConfirmDialog.tsx",
      "apps/web/src/components/auth/LoginForm.tsx",
      "apps/web/src/components/auth/ProfileForm.tsx",
      "apps/web/src/components/auth/test-utils.ts",
      "apps/web/src/components/ui/Notice.tsx",
      "apps/web/src/components/ui/StatCard.tsx",
    ],
    rules: {
      "@typescript-eslint/no-base-to-string": "warn",
      "@typescript-eslint/no-deprecated": "warn",
      "@typescript-eslint/no-misused-promises": "warn",
      "@typescript-eslint/no-unnecessary-condition": "warn",
      "@typescript-eslint/no-unsafe-assignment": "warn",
      "@typescript-eslint/no-unsafe-call": "warn",
      "@typescript-eslint/no-unsafe-member-access": "warn",
      "@typescript-eslint/prefer-nullish-coalescing": "warn",
      "@typescript-eslint/require-await": "warn",
      "@typescript-eslint/unbound-method": "warn",
      "@typescript-eslint/use-unknown-in-catch-callback-variable": "warn",
      "sonarjs/cognitive-complexity": ["warn", 15],
      "sonarjs/different-types-comparison": "warn",
      "sonarjs/function-return-type": "warn",
      "sonarjs/no-alphabetical-sort": "warn",
      "sonarjs/no-misleading-array-reverse": "warn",
      "sonarjs/no-nested-conditional": "warn",
      "sonarjs/no-nested-template-literals": "warn",
      "sonarjs/no-skipped-tests": "warn",
      "sonarjs/single-character-alternation": "warn",
      "sonarjs/super-linear-regex": "warn",
    },
  },

  // Plain JS config files are not part of any tsconfig
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },
]);
