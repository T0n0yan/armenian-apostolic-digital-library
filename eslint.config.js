import tsParser from "@typescript-eslint/parser";
import reactHooks from "eslint-plugin-react-hooks";

// Միայն React hooks-ի երկու կանոնը, միայն զգուշացում (warn). check.sh-ը դրանցից չի կարմրում (տիրոջ որոշում, 2026-12-13)։
export default [
  { ignores: ["build/**", ".react-router/**", "node_modules/**", "services/**", "public/**"] },
  {
    files: ["app/**/*.{ts,tsx}"],
    languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
    // prayer-layout-editor.tsx-ում կա `eslint-disable … jsx-a11y/no-autofocus` մեկնաբանություն. այդ plugin-ը չենք միացնում,
    // ուստի կանոնի անունը գրանցված է դատարկ, որ ESLint-ը «կանոն չկա» սխալ չտա։
    plugins: { "react-hooks": reactHooks, "jsx-a11y": { rules: { "no-autofocus": { create: () => ({}) } } } },
    linterOptions: { reportUnusedDisableDirectives: "off" },
    rules: {
      "react-hooks/rules-of-hooks": "warn",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
];

// Ինչ է անում այս ֆայլը. ESLint-ի կարգավորումը. app/ թղթապանակի React կոմպոնենտներում ստուգում է hooks-ի կանոնները
// (useEffect-ի կախվածություններ, hooks-ը միայն կոմպոնենտի վերևում)։ Կանչում են `pnpm lint:hooks`-ը և scripts/check.sh-ը։
