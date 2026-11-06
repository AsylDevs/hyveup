// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    // Edge Functions run on Deno (npm: imports); handler.ts files stay linted and tested with Jest.
    ignores: ["dist/*", "preview/*", "supabase/functions/*/index.ts"],
  },
  {
    rules: {
      // One file per icon keeps the web bundle small; the package root pulls in every Lucide icon.
      "no-restricted-imports": [
        "error",
        {
          paths: [
            { name: "lucide-react-native", message: "Import icons from '@/components/icons'." },
            {
              name: "react-native",
              importNames: ["Text", "TextInput"],
              message: "Import Text and TextInput from '@/components/Text' (caps the system text size).",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/components/Text.tsx"],
    rules: {
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "lucide-react-native", message: "Import icons from '@/components/icons'." }] },
      ],
    },
  },
]);
