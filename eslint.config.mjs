import { FlatCompat } from "@eslint/eslintrc";

/**
 * ESLint flat config for Next.js 16 + React 19.
 *
 * `eslint-config-next` already wires up `eslint-plugin-react` and
 * `eslint-plugin-react-hooks` for us — including the critical
 * `react-hooks/exhaustive-deps` rule that catches stale useEffect
 * closures (a common source of hard-to-debug bugs).
 *
 * We keep the config minimal on purpose: relying on next's opinionated
 * preset instead of assembling our own keeps rules aligned with framework
 * conventions as Next.js evolves.
 */
const compat = new FlatCompat({
  baseDirectory: import.meta.dirname,
});

export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    // Ignore generated files and third-party code we don't control
    ignores: [
      "node_modules/**",
      ".next/**",
      "dist/**",
      "build/**",
      "out/**",
      "app/public/**",
    ],
  },
  {
    rules: {
      // Bump react-hooks/exhaustive-deps to an error so a bad useEffect
      // dependency list can't sneak into main. This is the reason we're
      // installing ESLint at all in this audit — catches real bugs.
      "react-hooks/exhaustive-deps": "error",
      "react-hooks/rules-of-hooks": "error",
      // Unescaped apostrophes in French strings ("s'affiche") render fine
      // in the browser — keep as a warning so it's visible but not blocking.
      "react/no-unescaped-entities": "warn",
      // Auto-removable by `eslint --fix`. Underscore-prefixed args are
      // explicitly tolerated for "I know it's unused" cases.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          ignoreRestSiblings: true,
        },
      ],
      // Demoted to warning: the integrated code (auth, users, roles) has
      // zero `any` already. Most violations are in mock pages waiting for
      // backend integration — they'll be rewritten then. Re-enable as
      // error after each mock page is wired to its real endpoint.
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    // Shadcn/ui primitives are vendored from a third-party preset and
    // already battle-tested upstream. We don't want to maintain their
    // hook deps locally, so we downgrade the rule to warning here.
    files: [
      "components/ui/**/*.{ts,tsx}",
      "components/ui/*.{ts,tsx}",
      "components/layout/sidebar/app-sidebar.tsx",
      "hooks/use-file-upload.ts",
      "hooks/use-toast.ts",
    ],
    rules: {
      "react-hooks/exhaustive-deps": "warn",
      "react/no-children-prop": "warn",
    },
  },
  {
    // Mock pages are waiting for their backend integration. Hook bug
    // hunting in code that will be replaced wastes time — keep it as a
    // warning so it's visible but doesn't block CI.
    files: [
      "app/dashboard/(auth)/admin-automations/**",
      "app/dashboard/(auth)/admin-community/**",
      "app/dashboard/(auth)/admin-credits/**",
      "app/dashboard/(auth)/admin-formation/**",
      "app/dashboard/(auth)/admin-ideas/**",
      "app/dashboard/(auth)/admin-invoices/**",
      "app/dashboard/(auth)/admin-plans/**",
      "app/dashboard/(auth)/admin-settings/**",
      "app/dashboard/(auth)/admin-storage/**",
      "app/dashboard/(auth)/admin-subscriptions/**",
      "app/dashboard/(auth)/admin-support/**",
      "app/dashboard/(auth)/dashboard-v*/**",
      "app/dashboard/(auth)/ia-agent/**",
      "app/dashboard/(auth)/llm-clients/**",
      "app/dashboard/(auth)/llm-manager/**",
      "app/dashboard/(auth)/promo-codes/**",
      "app/dashboard/(auth)/speech-to-text/**",
      "app/dashboard/(auth)/kanban/**",
      "app/dashboard/(auth)/ai-chat/**",
      "app/dashboard/(auth)/email/**",
      "app/dashboard/(auth)/file-manager/**",
    ],
    rules: {
      "react-hooks/exhaustive-deps": "warn",
    },
  },
];
