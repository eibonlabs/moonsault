import js from "@eslint/js";
import globals from "globals";
import { defineConfig } from "eslint/config";

export default defineConfig([
  {
    ignores: [
      "public/**",
      "backups/**",
      "src/apps/**",
      "**/assets/lib/**",
      "**/marked.esm.js",
    ],
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    plugins: {
      js,
    },
    extends: ["js/recommended"],
    rules: {
      // allow intentionally unused arguments whose names start with _
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        ...globals.browser,
        ...globals.node,
        moonsault: "readonly",
      },
    },
  },
]);
