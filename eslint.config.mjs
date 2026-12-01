import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/** State and effects live in hooks (docs/structure.md): components and pages only render. */
const stateInHooks = {
  name: "react",
  importNames: [
    "useState",
    "useReducer",
    "useEffect",
    "useLayoutEffect",
    "useSyncExternalStore",
    "useTransition",
    "useOptimistic",
    "useActionState",
  ],
  message:
    "Keep state and effects in a hook in src/hooks/<feature> (src/hooks/ui for design-system pieces); the component only renders what the hook returns.",
};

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
    "coverage/**",
  ]),
  // Pages keep no state of their own. They may read data through the cached functions in @/actions/public.
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": ["error", { paths: [stateInHooks] }],
    },
  },
  // Components keep their state, and call the API, only through hooks in src/hooks/<feature>.
  {
    files: ["src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [stateInHooks],
          patterns: [
            {
              group: ["@/actions/*", "@/actions/**"],
              message: "Call the API through a hook in src/hooks/<feature> instead of importing a server action.",
            },
          ],
        },
      ],
    },
  },
]);

export default eslintConfig;
