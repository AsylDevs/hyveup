// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/*", "preview/*"],
  },
  {
    rules: {
      // One file per icon keeps the web bundle small; the package root pulls in every Lucide icon.
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "lucide-react-native", message: "Import icons from '@/components/icons'." }] },
      ],
    },
  },
]);
